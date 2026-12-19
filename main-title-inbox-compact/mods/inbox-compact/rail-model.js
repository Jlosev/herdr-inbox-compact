// Preserve Inbox priority but never draw an address twice in the narrow rail.
export function railAgents({ ordered }) {
  const seen = new Set();
  return ordered.filter(a => !seen.has(a.address) && (seen.add(a.address), true));
}

// Stock Sheet letter colors and complete leading emoji, shared by the Spaces rail.
const STRONG = { ansi6: "#1b8a7e", ansi3: "#c8653a", ansi4: "#3f74d9", ansi5: "#7461e0", ansi2: "#2f8f55", ansi1: "#c24f84" };
const EMOJI = /^(?:[#*0-9]\uFE0F?\u20E3|\p{Regional_Indicator}{2}|(?:\p{Emoji_Presentation}|(?=[\u{1F000}-\u{1FFFF}])\p{Extended_Pictographic}|\p{Extended_Pictographic}(?=\uFE0F)|\p{Emoji_Modifier_Base}(?=\p{Emoji_Modifier}))\uFE0F?[\p{Emoji_Modifier}\u{E0020}-\u{E007F}]*(?:\u200D\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)*)(?![\p{Grapheme_Extend}\p{Emoji_Modifier}\u200D])/u;
export function spaceRailIdentity(name, color, letters, theme = {}) {
  const emoji = EMOJI.exec(name ?? "")?.[0];
  const key = color ?? "ansi6";
  const fill = (letters && STRONG[key]) || (key.startsWith("#") ? key : theme[key] ?? STRONG[key] ?? STRONG.ansi6);
  return { glyph: letters ? emoji ?? ([...(name ?? "")][0]?.toUpperCase() ?? "?") : emoji ?? null, fill };
}
