import test from "node:test";
import assert from "node:assert/strict";
import { nearestAgentParent } from "../main-title-inbox-compact/mods/inbox-compact/tree.js";

const agent = (address, parent, extra = {}) => ({ address, parent, state:"live", status:"done", ...extra });
const shell = (address, parent) => ({ address, parent, state:"live", status:null });
const map = (...ts) => new Map(ts.map(t => [t.address,t]));

test("separate completed child points to its actual parent, not a sibling", () => {
  const p = agent("p"), c=agent("c","p"), s=agent("s","p");
  assert.equal(nearestAgentParent("c",map(p,c,s)),p);
  assert.equal(nearestAgentParent("p",map(p,c,s)),null);
});
test("nearest agent ancestor through a live shell; nested agent retains direct parent", () => {
  const p=agent("p"), c=agent("c","p"), s=shell("s","c"), g=agent("g","s");
  assert.equal(nearestAgentParent("g",map(p,c,s,g)),c);
});
test("a shell alone, a missing or a stopped parent cannot mark an independent child", () => {
  const c=agent("c","s");
  assert.equal(nearestAgentParent("c",map(c,shell("s"))),null);
  assert.equal(nearestAgentParent("c",map(c)),null);
  assert.equal(nearestAgentParent("c",map(c,agent("s",null,{state:"finished"}))),null);
});
test("protect against shell-parent loops and self-links", () => {
  assert.equal(nearestAgentParent("c",map(agent("c","c"))),null);
  assert.equal(nearestAgentParent("c",map(agent("c","s"),shell("s","t"),shell("t","s"))),null);
});
test("recognized agent parent is valid before its first status", () => {
  const p=agent("p",null,{status:null,program:{agent:true}});
  assert.equal(nearestAgentParent("c",map(p,agent("c","p"))),p);
});

import { lifetimeTree } from "../main-title-inbox-compact/mods/inbox-compact/lifetime.js";
import { childMark, subAgents, treeStatus } from "../main-title-inbox-compact/mods/inbox-compact/tree.js";

test("detached branch stays active independently, attached siblings still count", () => {
  const p = agent("p"), c = agent("c","p",{die_with_parent:false,status:"working"});
  const g = agent("g","c",{die_with_parent:true,status:"blocked"});
  const s = agent("s","p",{die_with_parent:true,status:"working"});
  const all = lifetimeTree([p,c,g,s],new Map(),assert.fail);
  const by = map(...all);
  assert.equal(childMark("c",by),null);
  assert.equal(childMark("s",by).icon,"↳");
  assert.equal(nearestAgentParent("g",by).address,"c");
  assert.equal(treeStatus("idle",subAgents([],all)("p")),"working");
  assert.equal(treeStatus("idle",subAgents([],all.slice(0,3))("p")),"idle");
  assert.equal(treeStatus("working",subAgents([],all)("c")),"blocked");
  assert.equal(c.parent,"p");
});
test("unknown shell link is cautious until resolved, then cached", () => {
  const all=[agent("p"),shell("s","p"),agent("c","s",{die_with_parent:true,status:"working"})];
  const cache=new Map();
  let resolve;
  const first=lifetimeTree(all,cache,(id,save)=>{assert.equal(id,"s");resolve=save});
  assert.equal(childMark("c",map(...first)).icon,"↳?");
  resolve(false);
  const next=lifetimeTree(all,cache,assert.fail);
  assert.equal(childMark("c",map(...next)),null);
  assert.equal(treeStatus("done",subAgents([],next)("p")),"done");
});
