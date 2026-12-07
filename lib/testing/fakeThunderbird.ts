import { emptyConfig, type Config } from "../config";
import type { Folder } from "../folder";
import type {
  AccountInfo,
  CommandInfo,
  MessageInfo,
  MessagePage,
  RunSummary,
  Thunderbird,
} from "../thunderbird";

export interface FakeState {
  folders: Folder[];
  messages: MessageInfo[];
  /** Ids of the messages selected in the mail tab. */
  selection: number[];
  /** How many messages getSelectedMessages/continueList return per page. */
  pageSize: number;
  /** Moves into these folder ids throw. */
  failingFolders: string[];
  config: Config;
  notifications: RunSummary[];
  removalNotices: { folder: Folder; count: number }[];
  accounts: AccountInfo[];
  commands: CommandInfo[];
  /** Command descriptions set through setCommandDescription. */
  descriptions: Record<string, string>;
  shortcutSettingsOpened: number;
}

/** In-memory Thunderbird for tests. Mutate `state` to set the scene. */
export function fakeThunderbird(initial: Partial<FakeState> = {}) {
  const state: FakeState = {
    folders: [],
    messages: [],
    selection: [],
    pageSize: 100,
    failingFolders: [],
    config: emptyConfig(),
    notifications: [],
    removalNotices: [],
    accounts: [],
    commands: Array.from({ length: 10 }, (_, i) => ({
      name: `general-${i}`,
      shortcut: "",
    })),
    descriptions: {},
    shortcutSettingsOpened: 0,
    ...initial,
  };

  const pages = new Map<string, MessageInfo[]>();
  let nextPage = 0;
  const commandListeners: ((command: CommandInfo) => void)[] = [];
  const configListeners: ((config: Config) => void)[] = [];

  function page(rest: MessageInfo[]): MessagePage {
    const messages = rest.slice(0, state.pageSize);
    const remaining = rest.slice(state.pageSize);
    if (remaining.length === 0) return { id: null, messages };
    const id = `page-${nextPage++}`;
    pages.set(id, remaining);
    return { id, messages };
  }

  const tb: Thunderbird = {
    async getFolder(id) {
      return state.folders.find((f) => f.id === id);
    },
    async findFolders({ accountId, path }) {
      // Thunderbird's `path` query is not guaranteed to be an exact match,
      // so the fake deliberately returns substring matches too.
      return state.folders.filter(
        (f) => f.accountId === accountId && f.path.includes(path),
      );
    },

    async getSelectedMessages() {
      return page(
        state.selection.map((id) => state.messages.find((m) => m.id === id)!),
      );
    },
    async continueList(pageId) {
      const rest = pages.get(pageId);
      if (!rest) throw new Error(`unknown page ${pageId}`);
      pages.delete(pageId);
      return page(rest);
    },
    async moveMessages(messageIds, folderId) {
      if (state.failingFolders.includes(folderId)) {
        throw new Error(`cannot move into ${folderId}`);
      }
      const folder = state.folders.find((f) => f.id === folderId);
      if (!folder) throw new Error(`no folder ${folderId}`);
      for (const message of state.messages) {
        if (messageIds.includes(message.id)) message.folder = folder;
      }
    },

    async loadConfig() {
      return structuredClone(state.config);
    },
    async saveConfig(config) {
      state.config = structuredClone(config);
      configListeners.forEach((listener) => listener(structuredClone(config)));
    },
    onConfigChanged(listener) {
      configListeners.push(listener);
    },
    async notify(summary) {
      state.notifications.push(summary);
    },
    async notifyTargetsRemoved(folder, count) {
      state.removalNotices.push({ folder, count });
    },

    async listAccounts() {
      return structuredClone(state.accounts);
    },
    async getCommands() {
      return structuredClone(state.commands);
    },
    onCommandChanged(listener) {
      commandListeners.push(listener);
    },
    async setCommandDescription(name, description) {
      state.descriptions[name] = description;
    },
    async openShortcutSettings() {
      state.shortcutSettingsOpened++;
    },
    message(key) {
      const slot = /^generalAction(\d+)_description$/.exec(key);
      return slot ? `General action #${Number(slot[1]) + 1}` : key;
    },
  };

  /** Simulate the user rebinding a key in Thunderbird's shortcut manager. */
  function changeShortcut(name: string, shortcut: string) {
    const command = state.commands.find((c) => c.name === name)!;
    command.shortcut = shortcut;
    commandListeners.forEach((listener) => listener({ name, shortcut }));
  }

  /** Where a message currently lives (folder path), for assertions. */
  const pathOf = (messageId: number) =>
    state.messages.find((m) => m.id === messageId)?.folder?.path;

  return { tb, state, pathOf, changeShortcut };
}
