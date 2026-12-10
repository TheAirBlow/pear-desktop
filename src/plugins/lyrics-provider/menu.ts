import { t } from '@/i18n';

import {
  defaultEnabledProviders,
  getEnabledProviders,
  isProviderEnabled,
  providerLabels,
  providerNames,
} from './providers';

import type { LyricsProviderPluginConfig } from './types';
import type { MenuContext } from '@/types/contexts';
import type { MenuItemConstructorOptions } from 'electron';

export const menu = async (
  ctx: MenuContext<LyricsProviderPluginConfig>,
): Promise<MenuItemConstructorOptions[]> => {
  const config = await ctx.getConfig();
  const enabledProviders = getEnabledProviders(config);

  return [
    {
      label: t('plugins.lyrics-provider.menu.preferred-provider.label'),
      toolTip: t('plugins.lyrics-provider.menu.preferred-provider.tooltip'),
      type: 'submenu',
      submenu: [
        {
          label: t('plugins.lyrics-provider.menu.preferred-provider.none.label'),
          toolTip: t(
            'plugins.lyrics-provider.menu.preferred-provider.none.tooltip',
          ),
          type: 'radio',
          checked: config.preferredProvider === undefined,
          click() {
            ctx.setConfig({ preferredProvider: undefined });
          },
        },
        ...enabledProviders.map(
          (provider) =>
            ({
              label: providerLabels[provider],
              type: 'radio',
              checked: config.preferredProvider === provider,
              click() {
                ctx.setConfig({ preferredProvider: provider });
              },
            }) as const,
        ),
      ],
    },
    {
      label: t('plugins.lyrics-provider.menu.providers.label'),
      toolTip: t('plugins.lyrics-provider.menu.providers.tooltip'),
      type: 'submenu',
      submenu: providerNames.map((provider) => ({
        label: providerLabels[provider],
        type: 'checkbox',
        checked: isProviderEnabled(provider, config),
        async click(item) {
          const currentConfig = await ctx.getConfig();
          const nextEnabledProviders = {
            ...defaultEnabledProviders,
            ...currentConfig.enabledProviders,
            [provider]: item.checked,
          };

          const update: Partial<LyricsProviderPluginConfig> = {
            enabledProviders: nextEnabledProviders,
          };

          if (!item.checked && currentConfig.preferredProvider === provider) {
            update.preferredProvider = undefined;
          }

          await ctx.setConfig(update);
          await ctx.refresh();
        },
      })),
    },
    {
      label: t('plugins.lyrics-provider.menu.show-lyrics-even-if-inexact.label'),
      toolTip: t(
        'plugins.lyrics-provider.menu.show-lyrics-even-if-inexact.tooltip',
      ),
      type: 'checkbox',
      checked: config.showLyricsEvenIfInexact,
      click(item) {
        ctx.setConfig({
          showLyricsEvenIfInexact: item.checked,
        });
      },
    },
    {
      label: t(
        'plugins.lyrics-provider.menu.use-ytm-lyrics-without-proxy.label',
      ),
      toolTip: t(
        'plugins.lyrics-provider.menu.use-ytm-lyrics-without-proxy.tooltip',
      ),
      type: 'checkbox',
      checked: config.useYTMLyricsWithoutProxy,
      click(item) {
        ctx.setConfig({
          useYTMLyricsWithoutProxy: item.checked,
        });
      },
    },
  ];
};
