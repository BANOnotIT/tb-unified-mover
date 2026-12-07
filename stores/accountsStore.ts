import type Alpine from "alpinejs";
export function createAccountsStore(Alpine: Alpine.Alpine) {
  return {
    accounts: [] as browser.accounts.MailAccount[],

    async init() {
      const accounts = await browser.accounts.list();

      this.accounts = accounts.map(Alpine.reactive);
    },

    byId(id: string) {
      this.accounts.find((acct) => acct.id === id);
    },
  };
}
