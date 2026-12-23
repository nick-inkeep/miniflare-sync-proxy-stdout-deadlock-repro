import { Miniflare } from "miniflare";

const [mode = "rpc", kb = "1000"] = process.argv.slice(2);
const module = (contents) => ({
  mainModule: "index.mjs",
  modulesRoot: process.cwd(),
  modules: { "index.mjs": { type: "esm", contents } },
});

const mf = new Miniflare({
  workers: [
    {
      config: {
        name: "worker",
        compatibilityDate: "2026-12-01",
        env: {
          SELF: { type: "worker", worker: "worker", exportName: "Rpc" },
          OBJECT: { type: "durable-object", worker: "worker", exportName: "Obj" },
        },
        exports: { Obj: { type: "durable-object", storage: "sqlite" } },
        manifest: module(`
          import { DurableObject, WorkerEntrypoint } from "cloudflare:workers";
          const line = "x".repeat(1000);
          export class Obj extends DurableObject {}
          export class Rpc extends WorkerEntrypoint {
            log(kb) { for (let i = 0; i < kb; i++) console.log(line); return "done"; }
          }
          export default {
            fetch(request, env, ctx) {
              const kb = Number(new URL(request.url).searchParams.get("kb"));
              ctx.waitUntil((async () => {
                for (let i = 0; i < kb; i++) {
                  console.log(line);
                  if (i % 10 === 9) await scheduler.wait(1);
                }
              })());
              return new Response("ok");
            },
          };`),
      },
    },
  ],
  handleStructuredLogs() {},
});

const env = await mf.getBindings();
console.log("ready");
if (mode === "rpc") {
  console.log(await env.SELF.log(Number(kb)));
} else {
  await (await mf.dispatchFetch(`http://localhost/?kb=${kb}`)).text();
  for (let i = 0; i < 300; i++) env.OBJECT.idFromName(`id-${i}`);
  console.log("done");
}
await mf.dispose();
