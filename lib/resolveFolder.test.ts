import { describe, expect, test } from "vitest";
import { resolveFolder } from "./resolveFolder";
import { fakeThunderbird } from "./testing/fakeThunderbird";

describe("resolveFolder", () => {
  test("falls back to the stored path when the cached id is stale", async () => {
    const { tb } = fakeThunderbird({
      folders: [
        { id: "new-session-id", accountId: "gmail", path: "/Receipts" },
        { id: "other", accountId: "gmail", path: "/Receipts/2025" },
      ],
    });

    const resolved = await resolveFolder(
      "gmail",
      { accountId: "gmail", path: "/Receipts", id: "old-session-id" },
      tb,
    );

    expect(resolved).toEqual({ folderId: "new-session-id" });
  });

  test("reports the target as missing when no folder has that path any more", async () => {
    const { tb } = fakeThunderbird({
      folders: [{ id: "x", accountId: "gmail", path: "/Receipts/2025" }],
    });

    expect(await resolveFolder("gmail", { accountId: "gmail", path: "/Receipts" }, tb)).toEqual({
      skip: "target-missing",
    });
  });
});
