# Inbox Compact for Herdr

Track multiple AI coding agents across projects and machines in a searchable sidebar below Spaces. See which sessions need input, which are working and which have finished. Expand a parent to open its child agents, then click the parent tab to return. The active terminal stays in view as you work through the queue.

![Inbox Compact showing Codex questions, agent status and a parent with one child](preview.png)

## What you see

The sidebar starts at 268 px. A 46 px header and a 32 px footer surround two equally weighted lists with a draggable divider. Spaces shows project names, agent counts and Git details for the selected project. Inbox groups cards by machine and keeps Working and Settled at the bottom.

Below 160 px the sidebar becomes a rail. Each agent keeps its space mark, program icon and status. In Settings → Look, choose letters or colors for space marks and decide whether the sidebar button collapses the sidebar to a rail or hides it.

The 46 px tab bar sits above the active terminal. Split panes have 32 px headers and optional gaps of 4, 8 or 12 px. Files and Changes share a 368 px panel on the right, initially closed. A 28 px status bar spans the bottom of the workspace. Colors follow the Herdr theme.

## How it behaves

- **Spaces.** Filter to spaces with agents, including idle sessions. Click a space to switch, right-click for its menu, or drag to reorder. The + in the header creates a space. Click + on a row to open a terminal or agent in that space. Worktrees appear under their checkout. Click a dim worktree to give it a space.

- **Inbox.** Search by title or branch. Use the filter to pick a space, or Shift-click to select several. Click a card to focus its session. The optional macOS shortcuts ⌘] and ⌘[ move through visible agents in either direction.

- **Status.** An exclamation mark means an agent needs input. A dot marks an unseen finished turn, a dashed circle means work is in progress, and idle cards have no status badge. Pin, snooze or settle a card to change where it appears. Expand a machine, Working or Settled to see its rows.

- **Codex questions.** A question mark brings a working session into the attention list without changing its status. Click the header count to open a pending chat. A plus after the count means the total is a lower bound. A new queue or an increase in the known count can trigger a notification with the tab or space name.

- **Children.** Expand a parent to see its helpers. A working child appears once under a visible parent. An attached child that finishes stays under its parent. Questions and requests for input still get their own cards. The ↳ mark means the child stops with its parent. If you see ↳?, keep the parent open until Herdr confirms the relationship. Independent children stand alone.

- **Tabs.** Unnamed agent tabs follow live titles. The tab bar groups attached children under their parent. When a child is active, click the parent tab marked ↳ to return. The close button stays hidden until you return. Split tabs and tabs with uncertain parent links remain visible. The active tab’s close button warns if closing could interrupt work. Escape cancels and Enter confirms. The supplied shortcuts leave the system close keys alone.

## Moving through the queue

After you close or settle a result, Inbox follows its visible neighbors. If you close a question, Inbox looks for another question, then a completed result, then the newest working agent. Closing a background tab leaves focus alone.

When Working is collapsed, you can still see the selected worker. After sending work, use the previous shortcut to jump back to the last ready card.

## Built from

Copy `layouts/main-title-inbox-compact.json` and the five folders in `mods/` to matching paths under the Herdr app home. Preserve local changes when updating. Merge the optional `layout:main-title-inbox-compact` section of `keys.json` only where the keys are free. Run `herdr-app check` on each mod folder, then switch to `main-title-inbox-compact`.

- The left column uses the built-in `sheet-side` with `part` set to `top` and `foot`. Between them, `spaces-wt-launch` opens `space-new-menu` for the chosen space, and `inbox-compact` draws the agent list.
- The right column puts `tabs-title` above the active tab and the built-in `sheet-pane` header. The tab’s × opens `close-guard`. The panel stack contains `files` and `changes` with `bare` enabled. The footer uses `workspace-status`.
- The mods read Herdr’s spaces, panes, agents and terminals. They use Git for checkout metadata and inspect project files for icons. They use `hc` for machine information, child lifetimes, and settle and snooze labels. Reconnect opens `hc machine login` in a local terminal. For a replaced machine, Connect removes and re-adds its saved connection.
- [T3 Inbox by JinJieBeWater](https://github.com/JinJieBeWater/herdr-t3-inbox) provides the original Inbox. See [credits and icon licenses](CREDITS.md).

## Watch out

The layout uses the Sheet components shipped with Herdr App 0.1.21. Install all five mods together. The tab close warning applies to the tab’s ×. Other ways of closing a pane or session can bypass it.

Inbox hides cached sessions while a remote machine is unavailable. It checks Codex titles every two seconds. **Count Codex questions** in Settings → Look is off by default. When enabled, Inbox uses `hc read` on flagged sessions to inspect the current terminal screen for a queue summary. It stores the count by terminal address locally and discards the screen text. If the summary is missing, the title still signals pending input.

## Done when

- A clean Herdr profile loads the layout with all five mods and no missing panels.
- The Spaces filter hides a shell-only space, keeps a space with an idle agent and restores the list when switched off. Opening the worktree list leaves unrelated spaces in place.
- An active child tab follows its parent. Working shows the pair once. Canceling the close warning keeps both sessions running.
- A Codex session with pending input shows a question mark with counts off. With counts on, a visible queue of two questions shows `? 2`.
- Both Inbox shortcuts follow visible rows in the full sidebar and the rail. Files and Changes open on the right.
