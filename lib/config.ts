import type { Folder } from "./folder";

export const ACTION_COUNT = 10;

export interface Action {
  name: string;
  /** accountId -> target folder in that same account */
  targets: Record<string, Folder>;
}

export interface Config {
  actions: Action[];
}

export function emptyConfig(): Config {
  return {
    actions: Array.from({ length: ACTION_COUNT }, () => ({
      name: "",
      targets: {},
    })),
  };
}

/** Fill in missing slots / fields of a config loaded from storage. */
export function normalizeConfig(raw: unknown): Config {
  const config = emptyConfig();
  const actions = (raw as Partial<Config> | undefined)?.actions;
  if (Array.isArray(actions)) {
    actions.slice(0, ACTION_COUNT).forEach((action, i) => {
      config.actions[i] = {
        name: typeof action?.name === "string" ? action.name : "",
        targets: { ...(action?.targets ?? {}) },
      };
    });
  }
  return config;
}

export function commandName(index: number): string {
  return `general-${index}`;
}

export function actionIndex(command: string): number | null {
  const match = /^general-(\d+)$/.exec(command);
  if (!match) return null;
  const index = Number(match[1]);
  return index < ACTION_COUNT ? index : null;
}
