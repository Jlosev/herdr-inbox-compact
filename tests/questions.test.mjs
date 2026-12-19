import test from "node:test";
import assert from "node:assert/strict";
import { pendingQuestion, pollQuestion, questionCount, nextQuestionState, stripQuestionTitle } from "../main-title-inbox-compact/mods/inbox-compact/questions.js";
import { inboxSections } from "../main-title-inbox-compact/mods/inbox-compact/row-model.js";
const agent = (title, status = "working", app = "codex") => ({address:"t1", title, status, app});
test("native action title detects both animation frames only for Codex", () => {
  for (const mark of ["!", "."]) assert.equal(pendingQuestion(agent(`[ ${mark} ] Action Required | Chat`)), true);
  assert.equal(pendingQuestion(agent("⠸ Chat")), false);
  assert.equal(pendingQuestion(agent("[ ! ] Action Required | Chat", "working", "claude")), false);
  assert.equal(pendingQuestion(agent("Chat about Action Required")), false);
  assert.equal(stripQuestionTitle("[ . ] Action Required | Chat"), "Chat");
});
test("count comes from the current native queue, not conversation prose", () => {
  assert.equal(questionCount("• Queued follow-up inputs\n  ? 3 questions · 13s\n    ⇧← to answer"), 3);
  assert.equal(questionCount("• Queued follow-up inputs\n  ? 1 question · 1s"), 1);
  assert.equal(questionCount("The user has 3 questions"), null);
  assert.equal(questionCount("  ? 12 questions · 1s"), null);
});
test("one alert per new pending queue or increase, not animation or answer", () => {
  let s = nextQuestionState(undefined, true, 1, true);
  assert.equal(s.alert, true);
  s = nextQuestionState(s, true, 1, true); assert.equal(s.alert, false);
  s = nextQuestionState(s, true, 3, true); assert.equal(s.alert, true);
  s = nextQuestionState(s, true, null, true); assert.equal(s.count, 3); assert.equal(s.alert, false);
  s = nextQuestionState(s, true, 2, true); assert.equal(s.alert, false);
  assert.equal(nextQuestionState(s, false, null, true), null);
  assert.equal(nextQuestionState(undefined, true, 1, false).alert, false);
});
test("a working question rises above working and snoozed lists without changing status", () => {
  const a = {address:"t1", status:"working", space:"space"};
  const row = {a,address:a.address,working:true,blocked:false,hidden:true,settledAt:null,question:true,napUntil:100};
  const result = inboxSections([row], {scope:[],pins:[],napOpen:false});
  assert.deepEqual(result.out,[a]); assert.deepEqual(result.work,[]); assert.deepEqual(result.nap,[]);
  assert.equal(a.status,"working");
});

test("title-only alerts never read a screen and drop any previously stored count", async () => {
  const a = agent("[ ! ] Action Required | Chat");
  const reads = [];
  const hc = args => { reads.push(args); };
  for (const counts of [undefined, false, "true"]) {
    assert.deepEqual(await pollQuestion(a, undefined, counts, hc), { count: null, alert: true });
    assert.deepEqual(await pollQuestion(a, { count: 2 }, counts, hc), { count: null, alert: false });
  }
  assert.deepEqual(reads, []);
});

test("opting in reads just the flagged screen and keeps only the queue count", async () => {
  const a = agent("[ ! ] Action Required | Chat");
  const reads = [];
  const result = await pollQuestion(a, { count: 1 }, true, async args => {
    reads.push(args);
    return { code: 0, stdout: JSON.stringify({ text: "• Queued follow-up inputs\n  ? 2 questions · 10s" }) };
  });
  assert.deepEqual(reads, [["read", "--json", "t1"]]);
  assert.deepEqual(result, { count: 2, alert: true });
  const fallback = await pollQuestion(a, result, true, async () => ({ code: 1 }));
  assert.deepEqual(fallback, { count: 2, alert: false });
});
