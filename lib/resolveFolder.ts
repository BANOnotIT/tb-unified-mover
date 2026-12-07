import type { Folder } from "./folder";
import type { ResolvedTarget } from "./planMove";
import type { Thunderbird } from "./thunderbird";

/**
 * Turn a stored target into a folder id usable right now. The cached id is
 * tried first; ids are session-scoped, so fall back to the durable path.
 */
export async function resolveFolder(
  accountId: string,
  target: Folder,
  tb: Pick<Thunderbird, "getFolder" | "findFolders">,
): Promise<ResolvedTarget> {
  if (target.id) {
    const cached = await tb.getFolder(target.id);
    if (cached?.accountId === accountId && cached.path === target.path) {
      return { folderId: target.id };
    }
  }

  const found = (await tb.findFolders({ accountId, path: target.path })).find(
    (f) => f.accountId === accountId && f.path === target.path && f.id,
  );
  return found?.id ? { folderId: found.id } : { skip: "target-missing" };
}
