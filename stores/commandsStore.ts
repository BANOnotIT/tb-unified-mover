import type Alpine from "alpinejs";

export function createCommandsStore(Alpine: Alpine.Alpine) {
  return {
    commands: [] as browser.commands.Command[],

    async init() {
      let commands = await browser.commands.getAll();

      if (import.meta.env.DEV) {
        commands = commands.filter((cmd) => !cmd.name?.startsWith("wxt:"));
      }

      this.commands = commands.map((cmd) => Alpine.reactive(cmd));

      browser.commands.onChanged.addListener((commandChange) => {
        const { name, newShortcut } = commandChange;
        const command = this.commands.find((cmd) => cmd.name === name);
        if (command) {
          command.shortcut = newShortcut;
        }
      });
    },

    byName(name: string) {
      this.commands.find((cmd) => cmd.name === name);
    },
  };
}
