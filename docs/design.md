# Unified Mover — Design

## Problem

Thunderbird's Unified Inbox shows mail from all accounts together, but "Move to…" takes a single destination folder. A mixed-account selection can't be sent to "each account's own X folder" in one step. Unified Mover does that with one keyboard shortcut.

## Core model

- The manifest declares 10 fixed commands, `general-0` … `general-9`. Each one is an **action**.
- An action has:
  - a user-given **name**
  - an explicit **per-account target folder map**, configured by hand. There is no auto-fill or name matching.
- **IMAP accounts only.** POP, Local Folders, RSS and NNTP are not mappable.
- A target folder must be in **the same account** as the message. There are no cross-account moves.
- Folder references are stored as `{ accountId, path }`, with `id` kept as a cache. The docs only guarantee `MailFolderId` "throughout a session", and renaming or moving a folder invalidates it ([docs](https://webextension-api.thunderbird.net/en/mv3/folders.html#id12)). If the cached id fails, the folder is looked up again by path.
- Config is kept in `storage.local`. There is no export/import.

## Running an action

Runs from any folder view, not only the Unified Inbox.

1. Get the selected messages from the mail tab (handle paginated message lists).
2. Group the messages by account.
3. Move each group to that account's target with `messages.move`.

Rules:

- A message already in its target folder is a silent no-op and doesn't count as skipped.
- A message is **skipped** when its account has no target: non-IMAP, unmapped, or the target was deleted.
- **Feedback:** `notifications.create` fires **only on skip or error**, e.g. "3 moved, 1 skipped: no target for account X". Successes are silent.
  - A status-bar message would need an Experiment API ([guide](https://developer.thunderbird.net/add-ons/mailextensions/experiments), [examples incl. NotificationBox](https://github.com/thunderbird/webext-experiments)), so it's out of scope.
- Actions only move messages. There is no copy, tag or archive.
- There is no undo in v1. If it's needed later, add a "revert last action" command that records the original folders before moving.

## Shortcuts

- Triggered by keyboard only: no context menu or toolbar button.
- The manifest has no default keys (`suggested_key`).
- The user binds keys in Thunderbird's built-in shortcut manager. A button in options opens it with `commands.openShortcutSettings()` (TB 137+).
- Shortcut format is restricted to Firefox's rules ([MDN](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/commands#shortcut_values)): a modifier plus a key, or an F-key alone. Combos Thunderbird already uses never fire.
- Each command's description is updated with `commands.update({ name, description })` to show the action's name. The value in storage is the source of truth, and the description is updated at startup and on every change.
- Gmail-style single-key shortcuts are out of scope, because they would need an Experiment.

## Folder lifecycle

- `folders.onRenamed` / `folders.onMoved`: rewrite the stored mappings (path and cached id).
- `folders.onDeleted`: clear the mapping entry and flag the action as broken in options. At runtime the skip-and-notify rule covers it.

## Options page

Built with Alpine (CSP build), as now.

- Shows all 10 slots, matching the commands one-to-one. A slot without a name shows the fallback "General action #N".
- Each slot has:
  - an editable name
  - one folder picker per IMAP account
  - the current shortcut, read-only and kept live through `commands.onChanged`
- A "Change shortcuts…" button calls `commands.openShortcutSettings()`.
- Broken mappings (deleted folders) are flagged.

## Platform

- Manifest V3, minimum **Thunderbird 140 ESR**.
- Bump `@types/thunderbird-webext-browser` to a version that includes `commands.openShortcutSettings`. The current 127 lacks it.
- Permissions: `messagesRead`, `messagesMove`, `accountsRead`, `storage`, `notifications`.

## Audience and naming

- Personal use first, but ATN-ready: i18n through `_locales`, and no hard-coded personal assumptions in the extension's code. Dev-only config such as the profile path in `wxt.config.ts` is fine.
- One name everywhere: **"Unified Mover"** for `extName`, the options page title and `package.json`.
