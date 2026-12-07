import { UserPlugin } from '../types';

export type NewPluginInput = Pick<UserPlugin, 'name' | 'description' | 'icon'>;

export function createPlugin(input: NewPluginInput, now = Date.now()): UserPlugin {
  const idSuffix = Math.random().toString(36).slice(2, 8);
  return {
    id: `plugin-${now}-${idSuffix}`,
    name: input.name.trim(),
    description: input.description.trim(),
    icon: input.icon.trim() || '🧩',
    enabled: true,
    createdAt: new Date(now).toISOString(),
  };
}

export function setPluginEnabled(plugins: UserPlugin[], pluginId: string, enabled: boolean): UserPlugin[] {
  return plugins.map((plugin) => plugin.id === pluginId ? { ...plugin, enabled } : plugin);
}

export function removePlugin(plugins: UserPlugin[], pluginId: string): UserPlugin[] {
  return plugins.filter((plugin) => plugin.id !== pluginId);
}
