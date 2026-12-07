import type { Config } from "./config";
import type { Folder } from "./folder";
import type { SkippedMessage } from "./planMove";

/** The slice of a MessageHeader this extension cares about. */
export interface MessageInfo {
  id: number;
  folder?: Folder;
}

/** A folder and its subfolders, as shown in the folder picker. */
export interface FolderTree extends Folder {
  subFolders?: FolderTree[];
}

export interface AccountInfo {
  id: string;
  name: string;
  /** "imap", "pop3", "none" (Local Folders), "rss", "nntp", ... */
  type: string;
  folders: FolderTree[];
}

export interface CommandInfo {
  name: string;
  shortcut: string;
}

/** A page of messages; `id` is set when more pages follow. */
export interface MessagePage {
  id?: string | null;
  messages: MessageInfo[];
}

/** Outcome of one action run, used for the user-facing notification. */
export interface RunSummary {
  actionName: string;
  moved: number;
  skipped: SkippedMessage[];
  failed: { folderId: string; messageIds: number[]; error: string }[];
}

/**
 * Thin adapter over the Thunderbird WebExtension APIs. Production code talks
 * to Thunderbird only through this, so tests can use an in-memory fake.
 */
export interface Thunderbird {
  /** Look a folder up by its (session-scoped) id; undefined if it's gone. */
  getFolder(id: string): Promise<Folder | undefined>;
  /** Folders of an account whose path matches. */
  findFolders(query: { accountId: string; path: string }): Promise<Folder[]>;

  getSelectedMessages(tabId: number): Promise<MessagePage>;
  continueList(pageId: string): Promise<MessagePage>;
  moveMessages(messageIds: number[], folderId: string): Promise<void>;

  loadConfig(): Promise<Config>;
  saveConfig(config: Config): Promise<void>;
  /** Fires after the stored config changed (from any extension page). */
  onConfigChanged(listener: (config: Config) => void): void;
  notify(summary: RunSummary): Promise<void>;
  /** Tell the user that targets were dropped because `folder` went away. */
  notifyTargetsRemoved(folder: Folder, count: number): Promise<void>;

  listAccounts(): Promise<AccountInfo[]>;
  getCommands(): Promise<CommandInfo[]>;
  onCommandChanged(listener: (command: CommandInfo) => void): void;
  setCommandDescription(name: string, description: string): Promise<void>;
  openShortcutSettings(): Promise<void>;
  /** Localized UI string. */
  message(key: string): string;
}
