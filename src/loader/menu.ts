import { deepmerge } from 'deepmerge-ts';
import { allPlugins } from 'virtual:plugins';

import * as config from '@/config';
import { setApplicationMenu } from '@/menu';

import type { MenuContext } from '@/types/contexts';
import type { PluginConfig } from '@/types/plugins';
import type { BrowserWindow } from 'electron';

export const createContext = (
  id: string,
  win: BrowserWindow,
): MenuContext<PluginConfig> => ({
  getConfig: async () =>
    deepmerge(
      (await allPlugins())[id]?.config ?? { enabled: false },
      config.get(`plugins.${id}`) ?? {},
    ) as PluginConfig,
  setConfig: async (newConfig) => {
    config.setPartial(
      `plugins.${id}`,
      newConfig,
      (await allPlugins())[id]?.config,
    );
  },
  window: win,
  refresh: async () => {
    setApplicationMenu(win);

    if (await config.plugins.isEnabled('in-app-menu')) {
      win.webContents.send('refresh-in-app-menu');
    }
  },
});
