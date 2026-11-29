import { View, div, svg, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { checking, closeOverlay, knownAgents, props, run, spaces, theme } from "herdr";

export default class SpaceNewMenu extends View {
  init(_props, cx) {
    this.spaceId = props()?.space;
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.programs = [];
    const space = spaces().find(s => s.id === this.spaceId);
    if (!space || checking()) return;
    this.loading = true;
    cx.spawn(async cx => {
      try {
        const programs = await knownAgents({ on: space.machine });
        this.programs = programs.filter(program => program.installed);
      } catch {
        this.failed = true;
      }
      this.loading = false;
      cx.notify();
    });
  }

  start(program) {
    const { overlay } = props();
    closeOverlay(overlay);
    if (!spaces().some(s => s.id === this.spaceId)) return;
    const args = { space: this.spaceId };
    if (program) {
      args.name = program.name;
      args.argv = program.run;
    }
    run("tab.new", args);
  }

  row(t, id, label, icon, program, hint = "") {
    return h_flex().id(id).h(31).px(9).gap(10).rounded(7).items_center().flex_none()
      .role("button").accessibility_label(label).cursor_pointer().text_color(t.foreground)
      .hover(s => s.bg(t.selected)).on_click(() => this.start(program))
      .child(icon).child(div().flex_1().truncate().child(label))
      .when(Boolean(hint), el => el.child(div().text_size(11).text_color(t.dim).child(hint)));
  }

  render() {
    const t = theme();
    const space = spaces().find(s => s.id === this.spaceId);
    const note = this.loading ? "Checking installed agents…" : this.failed ? "Could not check installed agents" : "No agents installed";
    const frame = v_flex().min_h(0).w_full().bg(t.popover).p(5).text_size(13)
      .id("space-new-menu").track_focus(this.handle);
    if (!space) return frame.child(div().p(9).text_color(t.dim).child("Space is unavailable"));
    return frame.h(Math.min(450, 68 + Math.max(1, this.programs.length) * 31))
      .on_key_down((e, cx) => {
        if (e.modifiers.control || e.modifiers.platform || e.modifiers.alt || !/^[1-9]$/.test(e.key)) return;
        const program = this.programs[Number(e.key) - 1];
        if (!program) return;
        cx.stop_propagation();
        this.start(program);
      })
      .child(div().px(9).py(6).text_size(11).text_color(t.dim).truncate().child(`New tab in ${space.name}`))
      .child(this.row(t, "terminal", "Terminal", svg("icons/shell.svg").size(14), null))
      .child(div().h(1).mx(4).my(3).bg(t.border))
      .child(v_flex().min_h(0).flex_1().overflow_y_scrollbar()
        .children(this.programs.map((program, i) => {
          const icon = program.tint ? svg(program.icon).size(14).text_color(t.foreground) : image(program.icon).size(14);
          return this.row(t, program.key, program.name, icon, program, i < 9 ? String(i + 1) : "");
        }))
        .when(this.programs.length === 0, el => el.child(div().px(9).py(6).text_size(11).text_color(t.dim).child(note))));
  }
}
