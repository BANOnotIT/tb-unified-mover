import { actionIndex } from "./config";
import { planMove, type ResolvedTarget } from "./planMove";
import { resolveFolder } from "./resolveFolder";
import type { MessageInfo, RunSummary, Thunderbird } from "./thunderbird";

/** Run the action bound to `command` on the messages selected in `tabId`. */
export async function runAction(
  command: string,
  tabId: number,
  tb: Thunderbird,
): Promise<void> {
  const index = actionIndex(command);
  if (index === null) return;
  const action = (await tb.loadConfig()).actions[index];
  if (Object.keys(action.targets).length === 0) {
    console.warn(`Unified Mover: ${command} has no target folders configured`);
    return;
  }

  const messages = await selectedMessages(tabId, tb);

  const targets: Record<string, ResolvedTarget> = {};
  for (const [accountId, target] of Object.entries(action.targets)) {
    targets[accountId] = await resolveFolder(accountId, target, tb);
  }

  const plan = planMove(messages, targets);
  const summary: RunSummary = {
    actionName: action.name,
    moved: 0,
    skipped: plan.skipped,
    failed: [],
  };
  for (const move of plan.moves) {
    try {
      await tb.moveMessages(move.messageIds, move.folderId);
      summary.moved += move.messageIds.length;
    } catch (error) {
      summary.failed.push({
        ...move,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  if (summary.skipped.length > 0 || summary.failed.length > 0) {
    await tb.notify(summary);
  }
}

async function selectedMessages(
  tabId: number,
  tb: Thunderbird,
): Promise<MessageInfo[]> {
  let page = await tb.getSelectedMessages(tabId);
  const messages = [...page.messages];
  while (page.id) {
    page = await tb.continueList(page.id);
    messages.push(...page.messages);
  }
  return messages;
}
