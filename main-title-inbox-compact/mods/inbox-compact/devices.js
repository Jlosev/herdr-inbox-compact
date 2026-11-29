import { inboxSections } from "./row-model.js";

export const deviceKey = machine => machine === null ? "local" : `ssh:${machine}`;

export function workingAgents(groups, begun) {
  return groups.flatMap(group => group.work).sort((a, b) => begun(b) - begun(a) || a.address.localeCompare(b.address));
}

export function settledAgents(groups, settledAt) {
  return groups.flatMap(group => group.put).sort((a, b) => settledAt(a)[0] - settledAt(b)[0] || a.address.localeCompare(b.address));
}

export function deviceSections(rows, spaces, { scope, pins, folded, shelves }) {
  const owners = new Map(spaces.map(space => [space.id, space.machine ?? null]));
  const byMachine = new Map();
  for (const row of rows) {
    const slash = row.address.indexOf("/");
    const machine = owners.has(row.a.space) ? owners.get(row.a.space) : slash > 0 ? row.address.slice(0, slash) : null;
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
