// Correr com «wrangler dev --port 8799» aberto e ACCESS_KEY=chave-de-teste-123 em .dev.vars.
import WebSocket from "ws"; import assert from "node:assert/strict";
const base = process.env.RELAY || "http://127.0.0.1:8799", KEY = "chave-de-teste-123", room = "ab".repeat(16);
const open = (q, key = KEY, r = room) => new Promise((ok, no) => { const w = new WebSocket(`${base.replace("http", "ws")}/room/${r}?${q}`, { headers: { authorization: "Bearer " + key } }); w.q = []; w.on("message", (d, b) => w.q.push(b ? d : d.toString())); w.closed = new Promise(c => w.on("close", c)); w.on("open", () => ok(w)); w.on("error", no); });
const until = async (f, ms = 5000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error("tempo esgotado " + f); await new Promise(r => setTimeout(r, 10)); } };
const status = async (p, key) => (await fetch(base + p, { headers: key ? { authorization: "Bearer " + key } : {} })).status;
assert.equal(await status("/"), 200); assert.equal(await status("/check"), 401); assert.equal(await status("/check", "errada"), 401); assert.equal(await status("/check", KEY), 200);
assert.equal(await status("/room/x", KEY), 404); assert.equal(await status("/room/" + room, KEY), 426); await assert.rejects(open("as=wait", "errada"));
assert.equal(await (await open("as=call")).closed, 4404);
const old = await open("as=wait"), wait = await open("as=wait"); assert.equal(await old.closed, 4000);
const pairs = []; for (let i = 0; i < 3; i++) { const p = await open("as=call"); await until(() => wait.q.length); const n = wait.q.shift(); pairs.push([p, await open("as=answer&n=" + n), n]); }
assert.equal(await (await open("as=answer&n=" + pairs[0][2])).closed, 4404); assert.equal(await (await open("as=answer&n=x")).closed, 4404);
for (const [i, [p, b]] of pairs.entries()) for (let k = 0; k < 200; k++) { p.send(Buffer.from([i, k, 1])); b.send(Buffer.alloc(3000, k)); }
for (const [i, [p, b]] of pairs.entries()) { await until(() => p.q.length === 200 && b.q.length === 200); assert.deepEqual([...b.q[199]], [i, 199, 1]); assert.equal(p.q[57][2999], 57); }
pairs[0][0].close(); assert.equal(await pairs[0][1].closed, 4001); pairs[1][1].terminate(); assert.equal(await pairs[1][0].closed, 4001);
pairs[2][0].send(Buffer.from("x")); await until(() => pairs[2][1].q.length === 201);
wait.close(); await wait.closed; await new Promise(r => setTimeout(r, 300)); assert.equal(await (await open("as=call")).closed, 4404);
console.log("OK"); process.exit(0);
