// Each mod runs in its own JS context. Keep only the lifetime bit, never hc's argv or screen.
export function lifetimeTree(all, cache, launch) {
  const live = new Set(all.filter(k => k.state === "live" && k.parent).map(k => k.address));
  for (const id of cache.keys()) if (!live.has(id)) cache.delete(id);
  return all.map(k => {
    if (!live.has(k.address)) return k;
    let entry = cache.get(k.address);
    if (entry?.parent !== k.parent || entry.created !== k.created_ms) {
      entry = { parent: k.parent, created: k.created_ms };
      cache.set(k.address, entry);
    }
    const linked = k.die_with_parent ?? entry.linked;
    if (linked === false) return { ...k, parent: null };
    if (linked === true) return k;
    if (!entry.pending && Date.now() >= (entry.retry ?? 0)) {
      entry.pending = true;
      launch(k.address, value => {
        entry.pending = false;
        if (typeof value === "boolean") entry.linked = value;
        else entry.retry = Date.now() + 15000;
      });
    }
    return { ...k, lifetimeUnknown: true };
  });
}

export function sessionTree(view, all, cx, hc) {
  return lifetimeTree(all, view.lifetimes ??= new Map(), (id, save) => {
    cx.spawn(async ctx => {
      let value;
      try {
        const r = await hc(["get", id, "--json"]);
        if (r.code === 0) value = JSON.parse(r.stdout).die_with_parent;
      } catch (_) { /* A missing answer never means safe to close. */ }
      save(value);
      ctx.notify();
    });
  });
}
