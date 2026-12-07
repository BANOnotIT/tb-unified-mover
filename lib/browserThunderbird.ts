import { normalizeConfig, type Config } from "./config";
import type { Folder } from "./folder";
import type { SkipReason } from "./planMove";
import type { FolderTree, RunSummary, Thunderbird } from "./thunderbird";

const CONFIG_KEY = "config";

type RawFolder = browser.folders.MailFolder;

function toTree(folder: RawFolder): FolderTree {
  return {
    id: folder.id,
    accountId: folder.accountId,
    path: folder.path,
    name: folder.name,
    subFolders: (folder.subFolders ?? []).map(toTree),
  };
}

const skipMessageKey: Record<SkipReason, string> = {
  "no-target": "notify_skippedNoTarget",
  "target-missing": "notify_skippedMissing",
};

async function accountName(accountId: string | undefined): Promise<string> {
  if (!accountId) return "?";
  try {
    return (await browser.accounts.get(accountId))?.name ?? accountId;
  } catch {
    return accountId;
  }
}

async function formatSummary(summary: RunSummary): Promise<string> {
  const t = browser.i18n.getMessage;
  const lines: string[] = [];
  if (summary.moved > 0) lines.push(t("notify_moved", [String(summary.moved)]));

  const skippedGroups = new Map<string, { accountId?: string; reason: SkipReason; count: number }>();
  for (const skip of summary.skipped) {
    const key = `${skip.accountId}\u0000${skip.reason}`;
    const group = skippedGroups.get(key) ?? { ...skip, count: 0 };
    group.count++;
    skippedGroups.set(key, group);
  }
  for (const group of skippedGroups.values()) {
    lines.push(
      t(skipMessageKey[group.reason], [
        String(group.count),
        await accountName(group.accountId),
      ]),
    );
  }

  for (const failure of summary.failed) {
    lines.push(t("notify_failed", [String(failure.messageIds.length), failure.error]));
  }
  return lines.join("\n");
}

/** The real Thunderbird, through the MailExtension APIs. */
export function browserThunderbird(): Thunderbird {
  return {
    async getFolder(id) {
      try {
        return await browser.folders.get(id);
      } catch {
        return undefined;
      }
    },
    async findFolders({ accountId, path }) {
      return browser.folders.query({ accountId, path });
    },

    getSelectedMessages: (tabId) => browser.mailTabs.getSelectedMessages(tabId),
    continueList: (pageId) => browser.messages.continueList(pageId),
    async moveMessages(messageIds, folderId) {
      await browser.messages.move(messageIds, folderId);
    },

    async loadConfig() {
      const stored = await browser.storage.local.get(CONFIG_KEY);
      return normalizeConfig(stored[CONFIG_KEY]);
    },
    async saveConfig(config: Config) {
      await browser.storage.local.set({ [CONFIG_KEY]: config });
    },
    onConfigChanged(listener) {
      browser.storage.onChanged.addListener((changes, area) => {
        if (area === "local" && CONFIG_KEY in changes) {
          listener(normalizeConfig(changes[CONFIG_KEY].newValue));
        }
      });
    },

    async notify(summary) {
      await browser.notifications.create({
        type: "basic",
        iconUrl: browser.runtime.getURL("/icon/48.png"),
        title: summary.actionName || browser.i18n.getMessage("extName"),
        message: await formatSummary(summary),
      });
    },

    async notifyTargetsRemoved(folder: Folder, count: number) {
      await browser.notifications.create({
        type: "basic",
        iconUrl: browser.runtime.getURL("/icon/48.png"),
        title: browser.i18n.getMessage("extName"),
        message: browser.i18n.getMessage("notify_targetsRemoved", [
          String(count),
          `${await accountName(folder.accountId)}${folder.path}`,
        ]),
      });
    },

    async listAccounts() {
      const accounts = await browser.accounts.list(true);
      return accounts.map((account) => ({
        id: account.id,
        name: account.name,
        type: account.type,
        folders: (account.rootFolder.subFolders ?? []).map(toTree),
      }));
    },
    async getCommands() {
      const commands = await browser.commands.getAll();
      return commands
        .filter((c) => c.name?.startsWith("general-"))
        .map((c) => ({ name: c.name!, shortcut: c.shortcut ?? "" }));
    },
    onCommandChanged(listener) {
      browser.commands.onChanged.addListener(({ name, newShortcut }) =>
        listener({ name, shortcut: newShortcut }),
      );
    },
    async setCommandDescription(name, description) {
      await browser.commands.update({ name, description });
    },
    async openShortcutSettings() {
      await browser.commands.openShortcutSettings();
    },
    message: (key) => browser.i18n.getMessage(key),
  };
}
