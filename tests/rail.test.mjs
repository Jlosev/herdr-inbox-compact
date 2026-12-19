import test from "node:test";
import assert from "node:assert/strict";
import { railAgents, spaceRailIdentity } from "../main-title-inbox-compact/mods/inbox-compact/rail-model.js";
import { isRail, sidebarParts } from "../main-title-inbox-compact/mods/inbox-compact/sidebar.js";

test("the rail follows Inbox order, keeping the first occurrence of each address", () => {
  const first = { address: "t1" }, remote = { address: "work/t1" };
  const ordered = [first, remote, { address: "t1", duplicate: true }];
  assert.deepEqual(railAgents({ ordered }), [first, remote]);
});

test("the sidebar switches below 160px and keeps leading emoji intact", () => {
  const sidebar = { id: "sidebar", size: { px: 160 } };
  const parts = sidebarParts({ children: [sidebar] });
  assert.equal(isRail(parts), false);
  sidebar.size.px = 159;
  assert.equal(isRail(parts), true);
  for (const icon of ["🧑🏽‍💻", "🇮🇹", "1️⃣"]) {
    assert.equal(spaceRailIdentity(icon + " Project", "ansi6", true).glyph, icon);
  }
  assert.deepEqual(spaceRailIdentity("Atlas", "#123456", false), { glyph: null, fill: "#123456" });
});
