import { defineBackground } from "#imports";
import { browserThunderbird } from "@/lib/browserThunderbird";
import { syncAllCommandDescriptions } from "@/lib/commandDescriptions";
import type { Folder } from "@/lib/folder";
import { removeTargetsIn } from "@/lib/folderLifecycle";
import { runAction } from "@/lib/runAction";

export default defineBackground(() => {
  const tb = browserThunderbird();

  // Serialize config read-modify-write so overlapping folder events don't
  // lose each other's updates.
  let pending = Promise.resolve();

  /** A target folder's path changed or it is gone: drop it and tell the user. */
  function forgetFolder(folder: Folder) {
    pending = pending
      .then(async () => {
        const { config, removed } = removeTargetsIn(await tb.loadConfig(), folder);
        if (removed === 0) return;
        await tb.saveConfig(config);
        await tb.notifyTargetsRemoved(folder, removed);
      })
      .catch((error) => console.error("Unified Mover: config update failed", error));
  }

  browser.commands.onCommand.addListener((command, tab) => {
    if (tab.id === undefined) return;
    runAction(command, tab.id, tb).catch((error) =>
      console.error(`Unified Mover: ${command} failed`, error),
    );
  });

  browser.folders.onRenamed.addListener((original) => forgetFolder(original));
  browser.folders.onMoved.addListener((original) => forgetFolder(original));
  browser.folders.onDeleted.addListener((deleted) => forgetFolder(deleted));

  tb.loadConfig()
    .then((config) => syncAllCommandDescriptions(config, tb))
    .catch((error) => console.error("Unified Mover: description sync failed", error));
});
