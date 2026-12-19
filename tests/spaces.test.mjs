import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../main-title-inbox-compact/mods/spaces-wt-launch/main.js", import.meta.url), "utf8");

// Run the actual ordering routine with a visible worktree that has no space yet.
async function order(ids) {
  const calls = [];
  const spaces = ids.map(id => ({ id, active: id === "main", folder: "/" + id }));
  const context = vm.createContext({});
  const mod = new vm.SourceTextModule(source, { context });
  const mocks = {
    "gpui-kit": { View: class {}, div: null, svg: null },
    "gpui-base": { v_flex: null, h_flex: null, ScrollHandle: null },
    herdr: {
      spaces: () => spaces, panes: () => [], machines: () => [],
      run: (command, args) => calls.push([command, { ...args }]),
      agents: null, checking: null, openOverlay: null, exec: null, hc: null, theme: null,
      shared: null, setShared: null, watchFolder: null, window: null, layout: null, layoutOptions: null,
    },
  };
  await mod.link(name => new vm.SyntheticModule(Object.keys(mocks[name]), function () {
    for (const [key, value] of Object.entries(mocks[name])) this.setExport(key, value);
  }, { context }));
  await mod.evaluate();
  const view = new mod.namespace.default();
  const key = folder => JSON.stringify([null, folder]);
  const repo = key("/main/.git");
  view.shown = new Set(ids);
  view.git = { [key("/main")]: { repo }, [key("/child")]: { repo, linked: true } };
  view.trees = { [repo]: [{ path: "/unopened", branch: "experiment" }] };
  view.treesFolded = new Set();
  const rows = Array.from(view.ordered(), row => row.ghost?.path ?? row.w.id);
  return { rows, calls };
}

test("an unopened worktree never moves its parent or neighboring spaces", async () => {
  assert.deepEqual(await order(["main", "other"]), {
    rows: ["main", "/unopened", "other"], calls: [],
  });
});

test("only real spaces count when placing an open worktree next to its checkout", async () => {
  assert.deepEqual(await order(["main", "other", "child"]), {
    rows: ["main", "child", "/unopened", "other"],
    calls: [["space.move", { id: "child", index: 2 }]],
  });
});
