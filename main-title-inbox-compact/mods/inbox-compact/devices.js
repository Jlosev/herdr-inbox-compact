// Modified from T3 Inbox by JinJieBeWater. See ../../CREDITS.md.
import { inboxSections } from "./row-model.js";
import { descendants } from "./tree.js";

export const deviceKey = machine => machine === null ? "local" : `ssh:${machine}`;

export function terminalMachine(address) {
  const slash = address.indexOf("/");
  return slash > 0 ? address.slice(0, slash) : null;
}

export function readyDevice(machines) {
  const ready = new Set(machines.filter(m => m.layout === "ready").map(m => m.name));
  return machine => machine === null || ready.has(machine);
}

export function workingAgents(groups, begun, all, running) {
  // A visible ancestor already exposes its live children. Keep the original
  // groups for search, and leave completed cards (including grace) alone.
  const cards = groups.flatMap(g => [...g.work, ...(g.collapsed ? [] : [...g.pinned, ...g.out])]);
  const covered = new Set(cards.flatMap(a => descendants(all, a.address).map(k => k.address)));
  return groups.flatMap(group => group.work)
    .filter(a => !running(a) || !covered.has(a.address))
    .sort((a, b) => begun(b) - begun(a) || a.address.localeCompare(b.address));
}

export function settledAgents(groups, settledAt) {
  return groups.flatMap(group => group.put).sort((a, b) => settledAt(a)[0] - settledAt(b)[0] || a.address.localeCompare(b.address));
}

export function deviceSections(rows, spaces, { scope, pins, folded, shelves }) {
  const owners = new Map(spaces.map(space => [space.id, space.machine ?? null]));
  const byMachine = new Map();
  for (const row of rows) {
    const machine = owners.has(row.a.space) ? owners.get(row.a.space) : terminalMachine(row.address);
    if (!byMachine.has(machine)) byMachine.set(machine, []);
    byMachine.get(machine).push(row);
  }
  const remotes = [...byMachine.keys()].filter(machine => machine !== null).sort((a, b) => a.localeCompare(b));
  const machines = byMachine.has(null) ? [null, ...remotes] : remotes;
  return machines.map(machine => {
    const key = deviceKey(machine);
    const { napOpen = false } = shelves[key] ?? {};
    return {
      machine, key, collapsed: folded.has(machine), napOpen,
      ...inboxSections(byMachine.get(machine), { scope, pins, napOpen }),
    };
  });
}
