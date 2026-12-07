import { describe, expect, test } from "vitest";
import { planMove } from "./planMove";

const msg = (id: number, accountId: string, folderId: string) => ({
  id,
  folder: { id: folderId, accountId, path: folderId.split("://")[1] },
});

describe("planMove", () => {
  test("moves each message to the target folder of its own account", () => {
    const plan = planMove(
      [msg(1, "gmail", "gmail://INBOX"), msg(2, "work", "work://INBOX")],
      {
        gmail: { folderId: "gmail://Receipts" },
        work: { folderId: "work://Bills" },
      },
    );

    expect(plan.moves).toEqual([
      { folderId: "gmail://Receipts", messageIds: [1] },
      { folderId: "work://Bills", messageIds: [2] },
    ]);
    expect(plan.skipped).toEqual([]);
  });

  test("skips messages from accounts without a target, moving the rest", () => {
    const plan = planMove(
      [msg(1, "gmail", "gmail://INBOX"), msg(2, "news", "news://INBOX")],
      { gmail: { folderId: "gmail://Receipts" } },
    );

    expect(plan.moves).toEqual([
      { folderId: "gmail://Receipts", messageIds: [1] },
    ]);
    expect(plan.skipped).toEqual([
      { messageId: 2, accountId: "news", reason: "no-target" },
    ]);
  });

  test("reports a target folder that no longer exists as its own skip reason", () => {
    const plan = planMove([msg(1, "gmail", "gmail://INBOX")], {
      gmail: { skip: "target-missing" },
    });

    expect(plan.moves).toEqual([]);
    expect(plan.skipped).toEqual([
      { messageId: 1, accountId: "gmail", reason: "target-missing" },
    ]);
  });

  test("silently ignores messages already in their target folder", () => {
    const plan = planMove(
      [msg(1, "gmail", "gmail://Receipts"), msg(2, "gmail", "gmail://INBOX")],
      { gmail: { folderId: "gmail://Receipts" } },
    );

    expect(plan.moves).toEqual([
      { folderId: "gmail://Receipts", messageIds: [2] },
    ]);
    expect(plan.skipped).toEqual([]);
  });

  test("groups several messages of one account into a single move", () => {
    const plan = planMove(
      [
        msg(1, "gmail", "gmail://INBOX"),
        msg(2, "work", "work://INBOX"),
        msg(3, "gmail", "gmail://INBOX/sub"),
      ],
      {
        gmail: { folderId: "gmail://Receipts" },
        work: { folderId: "work://Bills" },
      },
    );

    expect(plan.moves).toEqual([
      { folderId: "gmail://Receipts", messageIds: [1, 3] },
      { folderId: "work://Bills", messageIds: [2] },
    ]);
  });

  test("skips messages that have no folder (e.g. opened .eml files)", () => {
    const plan = planMove([{ id: 7 }], {
      gmail: { folderId: "gmail://Receipts" },
    });

    expect(plan.moves).toEqual([]);
    expect(plan.skipped).toEqual([
      { messageId: 7, accountId: undefined, reason: "no-target" },
    ]);
  });
});
