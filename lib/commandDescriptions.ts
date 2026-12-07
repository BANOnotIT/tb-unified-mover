import { commandName, type Config } from "./config";
import type { Thunderbird } from "./thunderbird";

/** Mirror an action's name into its command description (or restore the default). */
export function syncCommandDescription(
  config: Config,
  index: number,
  tb: Pick<Thunderbird, "setCommandDescription" | "message">,
): Promise<void> {
  const name = config.actions[index].name.trim();
  return tb.setCommandDescription(
    commandName(index),
    name || tb.message(`generalAction${index}_description`),
  );
}

export async function syncAllCommandDescriptions(
  config: Config,
  tb: Pick<Thunderbird, "setCommandDescription" | "message">,
): Promise<void> {
  await Promise.all(
    config.actions.map((_, index) => syncCommandDescription(config, index, tb)),
  );
}
