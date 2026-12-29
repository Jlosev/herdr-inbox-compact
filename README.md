# Inbox Compact for Herdr

Run multiple Codex sessions in parallel and see which agents need a reply, which are still working and which have finished. Inbox Compact puts a searchable agent queue below Spaces in the Herdr sidebar, next to your active terminal.

![Herdr sidebar showing a pending Codex question, a blocked agent, a completed task and a working parent with one child](main-title-inbox-compact/preview.png)

## Work through the queue

- **Answer questions first.** Click the question count to jump to a waiting Codex session, even when its status still says Working. In the screenshot, Studio has a question and Atlas is blocked.
- **Review completed work.** Close the active agent tab or settle a result to move to a neighboring card. Reading a result keeps its place in the queue.
- **Follow child agents.** Expand a parent in Inbox to open a linked Herdr session. The tab bar highlights the parent with ↳ while its child is active. Click the parent to return. This works for child terminals that Herdr tracks.
- **Switch sessions.** Search by title or branch, filter by project or use the optional macOS shortcuts ⌘] and ⌘[ to step through visible agents.

## Install or update

Paste this into an agent running in Herdr.

> Read ~/.config/herdr-app/AGENTS.md and the recipe at https://github.com/Jlosev/herdr-inbox-compact/tree/main/main-title-inbox-compact. Review the files, then install or update the layout and its five mods together. Preserve my local edits and existing key bindings. Check each mod before switching layouts.

For manual setup, follow the [installation steps](main-title-inbox-compact/RECIPE.md#built-from). The layout ID is `main-title-inbox-compact`. Tested on macOS with Herdr App 0.1.21 and herdr-core 0.1.23.

**Codex question counts are optional.** By default, Inbox detects questions from the terminal title. A count like `1+` means at least one question is pending. To get exact counts when available, enable **Count Codex questions** in Settings → Look. This lets Inbox read the current screen of flagged Codex sessions, including remote ones.

## Contributing

The `tests/` folder stays outside the installable layout. To run the tests, use Node.js from the repository root. They use synthetic sessions and run without a Herdr instance.

```sh
node --experimental-vm-modules --test tests/*.test.mjs
```

For changes to queue order, status detection or child tabs, include a test that demonstrates the behavior. For UI changes, run `herdr-app check` on each changed mod folder and try the interaction in Herdr.

## Credits

Inbox Compact is a fork of [T3 Inbox](https://github.com/JinJieBeWater/herdr-t3-inbox) by JinJieBeWater, the Inbox sidebar from [Herdr T3](https://github.com/JinJieBeWater/herdr-t3). Spaces and Tabs build on the mods bundled with [Herdr App](https://github.com/herdrdev/herdr-app).

[Apache License 2.0](LICENSE) · [Credits and icon licenses](main-title-inbox-compact/CREDITS.md)
