// Codex CLI's own OSC title distinguishes action required from the running state.
// Only inspect the native queue summary to count questions; never parse chat history.
const ACTION = /^\[\s*[!.]\s*\]\s+Action Required(?:\s+\||$)/;
export function stripQuestionTitle(title) { return String(title ?? "").replace(/^\[\s*[!.]\s*\]\s+Action Required\s*\|\s*/, ""); }
export function pendingQuestion(a) {
  return (a.app === "codex" || a.program?.key === "codex") && ACTION.test(a.title ?? "");
}
export function questionCount(screen) {
  const lines = String(screen ?? "").split(/\r?\n/);
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!/^\s*•\s+Queued follow-up inputs\s*$/.test(lines[i])) continue;
    for (const line of lines.slice(i + 1, i + 8)) {
      if (!/^\s+\S/.test(line)) break;
      const match = /^\s*\?\s+(\d+)\s+questions?\s+·/.exec(line);
      if (match) return Number(match[1]) || null;
    }
  }
  // The native question overlay displays "n of total" and a "main prompt" footer.
  if (lines.some(line => /\bmain prompt\b/.test(line))) {
    const progress = lines.slice().reverse().find(line => /^\s*\d+ of \d+\s*$/.test(line));
    if (progress) return Number(progress.trim().split(" of ")[1]) || null;
  }
  return null;
}
export function nextQuestionState(old, pending, count, running) {
  if (!pending) return null;
  return {
    count: count ?? old?.count ?? null,
    alert: running && (!old || (count != null && old.count != null && count > old.count)),
  };
}

// Called only for a Codex title that already signals pending input.
export async function pollQuestion(agent, old, counts, hc) {
  const running = agent.status === "working";
  if (counts !== true) return { count: null, alert: running && !old };
  let count = null;
  try {
    const result = await hc(["read", "--json", agent.address]);
    if (result.code === 0) count = questionCount(JSON.parse(result.stdout).text);
  } catch { /* The title alone still signals pending input. */ }
  return nextQuestionState(old, true, count, running);
}
