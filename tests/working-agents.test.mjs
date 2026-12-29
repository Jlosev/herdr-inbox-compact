import test from "node:test";
import assert from "node:assert/strict";
import { deviceSections, readyDevice, terminalMachine, workingAgents } from "../main-title-inbox-compact/mods/inbox-compact/devices.js";

const row = (address, status, options = {}) => ({
  address, a: { address, status, space: options.space ?? "project" },
  working: status === "working" || options.lingering === true,
  blocked: status === "blocked", hidden: options.hidden ?? false,
  settledAt: options.settledAt ?? null, begun: 1, since: 1, napUntil: 100,
});
const terminal = (address, parent, status) => ({ address, parent, state: "live", status });
const ids = xs => xs.map(a => a.address);
function sections(rows, all, options = {}) {
  const groups = deviceSections(rows, [{ id: "project" }, { id: "other" }], {
    term: new Map(all.map(k => [k.address, k])), scope: options.scope ?? [], pins: [], folded: options.folded ?? new Set(), shelves: {},
  });
  const work = workingAgents(groups, () => 1, all, a => a.status === "working");
  return { work: ids(work), out: ids(groups.flatMap(g => g.out)), searchable: ids(groups.flatMap(g => g.work)) };
}

const parent = row("parent", "working");
const child = row("child", "working");
const tree = [terminal("parent", null, "working"), terminal("child", "parent", "working")];

test("cached sessions disappear until their remote machine is ready again", () => {
  const cached = ["local", "remote/working", "remote/pinned", "other/working", "missing/working"];
  for (const [layout, expected] of [
    ["ready", ["local", "remote/working", "remote/pinned", "other/working"]],
    ["unavailable", ["local", "other/working"]],
    ["loading", ["local", "other/working"]],
    ["ready", ["local", "remote/working", "remote/pinned", "other/working"]],
  ]) {
    const available = readyDevice([{ name: null, layout: "unavailable" }, { name: "remote", layout }, { name: "other", layout: "ready" }]);
    assert.deepEqual(cached.filter(address => available(terminalMachine(address))), expected);
  }
});

test("working descendants are shown once, under the visible parent", () => {
  const result = sections([parent, child, row("other", "working")], tree);
  assert.deepEqual(result.work, ["other", "parent"]);
  assert.deepEqual(result.searchable, ["child", "other", "parent"]);
});

test("done and blocked descendants keep separate cards", () => {
  const result = sections([parent, row("child", "done"), row("blocked", "blocked")], [
    ...tree, terminal("blocked", "parent", "blocked"),
  ]);
  assert.deepEqual(result.out, ["blocked", "child"]);
});

test("completion grace remains unchanged for a child that just stopped", () => {
  assert.deepEqual(sections([parent, row("child", "done", { lingering: true })], tree).work, ["child", "parent"]);
});

test("working descendant stays visible if the parent is absent, snoozed, settled, or out of scope", () => {
  for (const rows of [
    [child],
    [row("parent", "working", { hidden: true }), child],
    [row("parent", "working", { settledAt: [1, 1] }), child],
    [row("parent", "working", { space: "other" }), child],
  ]) assert.deepEqual(sections(rows, tree, { scope: ["project"] }).work, ["child"]);
});

test("nested agents through shell intermediates collapse under their visible ancestor", () => {
  const all = [...tree, terminal("shell", "child", null), terminal("grandchild", "shell", "working")];
  assert.deepEqual(sections([parent, child, row("grandchild", "working")], all).work, ["parent"]);
});

test("visible blocked parent covers its working child; collapsed device does not", () => {
  const rows = [row("parent", "blocked"), child];
  assert.deepEqual(sections(rows, tree).work, []);
  assert.deepEqual(sections(rows, tree, { folded: new Set([null]) }).work, ["child"]);
});

test("only confirmed attached completions leave the active list, including during grace", () => {
  const cases = [
    { address: "child" }, { address: "read" }, { address: "unknown", lifetimeUnknown: true },
    { address: "independent", parent: null }, { address: "asking" }, { address: "blocked" },
  ];
  const all = [tree[0], ...cases.map(k => ({ ...terminal(k.address, "parent", "done"), ...k }))];
  const rows = [parent, row("child", "done", { lingering: true }), row("read", "idle"),
    row("unknown", "done"), row("independent", "done"), { ...row("asking", "done"), question: true },
    row("blocked", "blocked")];
  const result = sections(rows, all);
  assert.deepEqual(result.work, ["parent"]);
  assert.deepEqual(result.out, ["asking", "blocked", "independent", "unknown"]);
  assert.deepEqual(sections([parent, row("child", "done")], all).out, []);
});
