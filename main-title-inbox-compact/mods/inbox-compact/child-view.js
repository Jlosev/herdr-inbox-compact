// Modified from T3 Inbox by JinJieBeWater. See ../../CREDITS.md.
import { div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { run } from "herdr";
import { kidStatus, kidTree, childMark } from "./tree.js";
import { STATUS_WORD, statusMark } from "./status-mark.js";
import { stop } from "./focus.js";

const ROW_HEIGHT = 26;
const ICONS = "mods/inbox-compact/icons";

export function inboxChildView(view, t, model, justDropped) {
  const byParent = new Map();
  const listed = new Map(model.every.map((a) => [a.address, a.status]));
  const withPane = new Set(model.ps.map((p) => p.terminal));
  const tree = (a) => {
    if (!byParent.has(a.address)) byParent.set(a.address, kidTree(model.all, a.address));
    return byParent.get(a.address);
  };
  const expanded = (a) => view.openChildren === a.address;
  const toggle = (a) => {
    const id = `children-${a.address}`, count = tree(a).length, open = expanded(a);
    const label = `${open ? "Hide" : "Show"} ${count} child ${count === 1 ? "agent" : "agents"}`;
    return stop(view, t, id, h_flex().id(id).h(20).px(4).gap(2).flex_none().items_center().rounded(4)
      .text_size(11).text_color(open ? t.foreground : t.muted).hover((s) => s.bg(t.hover))
      .cursor_pointer().role("button").accessibility_label(label).tooltip(label)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => {
        cx.stop_propagation();
        if (justDropped()) return;
        view.openChildren = open ? null : a.address;
        cx.notify();
      })
      .child(String(count))
      .child(svg(`${ICONS}/chevron-${open ? "down" : "right"}.svg`).size(11).flex_none()));
  };
  const wrap = (a, el) => {
    if (!expanded(a) || !tree(a).length) return el;
    const group = v_flex().id(`child-list-${a.address}`).ml(17).mr(8).pl(5).border_l(1).border_color(t.border);
    for (const { k, depth } of tree(a)) {
      const id = `child-${a.address}-${k.address}`;
      const name = k.name || k.template || k.program?.name || k.address;
      const status = kidStatus(k, listed);
      const link = childMark(k.address, model.term);
      const label = `${name} · ${STATUS_WORD[status] ?? "Waiting for status"}` + (link ? " · " + link.hint : "");
      const mark = statusMark("mods/inbox-compact", t, status) ?? div().size(5).rounded_full().bg(t.dim);
      group.child(stop(view, t, id, h_flex().id(id).h(ROW_HEIGHT).pl(5 + Math.min(depth, 4) * 9).pr(5).gap(7)
        .flex_none().min_w(0).items_center().rounded(4).text_size(12).text_color(t.foreground)
        .hover((s) => s.bg(t.hover)).cursor_pointer().role("button").accessibility_label(label).tooltip(label)
        .on_click((_e, cx) => {
          cx.stop_propagation();
          if (!justDropped()) run(withPane.has(k.address) ? "pane.focus" : "terminal.peek", { terminal: k.address });
        })
        .child(div().size(12).flex_none().flex().items_center().justify_center().child(mark))
        .child(div().flex_1().min_w(0).truncate().child(link ? `${link.icon} ${name}` : name))));
    }
    return v_flex().flex_none().child(el).child(group);
  };
  return { tree, toggle, wrap, height: (a) => expanded(a) ? tree(a).length * ROW_HEIGHT : 0 };
}
