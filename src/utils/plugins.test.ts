import { describe, expect, it } from 'vitest';
import { createPlugin, removePlugin, setPluginEnabled } from './plugins';
import { UserPlugin } from '../types';

const plugin: UserPlugin = {
  id: 'plugin-1',
  name: 'Revision helper',
  description: 'Organize revision sessions',
  icon: '🧠',
  enabled: true,
  createdAt: '2026-11-09T12:00:00.000Z',
};

describe('plugin management', () => {
  it('creates a plugin from trimmed user input', () => {
    const created = createPlugin({ name: '  Revision helper  ', description: '  Organize revision sessions ', icon: '🧠' }, 1234);
    expect(created).toMatchObject({
      name: 'Revision helper',
      description: 'Organize revision sessions',
      icon: '🧠',
      enabled: true,
      createdAt: new Date(1234).toISOString(),
    });
    expect(created.id).toMatch(/^plugin-1234-/);
  });

  it('toggles only the selected plugin', () => {
    const second = { ...plugin, id: 'plugin-2', enabled: false };
    expect(setPluginEnabled([plugin, second], 'plugin-1', false)).toEqual([
      { ...plugin, enabled: false },
      second,
    ]);
  });

  it('removes only the selected plugin', () => {
    expect(removePlugin([plugin, { ...plugin, id: 'plugin-2' }], 'plugin-1')).toEqual([
      { ...plugin, id: 'plugin-2' },
    ]);
  });
});
