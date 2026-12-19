// Display-only grouping: core order and terminal labels remain untouched.
const isAgent = terminal => terminal?.state === "live" &&
  (terminal.status != null || Boolean(terminal.program?.agent));

export function groupTabs(tabs, panes, terminals) {
  const ids = new Set(tabs.map(tab => tab.id));
  const at = new Map(terminals.map(terminal => [terminal.address, terminal]));
  const tabOf = new Map(panes.filter(p => ids.has(p.tab) && p.terminal).map(p => [p.terminal, p.tab]));
  const relation = new Map();

  for (const [address, tab] of tabOf) {
    const child = at.get(address);
    if (!isAgent(child) || relation.has(tab)) continue;
    const seen = new Set([address]);
    for (let parent = child.parent; parent && !seen.has(parent); parent = at.get(parent)?.parent) {
      seen.add(parent);
      const parentTab = tabOf.get(parent);
      if (parentTab === tab) break;
      if (parentTab && isAgent(at.get(parent))) {
        relation.set(tab, {parent: parentTab, name: child.name || null});
        break;
      }
    }
  }

  // Malformed parent chains must not make any tab disappear.
  const cyclic = new Set();
  for (const tab of relation.keys()) {
    const seen = new Set();
    for (let id = tab; relation.has(id); id = relation.get(id).parent) {
      if (seen.has(id)) { cyclic.add(tab); break; }
      seen.add(id);
    }
  }
  for (const id of cyclic) relation.delete(id);
  const children = new Map();
  for (const tab of tabs) {
    const parent = relation.get(tab.id)?.parent;
    if (!parent) continue;
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(tab);
  }
  const rows = [];
  const visit = (tab, root) => {
    const link = relation.get(tab.id);
    rows.push({tab, root, parent: link?.parent ?? null, childName: link?.name ?? null});
    for (const child of children.get(tab.id) ?? []) visit(child, root);
  };
  for (const tab of tabs) if (!relation.has(tab.id)) visit(tab, tab.id);
  return rows;
}

export function nextShownTab(tabs, direction) {
  const active = tabs.findIndex(tab => tab.active);
  if (active < 0) return null;
  for (let n = 1; n < tabs.length; n++) {
    const tab = tabs[(active + direction * n + tabs.length) % tabs.length];
    if (!tab.settled) return tab.id;
  }
  return null;
}

export function childTabTitle(tab, fullName, programName, childName, chatNames) {
  const manual = tab.named && tab.name !== programName && tab.name !== chatNames[tab.id];
  return manual ? fullName : childName || fullName;
}
