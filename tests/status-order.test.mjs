import test from "node:test";
import assert from "node:assert/strict";
import { inboxFields, inboxSections, trackInboxRows } from "../main-title-inbox-compact/mods/inbox-compact/row-model.js";

const row = (address, s, first, extra = {}) => ({ address, s, first, turn: 1, ...extra });

function snapshot(previous, list, now) {
  const every = list.map(({ address, s }) => ({ address, status: s }));
  const result = trackInboxRows(previous, list, every, now);
  const fields = inboxFields({ every, all: every, term: new Map(), pending: { settled: {}, snoozed: {} },
    changed: result.changes, now, inView: null });
  const sections = inboxSections(every.map((a, i) => ({
    a, address: a.address, question: list[i].question, working: fields.working(a),
    begun: fields.begun(a), since: fields.since(a), blocked: fields.state(a) === "blocked",
  })), { scope: [], pins: [], napOpen: false });
  return { ...result, work: sections.work.map(a => a.address), out: sections.out.map(a => a.address) };
}

const older = row("z", "working", 100), newer = row("a", "working", 200);
const initial = snapshot({}, [older, newer], 250);

test("resuming after a block starts a fresh Working position, even from a saved run", () => {
  assert.deepEqual(initial.work, ["a", "z"]);
  const paused = snapshot(initial.changes, [{ ...older, s: "blocked", changed: 300 }, newer], 350);
  assert.deepEqual(paused.out, ["z"]);
  const saved = { ...paused.changes, z: { ...paused.changes.z, start: 100 } };
  const again = snapshot(saved, [newer, { ...older, changed: 400 }], 450);
  assert.deepEqual(again.work, ["z", "a"]);
  assert.equal(again.changes.z.at, 400);
  assert.equal(snapshot(again.changes, [{ ...older, changed: 400 }, newer], 500).dirty, false);
});

test("a rapid restart moves to the top even before the two-second grace expires", () => {
  const stopped = snapshot(initial.changes, [{ ...older, s: "idle", changed: 300 }, newer], 450);
  assert.deepEqual(stopped.work, ["a", "z"]);
  assert.deepEqual(stopped.waits, [1850]);
  const again = snapshot(stopped.changes, [newer, { ...older, changed: 300 }], 500);
  assert.deepEqual(again.work, ["z", "a"]);
  assert.equal(again.changes.z.at, 500);
  assert.equal(snapshot(again.changes, [older, newer], 2300).dirty, false);
});

test("grace delays display without changing completion time, even when turn arrives late", () => {
  const ready = { ...older, s: "idle", changed: 300 };
  const stopped = snapshot(initial.changes, [ready, newer], 300);
  const updated = { ...ready, turn: 2 };
  const late = snapshot(stopped.changes, [updated, newer], 400);
  const list = [updated, newer, row("b", "idle", 500), row("c", "idle", 150)];
  const shown = snapshot(late.changes, list, 2300);
  assert.deepEqual(shown.out, ["b", "z", "c"]);
  assert.equal(shown.changes.z.at, 300);
  assert.equal(shown.changes.z.turn, 2);
  assert.equal(snapshot(shown.changes, list, 2400).dirty, false);
  const pinned = snapshot(stopped.changes, [{ ...ready, excluded: true }, newer], 550);
  assert.equal(pinned.changes.z.at, 300);
  assert.deepEqual(pinned.work, ["a"]);
});

test("pending questions lead newer results and return to the top of Working after an answer", () => {
  const rest = [newer, row("b", "blocked", 300), row("c", "idle", 350)];
  const asking = snapshot(initial.changes, [{ ...older, question: true }, ...rest], 400);
  assert.deepEqual(asking.out, ["z", "b", "c"]);
  assert.deepEqual(asking.work, ["a"]);
  const resumed = snapshot(asking.changes, [older, ...rest], 600);
  assert.deepEqual(resumed.work, ["z", "a"]);
  assert.equal(resumed.changes.z.at, 600);
});

test("ready cards stay in place through delayed timestamps, turn reports and reloads", () => {
  const done = row("z", "idle", 100), other = row("a", "idle", 200);
  const before = snapshot({}, [done, other], 250);
  for (const update of [{ changed: 300 }, { turn: 2 }, { changed: 300, turn: 2 }]) {
    const list = [other, { ...done, ...update }];
    const after = snapshot(before.changes, list, 400);
    assert.deepEqual(after.out, ["a", "z"]);
    assert.equal(after.changes.z.at, 100);
    assert.equal(after.changes.z.turn, update.turn ?? 1);
    assert.equal(snapshot(JSON.parse(JSON.stringify(after.changes)), list, 500).dirty, false);
  }
});

test("leaving ready and returning gives a result a new place", () => {
  const done = row("z", "idle", 100), other = row("a", "idle", 200);
  const before = snapshot({}, [done, other], 250);
  const work = snapshot(before.changes, [other, { ...done, s: "working", changed: 300 }], 400);
  assert.deepEqual(work.out, ["a"]);
  const back = snapshot(work.changes, [other, { ...done, changed: 500 }], 2600);
  assert.deepEqual(back.out, ["z", "a"]);
  assert.equal(back.changes.z.at, 500);
});

test("late idle metadata cannot end grace early or change the completion time", () => {
  const ready = { ...older, s: "idle", changed: 300 };
  const stopped = snapshot(initial.changes, [ready, newer], 350);
  const list = [{ ...ready, changed: 400, turn: 2 }, newer];
  const late = snapshot(stopped.changes, list, 450);
  assert.deepEqual(late.work, ["a", "z"]);
  const shown = snapshot(late.changes, list, 2300);
  assert.deepEqual(shown.out, ["z"]);
  assert.equal(shown.changes.z.at, 300);
});

test("the agent timestamp repairs stale records and catches work restarted between observations", () => {
  for (const at of [0, 100]) {
    const saved = { ...initial.changes, z: { ...initial.changes.z, at } };
    const list = [newer, { ...older, changed: 350 }];
    const fresh = snapshot(saved, list, 400);
    assert.deepEqual(fresh.work, ["z", "a"]);
    assert.equal(fresh.changes.z.at, 350);
    assert.equal(snapshot(fresh.changes, list, 500).dirty, false);
  }
});

test("reading a completed turn does not raise its card", () => {
  const ready = { ...older, s: "idle", changed: 300 };
  const list = [ready, row("b", "idle", 500)];
  const first = snapshot({}, list, 600);
  assert.equal(first.changes.z.at, 300);
  const read = snapshot(first.changes, list, 1000);
  assert.deepEqual(read.out, ["b", "z"]);
  assert.equal(read.dirty, false);
});
