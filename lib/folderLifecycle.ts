import type { Config } from "./config";
import { isWithin, type Folder } from "./folder";

/**
 * A folder was renamed, moved or deleted: drop every target in or below it.
 * Following folders around isn't worth the hassle; the user re-picks instead.
 */
export function removeTargetsIn(
  config: Config,
  folder: Folder,
): { config: Config; removed: number } {
  let removed = 0;
  const actions = config.actions.map((action) => {
    const targets = Object.fromEntries(
      Object.entries(action.targets).filter(([, target]) => {
        const gone = isWithin(target, folder);
        if (gone) removed++;
        return !gone;
      }),
    );
    return { ...action, targets };
  });
  return { config: removed ? { actions } : config, removed };
}
