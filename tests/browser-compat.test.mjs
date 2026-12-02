import assert from "node:assert/strict";
import test from "node:test";

test("hosted file and Function clients dispatch and still honor cancellation without throwIfAborted", async () => {
  const original = Object.getOwnPropertyDescriptor(AbortSignal.prototype, "throwIfAborted");
  delete AbortSignal.prototype.throwIfAborted;
  try {
    const {createTianaFiles} = await import("../dist/files.js");
    const {createTianaFunctions} = await import("../dist/functions.js");
    const requests = [];
    const fetch = async url => { requests.push(String(url)); return Response.json({items:[]}); };
    const files = createTianaFiles({apiBaseUrl:"https://test.invalid/files", fetch});
    const functions = createTianaFunctions({fetch, connection: async id => ({
      instance_id:id, origin:"https://test.invalid", token:"fixture", expires_at:Math.floor(Date.now()/1000)+60,
    })});
    await files.list();
    await functions.fetch("fn", "/hello");
    const stopped = new AbortController();
    stopped.abort(new Error("cancelled"));
    await assert.rejects(files.list("", {signal:stopped.signal}), /cancelled/);
    await assert.rejects(functions.fetch("fn", "/hello", {signal:stopped.signal}), /cancelled/);
    assert.equal(requests.length, 2);
  } finally {
    if (original) Object.defineProperty(AbortSignal.prototype, "throwIfAborted", original);
  }
});
