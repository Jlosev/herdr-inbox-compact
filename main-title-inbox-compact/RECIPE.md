# Main Title Inbox Compact

The left sidebar puts Spaces above Inbox. Use Spaces to move between projects and Inbox to find the agent session that needs attention. The selected terminal stays visible beside both lists.

Inbox Compact is a fork of T3 Inbox by JinJieBeWater. [T3 Inbox](https://github.com/JinJieBeWater/herdr-t3-inbox) · [Upstream credits](CREDITS.md)

![Main Title Inbox Compact with sample agent sessions](preview.png)

## What you see

The sidebar starts at 268 px. A 46 px header sits above two blocks of equal weight. Spaces shows the project, relevant Git details, and an agent count. Inbox shows agent titles, their space, and status, grouped by machine. The 69 px footer holds settings and machine controls. Below 160 px the sidebar becomes a rail.

A 42 px tab bar sits above the terminal. Files and Changes open on the right and start closed. A 28 px status bar runs below the workspace. Colors follow the selected Herdr theme.

## How it behaves

- The filter beside the Spaces header's plus shows projects with at least one open agent session, including idle sessions. The list updates as sessions open or close and remembers the filter on this device.
- Click a space to switch, right-click for its menu, or drag to reorder. The header plus opens a space. Hover a space row and click its plus to open a terminal or launch an installed agent there. Worktrees follow their main checkout when both are shown.
- Inbox shows agents awaiting input and finished turns in the machine groups. A collapsed group shows a green dot when it contains an unseen Done card. Working and Settled have their own collapsible sections. Idle agents count in Spaces, while Inbox can keep settled agents out of its main list.
- Search by title or project from the Inbox header. Click an agent to open it. The optional macOS shortcuts in `keys.json` bind ⌘] and ⌘[ to the next and previous visible Inbox agent.
- Unnamed agent tabs can follow the agent's live title. Tab status marks show working, blocked, and unseen finished turns. An agent in the background can keep the spinner running while its parent is idle.

## Built from

Install `layouts/main-title-inbox-compact.json` and the four folders in `mods/` under the matching paths in the Herdr app home. If you want the shortcuts, merge just the `layout:main-title-inbox-compact` section of `keys.json`. In Herdr, switch to the layout named `main-title-inbox-compact`.

The root is a row. The left column contains the shipped workspace chrome, Spaces (`spaces-wt-launch`), and Inbox (`inbox-compact`). `space-new-menu` opens as a popup from a Spaces row. On the right, `tabs-title` sits over the active tab with the shipped pane header, Files and Changes, and workspace status.

The mods call Herdr's spaces, agents, panes and terminals APIs. They use Git for repository and worktree metadata, and read local project files for action checks and project icons. They use `hc` to list machines and persist settle and snooze labels. The built-in agent detection supplies the programs for the new-tab menu.

## Watch out

An agent must report status to Herdr to count in Spaces. A remote machine header can stay visible with no matching spaces so its controls remain available. The layout has been tested on macOS with Herdr 0.1.18.

## Done when

- The layout loads on a clean app home with the four mods and the built-in Herdr files.
- The Spaces filter hides a shell-only space, keeps a space with an idle agent, and restores the full list when switched off.
- Inbox shows a blocked agent and a working agent appears in Working. Selecting a card opens the corresponding tab.
- The per-space plus targets its own space. The normal tab bar and Files and Changes still work.
