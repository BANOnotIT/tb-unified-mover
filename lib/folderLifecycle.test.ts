import { describe, expect, test } from "vitest";
import { emptyConfig, type Config } from "./config";
import { removeTargetsIn } from "./folderLifecycle";

function configWith(...actions: Config["actions"][number]["targets"][]): Config {
  const config = emptyConfig();
  actions.forEach((targets, i) => {
    config.actions[i] = { name: `Action ${i}`, targets };
  });
  return config;
}

describe("removeTargetsIn (folder renamed, moved or deleted)", () => {
  test("removes every action's target pointing at that folder and counts them", () => {
    const config = configWith(
      {
        gmail: { accountId: "gmail", path: "/Receipts", id: "r" },
        work: { accountId: "work", path: "/Receipts", id: "w" },
      },
      { gmail: { accountId: "gmail", path: "/Receipts", id: "r" } },
    );

    const { config: next, removed } = removeTargetsIn(config, {
      accountId: "gmail",
      path: "/Receipts",
    });

    expect(removed).toBe(2);
    expect(next.actions[0].targets).toEqual({
      work: { accountId: "work", path: "/Receipts", id: "w" },
    });
    expect(next.actions[1].targets).toEqual({});
  });

  test("also removes targets nested inside the folder, but not prefix-named siblings", () => {
    const config = configWith(
      { gmail: { accountId: "gmail", path: "/Archive/Receipts" } },
      { gmail: { accountId: "gmail", path: "/Archive2" } },
    );

    const { config: next, removed } = removeTargetsIn(config, {
      accountId: "gmail",
      path: "/Archive",
    });

    expect(removed).toBe(1);
    expect(next.actions[0].targets).toEqual({});
    expect(next.actions[1].targets).toEqual({
      gmail: { accountId: "gmail", path: "/Archive2" },
    });
  });

  test("reports nothing removed for an unrelated folder", () => {
    const config = configWith({ gmail: { accountId: "gmail", path: "/Receipts" } });

    const { config: next, removed } = removeTargetsIn(config, {
      accountId: "gmail",
      path: "/Spam",
    });

    expect(removed).toBe(0);
    expect(next).toEqual(config);
  });
});
