/**
 * A mail folder as this extension knows it, used for stored targets, message
 * locations and picker entries alike. `path` is the durable key within its
 * account; `id` is only valid for the current Thunderbird session (a cache).
 */
export interface Folder {
  /** Absent on folders that belong to no account (unified, virtual). */
  accountId?: string;
  path: string;
  id?: string;
  name?: string;
}

/** Whether `folder` is `parent` itself or lies anywhere below it. */
export function isWithin(folder: Folder, parent: Folder): boolean {
  return (
    folder.accountId === parent.accountId &&
    (folder.path === parent.path || folder.path.startsWith(parent.path + "/"))
  );
}
