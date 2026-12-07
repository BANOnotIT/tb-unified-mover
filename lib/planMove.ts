import type { Folder } from "./folder";

export interface PlannableMessage {
  id: number;
  folder?: Folder;
}

export type SkipReason = "no-target" | "target-missing";

/** What a single account's target resolved to at run time. */
export type ResolvedTarget = { folderId: string } | { skip: SkipReason };

export interface SkippedMessage {
  messageId: number;
  accountId: string | undefined;
  reason: SkipReason;
}

export interface MovePlan {
  moves: { folderId: string; messageIds: number[] }[];
  skipped: SkippedMessage[];
}

/**
 * Decide where each selected message goes: to its own account's target
 * folder. Messages already there are dropped silently; messages whose account
 * has no usable target are reported as skipped.
 */
export function planMove(
  messages: PlannableMessage[],
  targets: Record<string, ResolvedTarget>,
): MovePlan {
  const byFolder = new Map<string, number[]>();
  const skipped: SkippedMessage[] = [];

  for (const message of messages) {
    const accountId = message.folder?.accountId;
    const target = accountId === undefined ? undefined : targets[accountId];

    if (!target) {
      skipped.push({ messageId: message.id, accountId, reason: "no-target" });
      continue;
    }
    if ("skip" in target) {
      skipped.push({ messageId: message.id, accountId, reason: target.skip });
      continue;
    }
    if (message.folder?.id === target.folderId) continue;

    const ids = byFolder.get(target.folderId) ?? [];
    ids.push(message.id);
    byFolder.set(target.folderId, ids);
  }

  return {
    moves: [...byFolder].map(([folderId, messageIds]) => ({
      folderId,
      messageIds,
    })),
    skipped,
  };
}
