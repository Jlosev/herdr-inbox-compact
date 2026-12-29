import test from "node:test";
import assert from "node:assert/strict";
import { groupTabs, headerTabs, nextShownTab, childTabTitle } from "../main-title-inbox-compact/mods/tabs-title/child-tabs.js";
import { lifetimeTree } from "../main-title-inbox-compact/mods/tabs-title/lifetime.js";

const agent = (address, parent, name) => ({address, parent, name, state:"live", status:"working"});
const shell = (address, parent) => ({address, parent, state:"live", status:null});
const tabs = (...ids) => ids.map(id => ({id, name:id}));
const panes = (...ids) => ids.map(id => ({tab:id, terminal:id}));
const view = (rows) => rows.map(r => [r.tab.id, r.parent, r.root, r.childName]);

test("distant children and nested descendants follow their visible parent", () => {
  assert.deepEqual(view(groupTabs(tabs("a","b","d","c","e"), panes("a","b","d","c","e"),
    [agent("a"),agent("b"),agent("d","c","tests"),agent("c","a","review"),agent("e","a","docs")])),
    [["a",null,"a",null],["c","a","a","review"],["d","c","a","tests"],["e","a","a","docs"],["b",null,"b",null]]);
});
test("children whose parent is absent are ordinary tabs", () => {
  assert.deepEqual(view(groupTabs(tabs("b","c"), panes("b","c"),[agent("a"),agent("b"),agent("c","a","review")])),
    [["b",null,"b",null],["c",null,"c",null]]);
});
test("does not treat a child shell as a child agent", () => {
  assert.deepEqual(view(groupTabs(tabs("a","b","sh"),panes("a","b","sh"),[agent("a"),agent("b"),shell("sh","a")])),
    [["a",null,"a",null],["b",null,"b",null],["sh",null,"sh",null]]);
});
test("follows a non-agent relay to the visible ancestor", () => {
  assert.deepEqual(view(groupTabs(tabs("a","b","c"),panes("a","b","c"),[agent("a"),agent("b"),shell("relay","a"),agent("c","relay","verify")])),
    [["a",null,"a",null],["c","a","a","verify"],["b",null,"b",null]]);
});
test("cycles preserve every tab without grouping", () => {
  assert.deepEqual(view(groupTabs(tabs("a","b"),panes("a","b"),[agent("a","b"),agent("b","a")])),
    [["a",null,"a",null],["b",null,"b",null]]);
});
test("a parent pane in the same tab does not turn that tab into a child", () => {
  assert.deepEqual(view(groupTabs(tabs("a","b"),[...panes("a","b"),{tab:"a",terminal:"x"}],[agent("a"),agent("x","a"),agent("b")])),
    [["a",null,"a",null],["b",null,"b",null]]);
});
test("wheel navigation follows visual order, skips settled tabs and wraps", () => {
  const shown = [{id:"a",active:true},{id:"c"},{id:"d",settled:true},{id:"b"}];
  assert.equal(nextShownTab(shown,1),"c");
  assert.equal(nextShownTab(shown,-1),"b");
  assert.equal(nextShownTab(shown.map(t=>({...t,active:t.id==="c"})),1),"b");
  assert.equal(nextShownTab([{id:"a",active:true}],1),null);
});

test("a manual child tab rename overrides the short terminal name", () => {
  assert.equal(childTabTitle({id:"c",name:"Manual review",named:true},"Manual review","Codex","review",{}),"Manual review");
  assert.equal(childTabTitle({id:"c",name:"Live chat title",named:true},"Live chat title","Codex","review",{c:"Live chat title"}),"review");
  assert.equal(childTabTitle({id:"c",name:"1",named:false},"Chat title","Codex",null,{}),"Chat title");
});

test("only confirmed dependent agents collapse, active descendant anchors wheel at root", () => {
  const ids = ["a","b","c","d","e","f"];
  const native = tabs(...ids);
  native[3].active = true;
  const tree = lifetimeTree([agent("a"),agent("b"),
    {...agent("c","a"),die_with_parent:true}, {...agent("d","c"),die_with_parent:true},
    {...agent("e","a"),die_with_parent:false}, agent("f","a")], new Map(), () => {});
  const shown = headerTabs(native, panes(...ids), tree);
  assert.deepEqual(shown.map(t=>t.id), ["a","b","e","f"]);
  assert.equal(shown[0].activeChild, "d");
  assert.equal(nextShownTab(shown,1), "b");
  assert.equal(native[0].active, undefined);
  assert.equal(native[3].active, true);
});

test("split panes stay visible and anchor their own descendants", () => {
  const native = tabs("a","b","c","d");
  native[3].active = true;
  const shown = headerTabs(native,[...panes("a","b","c","d"),{tab:"c",terminal:"x"}],
    [agent("a"),agent("b"),agent("c","a"),agent("x","b"),agent("d","c")]);
  assert.deepEqual(shown.map(t=>t.id), ["a","b","c"]);
  assert.equal(shown[2].activeChild, "d");
});

test("unknown relay and absent parent leave tabs reachable", () => {
  const shown = headerTabs(tabs("a","b","c"),panes("a","b","c"),
    [agent("a"),{...shell("relay","a"),lifetimeUnknown:true},agent("b","relay"),agent("c","missing")]);
  assert.deepEqual(shown.map(t=>t.id), ["a","b","c"]);
});
