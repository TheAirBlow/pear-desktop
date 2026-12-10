import { t } from '@/i18n';
import { createPlugin } from '@/utils';

import { backend } from './backend';
import { menu } from './menu';
import { defaultEnabledProviders } from './providers';
import { renderer } from './renderer';

import type { LyricsProviderPluginConfig } from './types';

export default createPlugin<
  typeof backend,
  unknown,
  typeof renderer,
  LyricsProviderPluginConfig
>({
  name: () => t('plugins.lyrics-provider.name'),
  description: () => t('plugins.lyrics-provider.description'),
  restartNeeded: true,
  config: {
    enabled: false,
    enabledProviders: { ...defaultEnabledProviders },
    showLyricsEvenIfInexact: true,
    useYTMLyricsWithoutProxy: false,
  },

  menu,
  renderer,
  backend,
});
