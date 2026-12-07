// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { Alpine as AlpineType } from "alpinejs";
import { fakeThunderbird } from "@/lib/testing/fakeThunderbird";
import type { AccountInfo } from "@/lib/thunderbird";

const html = readFileSync(join(__dirname, "index.html"), "utf8");
const appMarkup = /<body>([\s\S]*?)<script/.exec(html)![1];

const gmail: AccountInfo = {
  id: "gmail",
  name: "Gmail",
  type: "imap",
  folders: [
    { id: "g-in", accountId: "gmail", path: "/INBOX", name: "Inbox" },
    {
      id: "g-rc",
      accountId: "gmail",
      path: "/Receipts",
      name: "Receipts",
      subFolders: [
        { id: "g-rc-25", accountId: "gmail", path: "/Receipts/2025", name: "2025" },
      ],
    },
  ],
};
const pop: AccountInfo = { id: "pop", name: "Old POP", type: "pop3", folders: [] };

let alpine: AlpineType | undefined;

/** Mount the real options page on a fresh Alpine instance. */
async function mount(fake = fakeThunderbird({ accounts: [gmail, pop] })) {
  vi.resetModules();
  alpine = (await import("@alpinejs/csp")).default as AlpineType;
  const { startOptions } = await import("./app");
  document.body.innerHTML = appMarkup;
  await startOptions(fake.tb, alpine);
  await settle();
  return fake;
}

async function settle() {
  await new Promise((r) => setTimeout(r, 0));
  await alpine!.nextTick();
}

const slot = (i: number) =>
  document.querySelector<HTMLElement>(`[data-slot="${i}"]`)!;

afterEach(() => {
  alpine?.stopObservingMutations();
  alpine?.destroyTree(document.body);
  document.body.innerHTML = "";
});

describe("options page", () => {
  test("shows all 10 slots with fallback names, shortcuts and IMAP accounts only", async () => {
    const fake = fakeThunderbird({ accounts: [gmail, pop] });
    fake.state.commands[3].shortcut = "Ctrl+Shift+3";
    await mount(fake);

    expect(document.querySelectorAll("[data-slot]")).toHaveLength(10);
    const row = slot(3);
    expect(row.querySelector<HTMLInputElement>("input[name=name]")!.placeholder).toBe(
      "General action #4",
    );
    expect(row.querySelector(".shortcut")!.textContent).toBe("Ctrl+Shift+3");
    expect(row.textContent).toContain("Gmail");
    expect(row.textContent).not.toContain("Old POP");
  });

  test("renaming an action saves it and shows the name in Thunderbird's shortcut list", async () => {
    const fake = await mount();

    const input = slot(3).querySelector<HTMLInputElement>("input[name=name]")!;
    input.value = "Receipts";
    input.dispatchEvent(new Event("change"));
    await settle();

    expect(fake.state.config.actions[3].name).toBe("Receipts");
    expect(fake.state.descriptions["general-3"]).toBe("Receipts");
  });

  test("clearing a name restores the generic command description", async () => {
    const fake = fakeThunderbird({ accounts: [gmail] });
    fake.state.config.actions[3].name = "Receipts";
    await mount(fake);

    const input = slot(3).querySelector<HTMLInputElement>("input[name=name]")!;
    expect(input.value).toBe("Receipts");
    input.value = "";
    input.dispatchEvent(new Event("change"));
    await settle();

    expect(fake.state.config.actions[3].name).toBe("");
    expect(fake.state.descriptions["general-3"]).toBe("General action #4");
  });

  test("picking a folder for an account saves it as that account's target", async () => {
    const fake = await mount();

    const select = slot(3).querySelector<HTMLSelectElement>("select[data-account=gmail]")!;
    expect([...select.options].map((o) => o.textContent)).toEqual([
      "—",
      "Inbox",
      "Receipts",
      "  2025",
    ]);
    select.value = "/Receipts/2025";
    select.dispatchEvent(new Event("change"));
    await settle();

    expect(fake.state.config.actions[3].targets).toEqual({
      gmail: { accountId: "gmail", path: "/Receipts/2025", id: "g-rc-25" },
    });
  });

  test("shows the saved target as selected and can clear it", async () => {
    const fake = fakeThunderbird({ accounts: [gmail] });
    fake.state.config.actions[3].targets = {
      gmail: { accountId: "gmail", path: "/Receipts", id: "old" },
    };
    await mount(fake);

    const select = slot(3).querySelector<HTMLSelectElement>("select[data-account=gmail]")!;
    expect(select.value).toBe("/Receipts");
    select.value = "";
    select.dispatchEvent(new Event("change"));
    await settle();

    expect(fake.state.config.actions[3].targets).toEqual({});
  });

  test("shows a shortcut rebound in Thunderbird's shortcut manager right away", async () => {
    const fake = await mount();

    fake.changeShortcut("general-5", "Alt+Shift+5");
    await settle();

    expect(slot(5).querySelector(".shortcut")!.textContent).toBe("Alt+Shift+5");
  });

  test("the change-shortcuts button opens Thunderbird's shortcut manager", async () => {
    const fake = await mount();

    document.querySelector<HTMLButtonElement>("button.change-shortcuts")!.click();
    await settle();

    expect(fake.state.shortcutSettingsOpened).toBe(1);
  });

  test("picks up config changed elsewhere (e.g. a target removed by the background)", async () => {
    const fake = fakeThunderbird({ accounts: [gmail] });
    fake.state.config.actions[3].targets = {
      gmail: { accountId: "gmail", path: "/INBOX", id: "g-in" },
    };
    await mount(fake);

    const renamed = structuredClone(fake.state.config);
    renamed.actions[3].targets.gmail = { accountId: "gmail", path: "/Receipts", id: "g-rc" };
    await fake.tb.saveConfig(renamed); // e.g. written by the background script
    await settle();

    // A later edit in the page must not resurrect the stale /INBOX target.
    const input = slot(3).querySelector<HTMLInputElement>("input[name=name]")!;
    input.value = "Receipts";
    input.dispatchEvent(new Event("change"));
    await settle();

    expect(fake.state.config.actions[3]).toEqual({
      name: "Receipts",
      targets: { gmail: { accountId: "gmail", path: "/Receipts", id: "g-rc" } },
    });
    expect(
      slot(3).querySelector<HTMLSelectElement>("select[data-account=gmail]")!.value,
    ).toBe("/Receipts");
  });
});
