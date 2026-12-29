# Main Title Inbox Compact

A Herdr layout that puts Spaces and a searchable agent Inbox beside your terminal. Open child sessions from Inbox. The tab bar highlights their parent so you can jump back with one click. The Inbox shows who needs a reply, which agents are working and which conversations you’ve put away.

Inbox Compact is a fork of T3 Inbox by JinJieBeWater, the Inbox sidebar from Herdr T3. The Spaces and Tabs panels build on Herdr App's bundled mods. [T3 Inbox](https://github.com/JinJieBeWater/herdr-t3-inbox) · [Herdr T3](https://github.com/JinJieBeWater/herdr-t3) · [Herdr App](https://github.com/herdrdev/herdr-app)

![Main Title Inbox Compact with sample agent sessions](main-title-inbox-compact/preview.png)

## Install or update

Tested on macOS with Herdr App 0.1.21 and herdr-core 0.1.23. The layout uses Herdr’s built-in Sheet components. If you have an older copy, update the layout and all five mods together. After you close an agent tab or settle a result, Inbox moves focus to the next conversation in the queue.

Give your Herdr agent this prompt.

> Read ~/.config/herdr-app/AGENTS.md and the recipe at https://github.com/Jlosev/herdr-inbox-compact/tree/main/main-title-inbox-compact. Review the files, then install or update the layout and its five mods. Preserve my local edits and existing key bindings. Check each mod before switching layouts.

Inbox detects pending Codex questions from the terminal title. To show exact counts when available, enable **Count Codex questions** in Settings → Look. This lets Inbox read the current screen of flagged Codex sessions, including remote ones. The option is off by default.

[Layout details](main-title-inbox-compact/RECIPE.md) · [Apache License 2.0](LICENSE) · [Credits and icon licenses](main-title-inbox-compact/CREDITS.md)

## Run the tests

From the repository root, run `node --experimental-vm-modules --test tests/*.test.mjs`. The tests use synthetic sessions and require no running Herdr instance.
