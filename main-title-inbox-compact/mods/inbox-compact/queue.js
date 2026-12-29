function activeCards({ visibleGroups }) {
  return visibleGroups.flatMap(g => [...g.pinned, ...g.out]);
}

// Keep the last ready card and the newest worker adjacent even with an open snooze shelf.
// Hidden focus uses step's normal first/last fallback.
export function queueOrder(model) {
  const { visibleGroups, settledRows, busyRows } = model;
  return [...activeCards(model), ...busyRows, ...visibleGroups.flatMap(g => g.napRows), ...settledRows]
    .filter(a => !a.mod).map(a => a.address);
}

// Only the first previous-key press after submitting work skips the other workers.
export function previousAfterSend(model, current) {
  if (!model.work.some(a => a.address === current)) return null;
  const cards = activeCards(model).filter(a => !a.mod);
  return cards[cards.length - 1]?.address ?? null;
}

const needsAnswer = (model, a) => model.questions[a.address] || model.state(a) === "blocked";

// Remember rows before removal. A newer result or question may arrive in the same frame.
export function readyNeighbors(model, current) {
  const ids = activeCards(model).filter(a => !a.mod && !needsAnswer(model, a)).map(a => a.address);
  const i = ids.indexOf(current);
  return i < 0 ? null : [...ids.slice(i + 1), ...ids.slice(0, i).reverse()];
}

export function nextCard(model, neighbors, eligible) {
  const cards = activeCards(model).filter(a => !a.mod && eligible(a));
  const ready = cards.filter(a => !needsAnswer(model, a));
  if (neighbors) {
    const byId = new Map(ready.map(a => [a.address, a]));
    for (const id of neighbors) if (byId.has(id)) return byId.get(id);
    if (ready.length) return ready[ready.length - 1];
  }
  const questions = cards.filter(a => needsAnswer(model, a));
  if (questions.length) return questions[questions.length - 1];
  if (ready.length) return ready[ready.length - 1];
  const workers = model.work.filter(a => !a.mod && eligible(a));
  return workers[0];
}

// Only a vanished foreground agent tab advances the queue.
export function afterClose(previous, tabs, model, neighbors = null) {
  if (!previous || tabs.has(previous)) return null;
  return nextCard(model, neighbors, a => tabs.has(a.tab))?.address ?? null;
}
