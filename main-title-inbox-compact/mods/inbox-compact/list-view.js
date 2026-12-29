// Modified from T3 Inbox by JinJieBeWater. See ../../CREDITS.md.
import { div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { settings, layout } from "herdr";
import { glow, undoLabel } from "./tip.js";
import { MOTION, planMotion, flying } from "./motion.js";
import { focusStop, onStop, stop } from "./focus.js";
import { INBOX_TOP_HEIGHT, inboxTop } from "./filter.js";
import { FIRST, MORE, ago } from "./row-model.js";
import { projectMark } from "./project.js";

// T3's slim rows and Show more (h-9) and its shelves' headers (h-8), logical px.
export const SLIM = 36, SHELF = 32;
// T3's list: 1px between its items (gap-px), a card's item adding 2 above and below (py-0.5); 8 in, and a card's 2 more at the top.
export const STACK = 1, CARD_GAP = 5, LIST_TOP = 8;

const deviceLabel = ({ machine }) => machine ?? "This computer";

function sectionHeader(t, id, label, count, { icon, separated = false, open, hasDone = false } = {}) {
  return h_flex().id(id).h(SHELF).px(8).gap(7).flex_none().items_center()
    .when(separated, el => el.border_t(1).border_color(t.border))
    .text_size(12).font_normal().text_color(t.muted)
    .child(svg(icon).size(13).flex_none())
    .child(div().flex_1().min_w(0).truncate().child(label))
    .when(hasDone, el => el.child(div().size(7).flex_none().rounded_full().bg(t.ansi2)))
    .child(div().text_size(11).text_color(t.dim).child(String(count)))
    .when(open !== undefined, el => el
      .child(svg(`mods/inbox-compact/icons/chevron-${open ? "down" : "right"}.svg`).size(12).flex_none().text_color(t.dim)));
}

function deviceHeader(t, group, count, separated, open, hasDone = false) {
  const icon = `mods/workspace-chrome/${group.machine ? "server" : "monitor"}.svg`;
  return sectionHeader(t, `inbox-device-${group.key}`, deviceLabel(group), count, { icon, separated, open, hasDone });
}

export function searchList(view, t, model, results) {
  const { sp, ps, inView, since, now } = model;
  const spaces = new Map(sp.map((s) => [s.id, s])), indices = new Map();
  // Vertical padding lives in child spacers: pt/pb on an overflow_y_scroll container adds pt+pb of spurious scroll in GPUI.
  const list = v_flex().id("inbox-search-results").role("list_box").accessibility_label("Inbox search results")
    .flex_1().min_h(0).px(8).gap(STACK).overflow_y_scroll()
    .when(Boolean(view.searchScroll), (el) => el.track_scroll(view.searchScroll))
    .on_scroll_wheel(() => view.cancelReveal());
  list.child(div().id("inbox-search-top-pad").flex_none().h(LIST_TOP - STACK));
  const counts = new Map();
  for (const { a } of results) {
    const group = model.groupByAddress.get(a.address);
    counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  let index = 1, previous;
  for (const { a, title } of results) {
    const group = model.groupByAddress.get(a.address);
    if (group !== previous) {
      list.child(deviceHeader(t, group, counts.get(group), index > 1));
      previous = group;
      index++;
    }
    indices.set(a.address, index++);
    const active = a.address === view.inline.at, current = a.address === inView;
    const space = spaces.get(a.space) ?? { name: a.space_name ?? "" }, time = since(a);
    list.child(h_flex().id(`search-result-${a.address}`).h(SLIM).px(8).gap(10).flex_none().items_center().rounded(6)
      .role("list_box_option").accessibility_label(title).aria_selected(active).cursor_pointer()
      .when(active || current, (el) => el.bg(t.selected)).text_color(t.foreground)
      .on_mouse_move((_e, cx) => view.highlightInline(a.address, cx))
      .on_click((_e, cx) => view.submitInline(cx, a.address))
      .child(projectMark("mods/inbox-compact", space, 16, t, ps))
      .child(div().flex_1().min_w(0).truncate().text_size(13).child(title))
      .when(time > 0, (el) => el.child(div().flex_none().text_size(12).text_color(t.dim).child(ago(time, now)))));
  }
  if (!results.length) list.child(div().px(8).py(24).text_center().text_size(12).text_color(t.dim).child("No matching cards."));
  list.child(div().id("inbox-search-bottom-pad").flex_none().h(8 - STACK));
  view.clockAt = Infinity;
  view.revealDrawn(inView, indices, view.inline.query);
  return { top: inboxTop(view, t, model), list, addresses: [...indices.keys()] };
}

export function inboxList(view, t, model, drag, draw, cx) {
  const { now, every, sp, scope, kids, state, running, started, pinned, work, busyRows, settled, settledRows, groups } = model;
  const { d, dragging, plan, cardH, hot, aim, gap, others, placeholder, boundary, pinTo } = drag;
  const { card, slim, childrenHeight } = draw;
  const shown = groups.filter(group => group.list.length);
  const expanded = shown.filter(group => !group.collapsed);
  const folded = shown.filter(group => group.collapsed);
  const zoom = Number(settings()?.zoom) || 1;
  const lit = (id, color) => view.hot === id ? t.foreground : color;
  const scoped = sp.filter((s) => scope.includes(s.id));
  const lane = (section, xs, draw, spacing, lifting) => drag.lane(section, xs, draw, spacing, fly, lifting);
  const shelf = (id, label, count, open, icon, toggle) => stop(view, t, id,
    sectionHeader(t, id, label, count, { icon, open })
      .role("button").accessibility_label(`${open ? "Hide" : "Show"} ${label.toLowerCase()} agents`)
      .cursor_pointer().hover(s => s.bg(t.hover))
      .on_click((_e, cx) => { toggle(); cx.notify(); }));

  // The list's motion, as T3's (Sidebar.motion.ts): when the rows' order or sections change, a row that moved slides from
  // where it was, one that's new fades in from 40px above, one that left fades out where it was; 150ms ease-out. Not
  // while dragging (the lanes' gaps move then), and a change of more than 40 rows just shows. Herdr eases only later
  // changes to an element: a row that moves gets a new id, first drawn where it was, then let go to its place.
  const heightOf = (kind, key) => view.rowH[`${kind}:${key}`] ?? (kind === "slim" ? SLIM + STACK : (view.cardH ?? 78) + CARD_GAP);
  // Device headers and shelves share the scroll viewport. Track their height
  // along with the cards so motion and scroll targets follow the visible order.
  const place = () => {
    const at = [];
    let y = LIST_TOP;
    const mark = (key, h = SHELF + STACK) => { at.push({ key, y, h, kind: "marker" }); y += h; };
    const put = (a, kind, lifting) => {
      const h = lifting && plan && a.address === d.from ? 0 : heightOf(kind, a.address);
      at.push({ key: a.address, y, h, kind, a });
      y += h;
    };
    for (const group of expanded) {
      const lifting = dragging && group === drag.group;
      const gapH = cardH + CARD_GAP;
      const lane = (agents, kind) => {
        for (const a of agents) {
          if (lifting && plan?.gap === a.address) y += gapH;
          put(a, kind, lifting);
        }
      };
      mark(`m:device:${group.key}`, SHELF);
      if (lifting) y += 24 + (plan?.gap === "head-pinned" ? gapH : 0);
      lane(group.pinned, "card");
      if (lifting) y += 24 + (plan?.gap === "end-pinned" ? gapH : 0);
      if (lifting && !others(group.out).length && !(group.out.length > 0 && !plan)) {
        y += plan?.gap === "head-active" ? gapH : 36 + CARD_GAP;
      }
      lane(group.out, "card");
      if (lifting && plan?.gap === "end-active") y += gapH;
      if (group.nap.length) {
        mark(`m:snoozed:${group.key}`);
        lane(group.napRows, "slim");
      }
    }
    if (!shown.length) mark("m:empty");
    return at;
  };
  planMotion(view, place(), cx, { freeze: dragging || view.sweep?.moved, from: view.landed });
  view.landed = null;
  // A row in its wrapper, which flies: drawn first where it was (or 40px up and clear, coming in), then let go.
  const fly = (key, kind, child) => {
    return flying(view, key, child).on_size_change((size) => { view.rowH[`${kind}:${key}`] = size.height / zoom + (kind === "card" ? CARD_GAP : STACK); });
  };
  // A row that left, drawn inert where it was and fading out, riding as T3's clones do.
  const leaving = (x) => {
    if (x.kind === "marker") return null;
    let drawn;
    if (!kids.has(x.key)) kids.set(x.key, []); // Gone: drawn as it was, with no sub-agents.
    try { drawn = x.kind === "slim" ? slim(x.a, true) : card(x.a, true); } catch { return null; } // Gone with too much of its state.
    const away = view.motion.leaving;
    return div().id(`leaving-${x.key}-${view.motion.step}`).absolute().left(8).right(8).top(x.y + (away ? x.travel ?? 0 : 0))
      .opacity(away ? 0 : 1).transition("top", MOTION).transition("opacity", MOTION).child(drawn);
  };
  // When a drawn Working time next reads differently: by the second under a minute, then by the minute (status-mark.js took).
  view.clockAt = Math.min(Infinity, ...[...pinned, ...busyRows].filter(running).map(started).filter((at) => at > 0 && at < Infinity).map((at) => {
    const s = Math.max(0, Math.floor((now - at) / 1000));
    return at + (s < 60 ? s + 1 : (Math.floor(s / 60) + 1) * 60) * 1000;
  }));
  // Standalone Inbox draws its undo notice above the dock.
  const n = view.notice;
  const footer = (x) => !x?.hidden && ((x?.content?.mod === "t3-chrome" && Boolean(x.content.props?.footer)) || (x?.children ?? []).some(footer));
  const standaloneNotice = Boolean(n && !footer(layout()));
  const noticeSummary = standaloneNotice ? `${n.action} ${n.count} agent${n.count === 1 ? "" : "s"},` : "";
  const noticeUndo = standaloneNotice ? undoLabel("t3-tabs.undo", "inbox-compact.undo") : "";
  const noteW = (key, sub, pad = 0) => (size, cx) => {
    const w = Math.max(0, size.width / (Number(settings()?.zoom) || 1) - pad);
    if (sub === undefined) {
      if (view[key] === w) return;
      view[key] = w;
    } else {
      const map = (view[key] ??= {});
      if (map[sub] === w) return;
      map[sub] = w;
    }
    cx.notify();
  };
  const summaryW = view.noticeSummaryW?.[noticeSummary], undoW = view.noticeUndoW?.[noticeUndo];
  const showSummary = !(view.noticeW != null && summaryW > 0 && undoW > 0 && summaryW + 4 + undoW > view.noticeW + 0.5);
  const notice = standaloneNotice && h_flex().id(`undo-notice-${n.gen}`).absolute().left(0).right(0).top(-24).h(24).px(10).gap(4).items_center()
    .bg(t.chrome).text_size(11).text_color(t.dim).opacity(n.shown ? 1 : 0).transition("opacity", { duration: 200, easing: "ease-out" })
    .on_size_change(noteW("noticeW", undefined, 20))
    .when(showSummary, (el) => el.child(div().id("undo-notice-summary").flex_none().whitespace_nowrap().child(noticeSummary)))
    // As T3's InlineButton: medium, foreground, underlined on hover.
    .when(n.live, (el) => el.child(div().id("undo-notice-undo").flex_none().whitespace_nowrap().font_medium().text_color(t.foreground).hover((s) => s.underline())
      .role("button").accessibility_label(`Undo: ${n.action} ${n.count} agent${n.count === 1 ? "" : "s"}`)
      .on_size_change(noteW("noticeUndoW", noticeUndo))
      .on_click((_e, cx) => {
        cx.stop_propagation();
        view.undo(cx);
      })
      .child(noticeUndo)));
  const measureSummary = standaloneNotice && div().id(`undo-summary-measure-${noticeSummary}`).absolute().top(0).left(0).h(0).overflow_hidden().whitespace_nowrap()
    .text_size(11).font_normal().child(noticeSummary).on_size_change(noteW("noticeSummaryW", noticeSummary));
  const top = inboxTop(view, t, model);
  // Vertical padding lives in child spacers: pt/pb on an overflow_y_scroll container with a flex_1 filler adds pt+pb of spurious scroll in GPUI.
  const body = v_flex().id("inbox-list").relative().flex_1().min_h(0).px(8).overflow_y_scroll()
    .when(Boolean(view.listScroll), (el) => el.track_scroll(view.listScroll))
    .on_scroll_wheel(() => view.cancelReveal());
  // Count actual direct layout children, not just agent rows. Keep the exit layer one child even as ghosts change.
  const indices = new Map();
  let index = 0;
  const add = (el, address = null) => {
    if (address !== null) indices.set(address, index);
    body.child(el);
    index++;
  };
  const addLane = (section, agents, drawRow, gap, append, lifting) =>
    lane(section, agents, drawRow, gap, lifting).forEach((el, i) => append(el, agents[i].address));
  add(div().absolute().left(0).right(0).top(0).children(view.motion.exits.map(leaving).filter(Boolean)));
  add(div().id("inbox-top-pad").flex_none().h(LIST_TOP));
  if (!shown.length) {
    const filtered = scoped.length > 0 && every.length > 0;
    const all = "show-all-spaces";
    add(fly("m:empty", "marker", v_flex().px(8).py(24).gap(4).items_center().text_center().text_size(12).line_height("16px").text_color(t.dim)
      .child(div().child(!every.length ? "Nothing here yet. Agents and panes that report a status show up here."
        : !filtered ? "No matching cards." : scoped.length > 1 ? "Nothing in these spaces yet" : `Nothing in ${scoped[0].name} yet`))
      .when(filtered, (el) => el.child(stop(view, t, all, div().id(all).px(4).rounded(4).font_medium().text_color(t.foreground)
        .hover((s) => s.underline()).role("button").accessibility_label("Show all spaces")
        .on_click((_e, cx) => {
          const keyboard = onStop(view) === all;
          view.pick({ id: null }, false, cx);
          if (keyboard) focusStop(view, "inbox-scope");
        }).child("Show all spaces"), 4)))));
  }
  const foldButton = (group, separated) => {
    const { key, machine, collapsed } = group;
    const label = deviceLabel(group);
    const id = `inbox-device-${key}`;
    const done = collapsed ? [...group.pinned, ...group.out].filter(a => state(a) === "done").length : 0;
    const review = done ? `${done} ${done === 1 ? "agent" : "agents"} ready for review` : "";
    const action = `${collapsed ? "Show" : "Hide"} agents on ${label}`;
    const header = deviceHeader(t, group, group.list.length, separated, !collapsed, done > 0).cursor_pointer()
      .hover(s => s.bg(t.hover)).role("button").accessibility_label(review ? `${action}. ${review}` : action)
      .when(Boolean(review), el => el.tooltip(review))
      .on_mouse_move((_e, cx) => aim(null, cx))
      .on_click((_e, cx) => {
        if (collapsed) view.foldedDevices.delete(machine);
        else view.foldedDevices.add(machine);
        localStorage.setItem("devices.folded", JSON.stringify([...view.foldedDevices]));
        cx.notify();
      });
    return stop(view, t, id, header);
  };
  for (const [i, group] of expanded.entries()) {
    const { key, pinned, out, nap, napRows, napOpen } = group;
    const lifting = dragging && group === drag.group;
    add(foldButton(group, i > 0));

    if (lifting) {
      add(boundary(`pinned-${key}`, "Pinned", "pinned", pinTo(others(pinned)[0]?.address)));
      add(gap("head-pinned"));
    }
    addLane("pinned", pinned, card, CARD_GAP, add, lifting);
    if (lifting) {
      add(boundary(`active-${key}`, "Active", "active", { section: "active" }));
      if (others(out).length === 0 && !(out.length > 0 && !plan)) {
        add(plan?.gap === "head-active" ? gap("head-active") : placeholder("active", "Active"));
      }
    }
    addLane("active", out, card, CARD_GAP, add, lifting);

    if (nap.length) {
      const addShelf = (el, address = null) => add(v_flex().flex_none().mt(STACK).child(el), address);
      addShelf(fly(`m:snoozed:${key}`, "marker", shelf(`snoozed-header-${key}`, "Snoozed", nap.length, napOpen, "mods/inbox-compact/icons/alarm-clock.svg", () => {
        view.deviceShelves[key] = { ...view.deviceShelves[key], napOpen: !napOpen };
        localStorage.setItem("devices.shelves", JSON.stringify(view.deviceShelves));
      }).on_mouse_move((_e, cx) => aim(null, cx))));
      addLane("snoozed", napRows, slim, 0, addShelf);
    }
  }
  add(div().flex_1().min_h(0).on_mouse_move((_e, cx) => aim(null, cx)));
  add(div().id("inbox-bottom-pad").flex_none().h(8));
  const dock = v_flex().id("inbox-dock").flex_none().min_h(0).bg(t.chrome).border_t(1).border_color(t.border)
    .on_size_change(noteW("noticeW", undefined, 20))
    .relative().when(Boolean(notice), el => el.child(notice).child(measureSummary));
  const available = Math.max(0, (view.height ?? 360) - INBOX_TOP_HEIGHT - 2 * SHELF);
  const foldedHeight = Math.min(folded.length * SHELF, Math.floor(available * 0.3));
  if (folded.length) {
    dock.child(v_flex().id("inbox-folded-devices").px(8).h(foldedHeight).flex_none()
      .overflow_y_scroll().children(folded.map(group => foldButton(group, false))));
  }

  const more = view.settledOpen && settled.length > view.settledLimit;
  // Share the lower half when both shelves are open, lending unused space to the other shelf.
  const budget = Math.floor((available - foldedHeight) * 0.5);
  const workContent = busyRows.reduce((height, a) => height + (view.rowH[`work:${a.address}`] ?? view.cardH ?? 68),
    Math.max(0, busyRows.length - 1) * CARD_GAP);
  const workWanted = view.workOpen ? Math.max(30, workContent) : busyRows.length * SLIM;
  const settledContent = settledRows.reduce((height, a) => height + SLIM + STACK + childrenHeight(a), more ? SLIM : 0);
  const settledWanted = view.settledOpen ? Math.max(30, settledContent) : settledContent;
  const workingHeight = Math.min(workWanted, Math.max(Math.floor(budget / 2), budget - settledWanted));
  const settledHeight = Math.min(settledWanted, budget - workingHeight);
  const dockIndices = new Map();
  // The native scrollbar needs a definite viewport height.
  const dockViewport = (id, height, scroll) => v_flex().id(id).min_h(0).h(height).flex_none()
    .overflow_y_scrollbar().when(Boolean(scroll), el => el.track_scroll(scroll))
    .on_scroll_wheel(() => view.cancelReveal());

  const working = v_flex().id("inbox-working").px(8).flex_none()
    .when(folded.length > 0, el => el.border_t(1).border_color(t.border))
    .on_mouse_move((_e, cx) => aim(null, cx))
    .child(shelf("inbox-working-toggle", "Working", work.length, view.workOpen, "mods/workspace-chrome/clock.svg", () => {
      view.workOpen = !view.workOpen;
      localStorage.setItem("working.dock.open", String(view.workOpen));
    }));
  if (view.workOpen || busyRows.length) {
    const viewport = dockViewport("inbox-working-list", workingHeight, view.workScroll).gap(CARD_GAP);
    busyRows.forEach((agent, i) => {
      dockIndices.set(agent.address, { scroll: view.workScroll, index: i });
      if (!view.workOpen) {
        viewport.child(draw.workingSlim(agent));
        return;
      }
      const key = `work:${agent.address}`;
      viewport.child(v_flex().id(key).flex_none().child(card(agent)).on_size_change((size, cx) => {
        const height = size.height / zoom;
        if (view.rowH[key] !== height) { view.rowH[key] = height; cx.notify(); }
      }));
    });
    if (!work.length) viewport.child(div().px(8).pb(8).text_size(12).text_color(t.dim).child("No working agents."));
    working.child(viewport);
  }
  dock.child(working);

  const settledPanel = v_flex().id("inbox-settled").px(8).flex_none().border_t(1).border_color(t.border)
    .on_mouse_move((_e, cx) => aim({ section: "settled" }, cx))
    .child(shelf("inbox-settled-toggle", "Settled", settled.length, view.settledOpen, "mods/workspace-chrome/archive.svg", () => {
      view.settledOpen = !view.settledOpen;
      view.settledLimit = FIRST;
      localStorage.setItem("settled.dock.open", String(view.settledOpen));
    }).when(dragging, el => el.text_color(hot("settled") ? t.accent : t.muted)));
  if (view.settledOpen || settledRows.length) {
    const viewport = dockViewport("inbox-settled-list", settledHeight, view.settledScroll);
    const liftedSettled = dragging && settledRows.some(a => a.address === d.from);
    drag.lane("settled", settledRows, slim, STACK, (_key, _kind, el) => el, liftedSettled).forEach((el, i) => {
      dockIndices.set(settledRows[i].address, { scroll: view.settledScroll, index: i });
      viewport.child(el);
    });
    if (!settled.length) viewport.child(div().px(8).pb(8).text_size(12).text_color(t.dim).child("No settled agents."));
    if (more) {
      const id = "inbox-settled-more";
      viewport.child(stop(view, t, id, h_flex().id(id).h(SLIM).px(8).gap(10).flex_none().items_center().rounded(6)
        .text_color(lit(id, t.dim)).hover(s => s.bg(t.hover)).on_hover(glow(view, id))
        .role("button").accessibility_label("Show more settled agents")
        .on_click((_e, cx) => {
          view.hot = null;
          view.settledLimit += MORE;
          cx.notify();
        })
        .child(svg("mods/inbox-compact/icons/chevron-down.svg").size(16).flex_none())
        .child(`Show ${Math.min(MORE, settled.length - view.settledLimit)} more`)));
    }
    settledPanel.child(viewport);
  }
  dock.child(settledPanel);
  view.revealDrawn(model.inView, indices, "", dockIndices);
  return {
    top,
    list: v_flex().id("inbox-content").flex_1().min_h(0).child(body).child(dock),
    addresses: [...indices.keys(), ...dockIndices.keys()],
  };
}
