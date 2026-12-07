import { defineConfig } from "wxt";

process.env.HOME;

// See https://wxt.dev/api/config.html
export default defineConfig({
  manifest: {
    name: "__MSG_extName__",
    description: "__MSG_extDescription__",
    default_locale: "en",
    permissions: ["messagesRead", "messagesMove", "accountsRead"],
    commands: {
      ...Object.fromEntries(
        Array.from(
          { length: 10 },
          (_, i) =>
            [
              `general-${i}`,
              {
                description: `__MSG_generalAction${i}_description__`,
              },
            ] as const,
        ),
      ),
    },
  },
  webExt: {
    binaries: {
      firefox: "/usr/bin/thunderbird",
    },
    firefoxProfile: `${process.env.HOME}/.thunderbird/1cwb17hv.default-release`,
    openDevtools: true,
  },
  imports: false,
});
