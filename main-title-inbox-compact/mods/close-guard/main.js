// When bound to this mod, Cmd-W closes the focused pane in a split, or the tab if it has one pane.
// Ask first when closing would interrupt a working or blocked agent in the dependent tree.
// Opened by Cmd-W or a tab close button. Enter closes, Esc cancels.

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { run, props, closeOverlay, theme, focused, spaces, panes, terminals } from "herdr";

const BUSY = { working: "working", blocked: "waiting for input" };

export default class CloseGuard extends View {
  init(_props, cx) {
    // Act only when opened as the Cmd-W dialog; a check render or a stray copy does nothing.
    if (!props()?.overlay) return;
    const f = focused();
    const explicitTab = props()?.tabId;
    this.tabId = explicitTab ?? f?.tab ?? null;
    const space = spaces().find((s) => s.tabs.some((t) => t.id === this.tabId));
    this.tab = space?.tabs.find((t) => t.id === this.tabId) ?? null;
    this.split = !explicitTab && (this.tab?.panes ?? 0) > 1;
    const allPanes = panes();
    this.pane = this.split ? allPanes.find((p) => p.tab === this.tabId && p.pane === f?.pane) : null;
    this.lastTab = !this.split && (space?.tabs.length ?? 0) <= 1;
    const roots = this.split ? [this.pane] : allPanes.filter((p) => p.tab === this.tabId);
    const all = terminals().filter((a) => a.state === "live");
    const affected = new Set(roots.map((p) => p?.terminal).filter(Boolean));
    // The UI cache can lag behind core during terminal creation or reconnect.
    const liveIds = new Set(all.map((a) => a.address));
    this.uncertain = [...affected].some((address) => !liveIds.has(address));
    // Core applies parent lifetime recursively, including children with their own pane.
    // An explicitly independent child's entire branch survives this close.
    const queue = [...affected];
    for (let i = 0; i < queue.length; i++) {
      for (const a of all) {
        if (a.parent !== queue[i] || a.die_with_parent === false || affected.has(a.address)) continue;
        affected.add(a.address);
        queue.push(a.address);
      }
    }
    this.busy = all.filter((a) => affected.has(a.address)).flatMap((a) => {
      const status = BUSY[a.status] ? a.status : Number(a.labels?.["herdr.bg"]) > 0 ? "working" : null;
      return status ? [{ ...a, status }] : [];
    });

    if (!this.tab || (this.split && !this.pane)) {
      closeOverlay(props().overlay);
      return;
    }
    if (this.busy.length === 0 && !this.uncertain) {
      this.closeTarget();
      return;
    }
    this.handle = cx.focus_handle();
    this.handle.focus();
  }

  closeTarget(confirmed = false) {
    closeOverlay(props().overlay);
    if (this.split) {
      run("pane.close", { pane: this.pane.pane });
    } else {
      run("tab.close", { id: this.tabId, ...(confirmed ? { confirmed } : {}) });
    }
  }

  no() {
    closeOverlay(props().overlay);
  }

  render(cx) {
    const t = theme();
    if (!this.handle) return div();
    const title = this.split ? "Close this pane?" : `Close “${this.tab.name}”?`;
    const button = (id, label, bg, fg, border, onClick) =>
      h_flex().id(id).h(32).px(14).items_center().rounded(8).border_1().border_color(border).bg(bg).text_color(fg).cursor_pointer().hover((s) => s.opacity(0.88)).on_click(onClick).child(label);
    return v_flex()
      .id("close-guard")
      .track_focus(this.handle)
      .on_key_down((e, cx) => {
        if (e.key === "enter") this.closeTarget(true);
        else if (e.key === "escape") this.no();
        else return;
        cx.stop_propagation();
      })
      .size_full()
      .min_h(0)
      .p(18)
      .gap(12)
      .bg(t.popover)
      .text_size(13)
      .child(h_flex().items_center().gap(8).child(div().flex_1().min_w(0).truncate().text_size(15).font_semibold().text_color(t.foreground).child(title)).child(div().text_size(11).text_color(t.dim).child("Esc")))
      .child(
        v_flex().flex_1().min_h(0).gap(4).overflow_y_scrollbar().text_color(t.muted)
          .children(this.busy.map((a) => h_flex().gap(6).child(div().text_color(t[a.status]).child("●")).child(div().truncate().child(`${a.name ?? a.program?.name ?? a.app ?? "Agent"}: ${BUSY[a.status]}`))))
          .child(div().text_color(t.dim).child(this.uncertain ? "Agent status is still loading. Closing may interrupt work." : this.lastTab ? `Active agents: ${this.busy.length}. This will also close the space.` : `Active agents: ${this.busy.length}. Closing will interrupt their work.`)),
      )
      .child(
        h_flex()
          .justify_end()
          .gap(8)
          .text_size(12)
          .child(button("no", "Cancel", t.raised, t.foreground, t.input, () => this.no()))
          .child(button("yes", "Close anyway", t.solid, t.solid_foreground, t.solid, () => this.closeTarget(true))),
      );
  }
}
