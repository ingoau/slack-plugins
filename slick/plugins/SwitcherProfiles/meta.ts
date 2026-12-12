import type { PluginCategory, SettingsSchema } from '$slick';

export const id = 'SwitcherProfiles';
export const pluginName = 'Switcher Profiles';
export const description =
  'Picking a person in the Cmd+K switcher opens their profile instead of your DM with them. Alt+Enter opens the DM.';
export const category: PluginCategory = 'people';
export const defaultEnabled = false;

export const settings = {} as const satisfies SettingsSchema;
