import { describe, expect, test } from "vitest";
import { emptyConfig } from "./config";
import { runAction } from "./runAction";
import { fakeThunderbird } from "./testing/fakeThunderbird";
import type { Folder } from "./folder";

const gmailInbox: Folder = { id: "g-in", accountId: "gmail", path: "/INBOX" };
const gmailReceipts: Folder = { id: "g-rc", accountId: "gmail", path: "/Receipts" };
const workInbox: Folder = { id: "w-in", accountId: "work", path: "/INBOX" };
const workBills: Folder = { id: "w-bl", accountId: "work", path: "/Bills" };
const newsInbox: Folder = { id: "n-in", accountId: "news", path: "/INBOX" };

/** "Receipts" in slot 3: gmail -> /Receipts, work -> /Bills. */
function setup() {
  const config = emptyConfig();
  config.actions[3] = {
    name: "Receipts",
    targets: {
      gmail: { accountId: "gmail", path: "/Receipts", id: "g-rc" },
      work: { accountId: "work", path: "/Bills", id: "w-bl" },
    },
  };
  return fakeThunderbird({
    folders: [gmailInbox, gmailReceipts, workInbox, workBills, newsInbox],
    messages: [
      { id: 1, folder: gmailInbox },
      { id: 2, folder: workInbox },
      { id: 3, folder: gmailInbox },
      { id: 4, folder: newsInbox },
    ],
    config,
  });
}

describe("runAction", () => {
  test("moves a mixed-account selection into each account's target, silently", async () => {
    const { tb, state, pathOf } = setup();
    state.selection = [1, 2, 3];

    await runAction("general-3", 1, tb);

    expect([pathOf(1), pathOf(2), pathOf(3)]).toEqual([
      "/Receipts",
      "/Bills",
      "/Receipts",
    ]);
    expect(state.notifications).toEqual([]);
  });

  test("moves every message of a selection that spans several pages", async () => {
    const { tb, state, pathOf } = setup();
    state.selection = [1, 2, 3];
    state.pageSize = 1;

    await runAction("general-3", 1, tb);

    expect([pathOf(1), pathOf(2), pathOf(3)]).toEqual([
      "/Receipts",
      "/Bills",
      "/Receipts",
    ]);
  });

  test("moves what it can and notifies once about messages it skipped", async () => {
    const { tb, state, pathOf } = setup();
    state.selection = [1, 4];

    await runAction("general-3", 1, tb);

    expect([pathOf(1), pathOf(4)]).toEqual(["/Receipts", "/INBOX"]);
    expect(state.notifications).toEqual([
      {
        actionName: "Receipts",
        moved: 1,
        skipped: [{ messageId: 4, accountId: "news", reason: "no-target" }],
        failed: [],
      },
    ]);
  });

  test("keeps moving other accounts when one move fails, and reports the failure", async () => {
    const { tb, state, pathOf } = setup();
    state.selection = [1, 2];
    state.failingFolders = ["g-rc"];

    await runAction("general-3", 1, tb);

    expect(pathOf(2)).toBe("/Bills");
    expect(state.notifications).toEqual([
      {
        actionName: "Receipts",
        moved: 1,
        skipped: [],
        failed: [
          { folderId: "g-rc", messageIds: [1], error: "cannot move into g-rc" },
        ],
      },
    ]);
  });

  test("an unconfigured slot leaves the selection alone without notifying", async () => {
    const { tb, state, pathOf } = setup();
    state.selection = [1, 2];

    await runAction("general-0", 1, tb);

    expect([pathOf(1), pathOf(2)]).toEqual(["/INBOX", "/INBOX"]);
    expect(state.notifications).toEqual([]);
  });
});
