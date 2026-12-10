import { createEffect } from 'solid-js';

import { t } from '@/i18n';
import { getSongInfo } from '@/providers/song-info-front';

import { config } from './renderer';
import { lyricsStore } from '@/plugins/lyrics-provider/renderer/store';;

import { detectLyricsLanguage } from '@/plugins/lyrics-provider/lyrics-language';
import { providerNames } from '@/plugins/lyrics-provider/providers';

import type { MusicPlayer } from '@/types/music-player';
import type { MusicPlayerAppElement } from '@/types/music-player-app-element';
import type { AppElement } from '@/types/queue';

// Language of the highest priority result, once every provider before it settled
const songLanguage = () => {
  for (const name of providerNames) {
    const { state, data } = lyricsStore.lyrics[name];
    if (state === 'fetching') return undefined;

    const text =
      data?.lyrics ?? data?.lines?.map((line) => line.text).join('\n');
    if (text) return data?.language ?? detectLyricsLanguage(text);
  }
  return undefined;
};

/** Skips, and optionally dislikes, songs whose lyrics are in a skipped language */
export const watchAutoSkip = (player: () => MusicPlayer | null) => {
  let skippedVideoId = '';

  createEffect(() => {
    const language = songLanguage();
    if (!language || !config()?.autoSkipLanguages?.[language]) return;

    // Skipped only once, so going back to the song plays it
    const videoId = getSongInfo().videoId;
    const api = player();
    if (videoId === skippedVideoId) return;
    if (api?.getVideoData().video_id !== videoId) return;
    skippedVideoId = videoId;

    const app = document.querySelector<MusicPlayerAppElement & AppElement>(
      'ytmusic-app',
    );
    if (config()?.autoDislikeSkippedLanguages) {
      app?.networkManager
        .fetch('/like/dislike', { target: { videoId } })
        .catch(console.error);
    }
    api.nextVideo();
    app?.handleAddToToastAction({
      addToToastAction: {
        item: {
          notificationTextRenderer: {
            successResponseText: {
              simpleText: t('plugins.synced-lyrics.auto-skip.toast', {
                language: t(
                  `plugins.synced-lyrics.lyrics-language.${language}`,
                ),
              }),
            },
          },
        },
      },
    });
  });
};
