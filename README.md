# Inbox Compact for Herdr

Manage multiple AI coding agents across projects and machines from one searchable Herdr sidebar. See who needs a reply, who’s still working and which results are ready to review without leaving your terminal.

Inbox Compact uses the session status and parent links Herdr reports. You can follow agents from different harnesses in the same queue, including Claude Code, Codex, OpenCode and Pi.

![Herdr sidebar showing a pending Codex question, a blocked agent, a completed task and a working parent with one child](main-title-inbox-compact/preview.png)

## Work through the queue

- **Respond to blocked agents.** Click a card marked **Needs you** to open the session that’s waiting for input. In the screenshot, Atlas needs a decision on billing changes.
- **Review completed work.** Close the active agent tab or settle a result to move to a neighboring card. Reading a result keeps its place in the queue.
- **Follow child agents.** Expand a parent in Inbox to open a linked Herdr session. The tab bar highlights the parent with ↳ while its child is active. Click the parent to return. This works for child terminals that Herdr tracks.
- **Switch sessions.** Search by title or branch, filter by project or use the optional macOS shortcuts ⌘] and ⌘[ to step through visible agents.

## Install or update

Paste this into an agent running in Herdr.

> Read ~/.config/herdr-app/AGENTS.md and the recipe at https://github.com/Jlosev/herdr-inbox-compact/tree/main/main-title-inbox-compact. Review the files, then install or update the layout and its five mods together. Preserve my local edits and existing key bindings. Check each mod before switching layouts.

For manual setup, follow the [installation steps](main-title-inbox-compact/RECIPE.md#built-from). The layout ID is `main-title-inbox-compact`. Tested on macOS with Herdr App 0.1.21 and herdr-core 0.1.23.

## Extra question indicators for Codex

Inbox also detects pending questions from Codex terminal titles, even when the session still says Working. Click the question count to open a waiting chat, such as Studio in the screenshot.

**Exact counts are optional.** A count like `1+` means at least one question is pending. To get exact counts when available, enable **Count Codex questions** in Settings → Look. This lets Inbox read the current screen of flagged Codex sessions, including remote ones.

## Contributing

The `tests/` folder stays outside the installable layout. To run the tests, use Node.js from the repository root. They use synthetic sessions and run without a Herdr instance.

```sh
node --experimental-vm-modules --test tests/*.test.mjs
```

For changes to queue order, status detection or child tabs, include a test that demonstrates the behavior. For UI changes, run `herdr-app check` on each changed mod folder and try the interaction in Herdr.

## Credits

Inbox Compact is a fork of [T3 Inbox](https://github.com/JinJieBeWater/herdr-t3-inbox) by JinJieBeWater, the Inbox sidebar from [Herdr T3](https://github.com/JinJieBeWater/herdr-t3). Spaces and Tabs build on the mods bundled with [Herdr App](https://github.com/herdrdev/herdr-app).

[Apache License 2.0](LICENSE) · [Credits and icon licenses](main-title-inbox-compact/CREDITS.md)
