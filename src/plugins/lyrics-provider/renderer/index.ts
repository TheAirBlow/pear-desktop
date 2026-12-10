import { getSongInfo } from '@/providers/song-info-front';
import { createRenderer } from '@/utils';

import { setConfig } from './config';
import { fetchLyrics, syncEnabledProviders } from './store';

import type { LyricsProviderPluginConfig } from '../types';
import type { SongInfo } from '@/providers/song-info';
import type { RendererContext } from '@/types/contexts';

export let netFetch: (
  url: string,
  init?: RequestInit,
) => Promise<[number, string, Record<string, string>]>;

export const renderer = createRenderer<
  Record<never, never>,
  LyricsProviderPluginConfig
>({
  onConfigChange(newConfig) {
    setConfig(newConfig);
    syncEnabledProviders();
  },

  async start(ctx: RendererContext<LyricsProviderPluginConfig>) {
    netFetch = ctx.ipc.invoke.bind(ctx.ipc, 'lyrics-provider:fetch');

    setConfig(await ctx.getConfig());

    ctx.ipc.on('peard:update-song-info', (info: SongInfo) => {
      fetchLyrics(info);
    });

    // The first song's info can arrive while the plugin is still starting
    // (before the listener above exists), so catch up with it
    const current = getSongInfo();
    if (current.videoId) fetchLyrics(current);
  },
});
