# Unified Mover

A Thunderbird add-on that moves messages from the Unified Inbox (or any folder view) to **each account's own folder** with one keyboard shortcut.

Thunderbird's "Move to…" takes a single destination, so a selection that mixes accounts can't be filed into "each account's Archive" in one step. Unified Mover groups the selected messages by account and moves each group to the folder you've mapped for that account.

## Features

- 10 configurable actions, each bound to a keyboard shortcut of your choice
- Per-account target folder for every action (IMAP accounts only)
- Messages stay in their own account; there are no cross-account moves
- Silent on success; a notification appears only when messages are skipped or a move fails
- Targets are removed automatically when a folder is renamed, moved or deleted

## Requirements

- Thunderbird 140 ESR or newer
- IMAP accounts (POP, Local Folders, RSS and NNTP aren't supported)

## Usage

1. Open the add-on's options page.
2. For each action you want, give it a name and pick a target folder for each IMAP account.
3. Click **Change shortcuts…** and bind a key to the action in Thunderbird's shortcut manager.
4. Select messages in any folder and press the shortcut.

An action with no targets does nothing. Messages from accounts without a target are skipped and reported in a notification.

## Development

Built with [WXT](https://wxt.dev), TypeScript and Alpine.js (CSP build).

```sh
pnpm install
pnpm dev       # run in Thunderbird with live reload
pnpm build     # build into .output/
pnpm zip       # package for distribution
pnpm compile   # type-check
pnpm test      # run tests (Vitest)
```

`pnpm dev` uses the Thunderbird binary and profile path set in `wxt.config.ts`; change `webExt` there to match your machine.

See [docs/design.md](docs/design.md) for the design and its decisions.
