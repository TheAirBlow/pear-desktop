import { type BrowserWindow, Menu, type MenuItem } from 'electron';
import { allPlugins } from 'virtual:plugins';

import type { MenuNode } from '@/types/settings';

const buildMenu = async (id: string, window: BrowserWindow) => {
  // A static import would deadlock startup: the loader leads back to the entry
  // module, which is still awaiting the plugins
  const { createContext } = await import('@/loader/menu');
  const plugin = (await allPlugins())[id];
  const template = await plugin?.menu?.(createContext(id, window));
  return Menu.buildFromTemplate(template ?? []);
};

const toNode = (item: MenuItem): MenuNode => ({
  label: item.label,
  description: item.toolTip || undefined,
  type: item.type === 'header' || item.type === 'palette' ? 'normal' : item.type,
  checked: item.checked,
  enabled: item.enabled,
  children: item.submenu?.items.filter((child) => child.visible).map(toNode),
});

export const getMenuPluginIds = async () =>
  Object.entries(await allPlugins())
    .filter(([, plugin]) => plugin.menu)
    .map(([id]) => id);

export const getMenuNodes = async (id: string, window: BrowserWindow) =>
  (await buildMenu(id, window)).items.filter((item) => item.visible).map(toNode);

export const clickMenuItem = async (
  id: string,
  path: number[],
  window: BrowserWindow,
) => {
  let items = (await buildMenu(id, window)).items;
  let item: MenuItem | undefined;
  for (const index of path) {
    item = items.filter((child) => child.visible)[index];
    items = item?.submenu?.items ?? [];
  }
  item?.click({}, window, window.webContents);
};
