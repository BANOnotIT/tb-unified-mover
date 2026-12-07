import type { Alpine } from "alpinejs";
import { syncCommandDescription } from "@/lib/commandDescriptions";
import { commandName, type Config } from "@/lib/config";
import type { Folder } from "@/lib/folder";
import type { AccountInfo, FolderTree, Thunderbird } from "@/lib/thunderbird";

type FolderOption = Folder & { label: string };

interface AccountView {
  id: string;
  name: string;
  folders: FolderOption[];
}

interface SlotView {
  index: number;
  placeholder: string;
  shortcut: string;
}

function flatten(folders: FolderTree[], depth = 0): FolderOption[] {
  return folders.flatMap((folder) => [
    {
      accountId: folder.accountId,
      id: folder.id,
      path: folder.path,
      label: "  ".repeat(depth) + (folder.name ?? folder.path),
    },
    ...flatten(folder.subFolders ?? [], depth + 1),
  ]);
}

function accountView(account: AccountInfo): AccountView {
  return { id: account.id, name: account.name, folders: flatten(account.folders) };
}

/** Wire the options page to Thunderbird and start Alpine. */
export async function startOptions(tb: Thunderbird, Alpine: Alpine) {
  const [config, accounts, commands] = await Promise.all([
    tb.loadConfig(),
    tb.listAccounts(),
    tb.getCommands(),
  ]);

  const store = Alpine.reactive({
    text: {
      title: tb.message("optionsPage_title"),
      intro: tb.message("optionsPage_intro"),
      changeShortcuts: tb.message("optionsPage_changeShortcuts"),
    },
    config: config as Config,
    accounts: accounts.filter((a) => a.type === "imap").map(accountView),
    slots: config.actions.map(
      (_, index): SlotView => ({
        index,
        placeholder: tb.message(`generalAction${index}_description`),
        shortcut:
          commands.find((c) => c.name === commandName(index))?.shortcut ?? "",
      }),
    ),

    name(slot: SlotView): string {
      return this.config.actions[slot.index].name;
    },

    targetPath(slot: SlotView, account: AccountView): string {
      const target = this.config.actions[slot.index].targets[account.id];
      return target?.path ?? "";
    },

    async setTarget(slot: SlotView, account: AccountView, event: Event) {
      const path = (event.target as HTMLSelectElement).value;
      const targets = this.config.actions[slot.index].targets;
      const folder = account.folders.find((f) => f.path === path);
      if (folder) {
        targets[account.id] = {
          accountId: account.id,
          path: folder.path,
          id: folder.id,
        };
      } else {
        delete targets[account.id];
      }
      await save();
    },

    openShortcutSettings() {
      return tb.openShortcutSettings();
    },

    async setName(slot: SlotView, event: Event) {
      const value = (event.target as HTMLInputElement).value.trim();
      this.config.actions[slot.index].name = value;
      await save();
      await syncCommandDescription(this.config, slot.index, tb);
    },
  });

  const save = () => tb.saveConfig(Alpine.raw(store.config));

  tb.onConfigChanged((config) => {
    store.config = config;
  });

  tb.onCommandChanged(({ name, shortcut }) => {
    const slot = store.slots.find((s) => commandName(s.index) === name);
    if (slot) slot.shortcut = shortcut;
  });

  Alpine.store("options", store);
  Alpine.start();
}
