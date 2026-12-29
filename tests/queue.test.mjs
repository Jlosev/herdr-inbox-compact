import test from "node:test";
import assert from "node:assert/strict";
import { afterClose, queueOrder, readyNeighbors, nextCard, previousAfterSend } from "../main-title-inbox-compact/mods/inbox-compact/queue.js";
const a = (address, time, status = "idle") => ({ address, tab: address, time, status });
const old = a("old", 2), fresh = a("fresh", 4, "done");
const busy = a("busy", 1, "working"), sent = a("sent", 5, "working");
const question = a("ask", 6, "blocked"), nap = a("nap", 3);
const model = (out, work = [sent, busy]) => ({
  visibleGroups: [{ pinned: [], out, napRows: [nap] }], busyRows: work, work, settledRows: [],
  state: a => a.status, running: a => a.status === "working", since: a => a.time, questions: {},
});
const tabs = new Set(["old", "fresh", "busy", "sent", "ask", "nap"]);
test("one step up from newest worker reaches oldest ready, even with snoozed rows", () => {
  const m = model([question, fresh, old]);
  const ids = queueOrder(m);
  assert.equal(ids[ids.indexOf("sent") - 1], "old");
  assert.equal(ids[ids.indexOf("busy") - 1], "sent");
  assert.equal(previousAfterSend(m, "sent"), "old");
});
test("a focused worker never puts a folded Working shelf back into navigation", () => {
  const m = { ...model([fresh, old]), busyRows: [] };
  for (const current of ["sent", "busy"]) {
    assert.deepEqual(queueOrder(m, current), ["fresh", "old", "nap"]);
    assert.equal(previousAfterSend(m, current), "old");
  }
  m.visibleGroups[0].napRows = [];
  assert.deepEqual(queueOrder(m, "busy"), ["fresh", "old"]);
  m.visibleGroups[0].out = [];
  assert.deepEqual(queueOrder(m, "busy"), []);
});
test("close prioritizes questions, oldest ready, first worker, then native fallback", () => {
  assert.equal(afterClose("closed", tabs, model([question, fresh, old])), "ask");
  assert.equal(afterClose("closed", tabs, model([fresh, old])), "old");
  assert.equal(afterClose("closed", tabs, model([])), "sent");
  assert.equal(afterClose("closed", tabs, model([], [])), null);
  assert.equal(afterClose("closed", tabs, model([a("closed", 0), fresh])), "fresh");
});
test("background close, cancelled close, split and non-agent tabs leave focus alone", () => {
  for (const previous of ["fresh", null, undefined])
    assert.equal(afterClose(previous, tabs, model([old])), null);
});
test("close or settle follows visible neighbors, even with a question on top", () => {
  const middle = a("middle", 3), closed = a("closed", 3);
  const remaining = new Set([...tabs, "middle"]);
  const m = model([question, fresh, middle, old]);
  for (const [before, expected] of [
    [[question, fresh, closed, middle, old], "middle"],
    [[question, fresh, middle, old, closed], "old"],
    [[closed, middle, old], "middle"],
  ]) {
    const neighbors = readyNeighbors(model(before), "closed");
    assert.equal(afterClose("closed", remaining, m, neighbors), expected);
    assert.equal(nextCard(model(before), neighbors, x => x !== closed).address, expected);
  }
});
test("skip removed or restarted neighbors and use questions before workers", () => {
  const neighbors = ["gone", "sent", "old"];
  assert.equal(afterClose("closed", tabs, model([question, fresh, old]), neighbors), "old");
  assert.equal(afterClose("closed", tabs, model([question]), neighbors), "ask");
  assert.equal(afterClose("closed", tabs, model([]), neighbors), "sent");
});
test("the first worker is the newest across device groups and gets focus", async () => {
  const { workingAgents } = await import("../main-title-inbox-compact/mods/inbox-compact/devices.js");
  const groups = [busy, sent].map(a => ({ work: [a], pinned: [], out: [] }));
  const work = workingAgents(groups, a => a.time, [], () => true);
  assert.deepEqual(work.map(a => a.address), ["sent", "busy"]);
  assert.equal(afterClose("closed", tabs, model([], work), []), work[0].address);
});
