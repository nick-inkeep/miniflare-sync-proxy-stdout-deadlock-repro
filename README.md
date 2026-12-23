# Miniflare synchronous binding stdout pipe deadlock reproduction

Minimal reproduction for `miniflare@5.20261217.1`:

```sh
npm install
node repro.mjs rpc 1      # finishes
node repro.mjs rpc 1000   # hangs
node repro.mjs ids 1      # finishes
node repro.mjs ids 1000   # hangs
```
