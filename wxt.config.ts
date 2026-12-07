import { defineConfig } from "wxt";
import { ACTION_COUNT, commandName } from "./lib/config";

// See https://wxt.dev/api/config.html
export default defineConfig({
  manifestVersion: 3,
  manifest: {
    name: "__MSG_extName__",
    description: "__MSG_extDescription__",
    default_locale: "en",
    browser_specific_settings: {
      gecko: {
        id: "unified-mover@bano.dev",
        strict_min_version: "140.0",
      },
    },
    permissions: [
      "messagesRead",
      "messagesMove",
      "accountsRead",
      "storage",
      "notifications",
    ],
    // Fixed slots; users bind keys in Thunderbird's shortcut manager.
    commands: Object.fromEntries(
      Array.from({ length: ACTION_COUNT }, (_, i) => [
        commandName(i),
        { description: `__MSG_generalAction${i}_description__` },
      ]),
    ),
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
