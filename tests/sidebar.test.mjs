import test from "node:test";
import assert from "node:assert/strict";
import { sidebarParts, inboxSelected } from "../main-title-inbox-compact/mods/inbox-compact/sidebar.js";
import { afterClose } from "../main-title-inbox-compact/mods/inbox-compact/queue.js";

test("the compact column keeps Inbox active for focus after closing an agent", () => {
  const { stack } = sidebarParts({ children: [{ id: "sidebar-lists", type: "column",
    children: [{ id: "spaces" }, { id: "agents", content: { mod: "inbox-compact" } }] }] });
  const model = { visibleGroups: [{ pinned: [], out: [{ tab: "ready", address: "target" }] }],
    work: [], questions: {}, state: () => "idle", running: () => false, since: () => 10 };
  const target = inboxSelected(stack) && afterClose("closed", new Set(["ready", "neighbor"]), model, ["target"]);
  assert.equal(target, "target");
});
test("a real stack still respects the selected page", () => {
  assert.equal(inboxSelected({type:"stack",active:"lists"}), false);
  assert.equal(inboxSelected({type:"stack",active:"inbox"}), true);
  assert.equal(inboxSelected(undefined), true);
});
