import test from "node:test";
import assert from "node:assert/strict";
import { groupTabs, nextShownTab, childTabTitle } from "../main-title-inbox-compact/mods/tabs-title/child-tabs.js";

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
  assert.equal(childTabTitle({id:"c",name:"Проверка",named:true},"Проверка","Codex","review",{}),"Проверка");
  assert.equal(childTabTitle({id:"c",name:"Live chat title",named:true},"Live chat title","Codex","review",{c:"Live chat title"}),"review");
  assert.equal(childTabTitle({id:"c",name:"1",named:false},"Chat title","Codex",null,{}),"Chat title");
});
