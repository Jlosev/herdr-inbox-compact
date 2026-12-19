import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync(new URL('../main-title-inbox-compact/mods/close-guard/main.js', import.meta.url), 'utf8');
const mk = (address, status, parent = null, die_with_parent = true, labels = {}) => ({address, status, parent, die_with_parent, labels, state:'live', name:address});
const p = (terminal, pane='pane-root', tab='tab-root') => ({terminal,pane,tab});
async function launch({nodes, panes=[p('root')], agents=[], target={}, split=false}) {
 const calls=[], closed=[];
 const context = vm.createContext({});
 const sourceModule = new vm.SourceTextModule(source,{context});
 const mock = {
  "gpui-kit":{View:class{}, div:()=>{}},
  "gpui-base":{v_flex:()=>{},h_flex:()=>{}},
  "herdr":{
   run:(command,args)=>calls.push([command,{...args}]), props:()=>({overlay:'guard',...target}),
   closeOverlay:id=>closed.push(id), theme:()=>{}, terminals:()=>nodes, agents:()=>agents,
   panes:()=>panes, focused:()=>({tab:'tab-root',space:'space',pane:'pane-root'}),
   spaces:()=>[{id:'space',tabs:[{id:'tab-root',name:'Root',panes:split?2:1},{id:'other',name:'Other',panes:1}]}]
  }
 };
 await sourceModule.link(async name => { const x=mock[name]; return new vm.SyntheticModule(Object.keys(x),function(){for(const [k,v] of Object.entries(x))this.setExport(k,v);},{context}); });
 await sourceModule.evaluate();
 const guard=new sourceModule.namespace.default();
 guard.init({}, {focus_handle:()=>({focus(){}})});
 return {guard,calls,closed};
}
test('idle parent with active grandchild warns, does not close without confirmation',async()=>{
 const {guard,calls}=await launch({nodes:[mk('root','idle'),mk('child','done','root'),mk('grand','working','child')]});
 assert.deepEqual(calls,[]); assert.equal(guard.busy.length,1);
 guard.closeTarget(true); assert.equal(calls[0][0],'tab.close'); assert.equal(calls[0][1].id,'tab-root'); assert.equal(calls[0][1].confirmed,true);
});
test('blocked child on a separate tab warns and cancel does not close',async()=>{
 const {guard,calls,closed}=await launch({nodes:[mk('root','idle'),mk('child','blocked','root')],panes:[p('root'),p('child','pane-child','other')]});
 assert.equal(guard.busy.length,1); guard.no(); assert.deepEqual(calls,[]); assert.deepEqual(closed,['guard']);
});
test('done dependent and explicitly independent active branches allow immediate close',async()=>{
 const {calls}=await launch({nodes:[mk('root','idle'),mk('child','done','root'),mk('independent','working','root',false),mk('ind-grand','blocked','independent')]});
 assert.equal(calls.length,1); assert.equal(calls[0][0],'tab.close');
});
test('idle agent with background work warns',async()=>{
 const {guard,calls}=await launch({nodes:[mk('root','idle'),mk('child','idle','root',true,{'herdr.bg':'1'})]});
 assert.deepEqual(calls,[]); assert.equal(guard.busy.length,1);
});
test('explicit tab target closes entire tab even if another tab is focused',async()=>{
 const {calls}=await launch({nodes:[mk('root','working'),mk('other','idle')],panes:[p('root'),p('other','pane-other','other')],target:{tabId:'other'}});
 assert.equal(calls.length,1); assert.equal(calls[0][1].id,'other');
});
test('split close ignores busy sibling outside the target pane',async()=>{
 const {calls}=await launch({nodes:[mk('root','idle'),mk('sibling','working')],panes:[p('root'),p('sibling','pane-sibling')],split:true});
 assert.equal(calls.length,1); assert.equal(calls[0][0],'pane.close'); assert.equal(calls[0][1].pane,'pane-root');
});
test('missing core snapshot cannot silently close a terminal',async()=>{
 const {guard,calls}=await launch({nodes:[]});
 assert.deepEqual(calls,[]); assert.equal(guard.uncertain,true);
});
test('explicit tab close considers busy sibling in a split',async()=>{
 const {guard,calls}=await launch({nodes:[mk('root','idle'),mk('sibling','working')],panes:[p('root'),p('sibling','pane-sibling')],split:true,target:{tabId:'tab-root'}});
 assert.deepEqual(calls,[]); assert.equal(guard.busy.length,1);
});
