import { div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { inboxTop } from "./filter.js";
import { railAgents, spaceRailIdentity } from "./rail-model.js";
import { shared, layoutOptions } from "herdr";
import { programIcon } from "./program.js";
import { statusMark, STATUS_WORD } from "./status-mark.js";
import { namer } from "./name.js";
import { stop } from "./focus.js";
import { nearestAgentParent, childMark as relation } from "./tree.js";

export function inboxRail(view, t, model, actions) {
  const list = railAgents(model);
  const title = namer({ terminals: model.all, spaces: model.sp, agents: model.every });
  const spaces = new Map(model.sp.map(s => [s.id, s]));
  const listed = new Map(model.every.map(a => [a.address, a]));
  const colors = shared("space.colors") ?? {}, letters = layoutOptions().space_marks === "letter";
  const indices = new Map();
  const scroll = v_flex().id("inbox-rail-list").flex_1().min_h(0).gap(1)
    .overflow_y_scrollbar().mode("hover").track_scroll(view.listScroll)
    .on_scroll_wheel(() => view.cancelReveal());
  for (const [i, a] of list.entries()) {
    const active = a.address === model.inView, state = model.state(a);
    const children = model.kids.get(a.address)?.length ?? 0, question = model.questions?.[a.address];
    const parent = !a.mod && nearestAgentParent(a.address, model.term);
    const markInfo = parent && relation(a.address, model.term);
    const parentRow = parent && listed.get(parent.address);
    const parentName = parent && (parentRow ? title(parentRow) : parent.name || parent.title || parent.program?.name || parent.address);
    const label = [title(a), parentName ? `${markInfo.hint} · ${parentName}` : null, a.space_name, STATUS_WORD[state], question ? "Unanswered question" : null, children ? `${children} helpers` : null].filter(Boolean).join(" · ");
    const { glyph, fill } = spaceRailIdentity(spaces.get(a.space)?.name ?? a.space_name, colors[a.space], letters, t);
    const avatar = glyph ? h_flex().size(18).flex_none().rounded(5).bg(letters ? fill : t.chrome)
      .items_center().justify_center().text_size(10.5).font_bold().text_color("#ffffff").child(glyph)
      : div().size(12).rounded(4).bg(fill);
    const mark = statusMark("mods/inbox-compact", t, state) ?? div().size(6).rounded_full().border(1).border_color(t.dim);
    const row = h_flex().id(`inbox-rail-${a.address}`).w(40).h(28).flex_none().relative().rounded(6)
      .items_center().justify_center().cursor_pointer().role("button").accessibility_label(label).tooltip(label)
      .when(active, el => el.bg(t.selected)).hover(el => el.bg(t.hover))
      .on_click(() => actions.go(a))
      .child(avatar)
      .when(Boolean(parent), el => el.child(div().absolute().right(2).top(0).text_size(11).text_color(t.muted).child(markInfo.icon)))
      .child(div().absolute().left(2).bottom(2).size(12).items_center().justify_center().flex()
        .child(programIcon(a.program, 11, active ? t.foreground : t.muted) ?? svg("mods/workspace-chrome/terminal.svg").size(11).text_color(t.dim)))
      .child(div().absolute().right(2).bottom(2).size(12).items_center().justify_center().flex().child(mark))
      .when(Boolean(question), el => el.child(div().absolute().left(2).top(0).font_bold().text_size(12).text_color(t.blocked).child("?")));
    indices.set(a.address, i);
    scroll.child(h_flex().flex_none().justify_center().child(stop(view, t, `inbox-rail-${a.address}`, row)));
  }
  view.clockAt = Infinity;
  view.revealDrawn(model.inView, indices);
  return { top: inboxTop(view, t, model, true), list: scroll, addresses: [...indices.keys()] };
}
