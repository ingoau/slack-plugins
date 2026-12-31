import type { PluginCategory, SettingsSchema } from '$slick';

export const id = 'Errata';
export const pluginName = 'Errata';
export const description =
  'Press Alt+Shift+F (Option+Shift+F on Mac) to write a bug or idea about Slack or your plugins and send it to your Errata server.';
export const category: PluginCategory = 'app';
export const defaultEnabled = false;

export const settings = {} as const satisfies SettingsSchema;
