import i18next from 'i18next';
import { setTheme } from 'mdui/functions/setTheme.js';
import 'mdui/mdui.css';
import 'mdui';

import { loadI18n, setLanguage, t as i18t } from '@/i18n';
import { LoggerPrefix } from '@/utils';
import { bootStandaloneSettings } from '@/plugins/settings-ui/standalone';
import {
  defaultTrustedTypePolicy,
  registerWindowDefaultTrustedTypePolicy,
} from '@/utils/trusted-types';

import {
  createContext,
  forceLoadRendererPlugin,
  forceUnloadRendererPlugin,
  getAllLoadedRendererPlugins,
  getLoadedRendererPlugin,
  loadAllRendererPlugins,
} from './loader/renderer';
import { startingPages } from './providers/extracted-data';
import {
  getLikeStatus,
  isShuffled,
  nextTrack,
  previousTrack,
  switchRepeat,
  toggleShuffle,
  updateLike,
} from './providers/player-ui';
import { createShareUrlRewriter } from './providers/share-url';
import { playVideo } from './providers/play-video';
import { setupSongInfo } from './providers/song-info-front';

import type { MusicPlayer } from '@/types/music-player';
import type { MusicPlayerAppElement } from '@/types/music-player-app-element';
import type { QueueResponse } from '@/types/music-player-desktop-internal';
import type { PluginConfig, PluginDef } from '@/types/plugins';
import type { QueueElement } from '@/types/queue';
import type { SearchBoxElement } from '@/types/search-box-element';
import type { RepeatMode } from '@/types/datahost-get-state';
import {
  sliceQueueDatasFromVideo,
  type QueueDataLike,
} from '@/providers/queue-playlist';

setTheme('dark');
// YouTube overwrites the classes of <html>, which drops mdui's theme class.
new MutationObserver(() => {
  if (!document.documentElement.classList.contains('mdui-theme-dark')) {
    setTheme('dark');
  }
}).observe(document.documentElement, { attributeFilter: ['class'] });

type PlayerBarController = {
  centerPlayerBar: () => void;
  hostElement?: HTMLElement;
  viewportSize?: number;
};

let api: (Element & MusicPlayer) | null = null;
let isPluginLoaded = false;
let isApiLoaded = false;
let firstDataLoaded = false;

registerWindowDefaultTrustedTypePolicy();

type PlayableEndpoint = {
  videoId?: string;
  playlistId?: string;
};

const collectPlayableEndpoints = (
  value: unknown,
  depth = 0,
  out: PlayableEndpoint[] = [],
): PlayableEndpoint[] => {
  if (!value || typeof value !== 'object' || depth > 14) return out;

  const record = value as Record<string, unknown>;

  const watchEndpoint = record.watchEndpoint as
    | { videoId?: string; playlistId?: string }
    | undefined;
  if (watchEndpoint?.videoId || watchEndpoint?.playlistId) {
    out.push({
      videoId: watchEndpoint.videoId,
      playlistId: watchEndpoint.playlistId,
    });
  }

  const watchPlaylistEndpoint = record.watchPlaylistEndpoint as
    | { playlistId?: string }
    | undefined;
  if (watchPlaylistEndpoint?.playlistId) {
    out.push({ playlistId: watchPlaylistEndpoint.playlistId });
  }

  for (const child of Object.values(record)) {
    collectPlayableEndpoints(child, depth + 1, out);
  }

  return out;
};

const scorePlayableEndpoint = (
  endpoint: PlayableEndpoint,
  preferAlbum = false,
): number => {
  let score = 0;
  const playlistId = endpoint.playlistId ?? '';

  if (playlistId.startsWith('OLAK5uy') || playlistId.startsWith('VLOLAK5uy')) {
    score += 100;
  }
  if (preferAlbum && playlistId.includes('OLAK')) {
    score += 40;
  }
  if (endpoint.videoId && playlistId) {
    score += 20;
  }
  if (playlistId.startsWith('RD')) {
    score -= 50;
  } else if (playlistId) {
    score += 10;
  }
  if (endpoint.videoId) {
    score += 5;
  }

  return score;
};

const findPlayableEndpoint = (
  value: unknown,
  preferAlbum = false,
): PlayableEndpoint | null => {
  const endpoints = collectPlayableEndpoints(value);
  if (endpoints.length === 0) return null;

  return [...endpoints].sort(
    (a, b) =>
      scorePlayableEndpoint(b, preferAlbum) -
      scorePlayableEndpoint(a, preferAlbum),
  )[0]!;
};

const getTextRuns = (value: unknown): string | null => {
  if (!value || typeof value !== 'object') return null;
  const runs = (value as { runs?: Array<{ text?: string }> }).runs;
  if (!Array.isArray(runs)) return null;
  const text = runs
    .map((run) => run?.text ?? '')
    .join('')
    .trim();
  return text || null;
};

const parsePlaylistInfo = (playlistId: string, data: unknown) => {
  const id = playlistId.startsWith('VL') ? playlistId.slice(2) : playlistId;
  let name: string | null = null;
  const tracks: Array<{
    videoId: string | null;
    title: string | null;
    artists?: string[];
    album?: string | null;
    duration?: string | null;
  }> = [];

  const visit = (value: unknown, depth = 0) => {
    if (!value || typeof value !== 'object' || depth > 14) return;

    const record = value as Record<string, unknown>;

    if (!name) {
      const header =
        (record.musicDetailHeaderRenderer as Record<string, unknown> | undefined) ??
        (
          record.musicEditablePlaylistDetailHeaderRenderer as
            | { header?: { musicDetailHeaderRenderer?: Record<string, unknown> } }
            | undefined
        )?.header?.musicDetailHeaderRenderer ??
        (record.musicResponsiveHeaderRenderer as
          | Record<string, unknown>
          | undefined);
      if (header) {
        name =
          getTextRuns(header.title) ??
          getTextRuns(
            (header as { header?: { title?: unknown } }).header?.title,
          );
      }
    }

    const renderer = record.playlistPanelVideoRenderer as
      | Record<string, unknown>
      | undefined;
    const flexible = record.musicResponsiveListItemRenderer as
      | Record<string, unknown>
      | undefined;

    if (renderer) {
      tracks.push({
        videoId: (renderer.videoId as string | undefined) ?? null,
        title: getTextRuns(renderer.title),
        artists: getTextRuns(renderer.shortBylineText)
          ? [getTextRuns(renderer.shortBylineText)!]
          : undefined,
        duration: getTextRuns(renderer.lengthText),
      });
    } else if (flexible) {
      const videoId =
        (flexible.playlistItemData as { videoId?: string } | undefined)
          ?.videoId ??
        (
          flexible.navigationEndpoint as
            | { watchEndpoint?: { videoId?: string } }
            | undefined
        )?.watchEndpoint?.videoId ??
        null;
      const flexColumns = flexible.flexColumns as
        | Array<{
            musicResponsiveListItemFlexColumnRenderer?: {
              text?: unknown;
            };
          }>
        | undefined;
      const title = getTextRuns(
        flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text,
      );
      const artistsText = getTextRuns(
        flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer?.text,
      );
      const fixedColumns = flexible.fixedColumns as
        | Array<{
            musicResponsiveListItemFixedColumnRenderer?: {
              text?: unknown;
            };
          }>
        | undefined;
      const duration = getTextRuns(
        fixedColumns?.[0]?.musicResponsiveListItemFixedColumnRenderer?.text,
      );

      if (videoId || title) {
        tracks.push({
          videoId,
          title,
          artists: artistsText
            ? artistsText
                .split('•')[0]
                ?.split(',')
                .map((part) => part.trim())
                .filter(Boolean)
            : undefined,
          duration,
        });
      }
    }

    for (const child of Object.values(record)) {
      visit(child, depth + 1);
    }
  };

  visit(data);

  // Deduplicate accidental deep-walk duplicates while preserving order.
  const seen = new Set<string>();
  const uniqueTracks = tracks.filter((track) => {
    const key = `${track.videoId ?? ''}:${track.title ?? ''}:${track.duration ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return {
    id,
    name,
    trackCount: uniqueTracks.length,
    tracks: uniqueTracks,
  };
};

const normalizePlaylistId = (browseId: string): string | null => {
  if (!browseId) return null;
  if (browseId === 'FEmusic_liked_playlists') return null;
  if (browseId.startsWith('VL')) return browseId.slice(2);
  // Library playlists / liked music use VL… or LM / PL…
  if (
    browseId.startsWith('PL') ||
    browseId.startsWith('OLAK5uy') ||
    browseId === 'LM' ||
    browseId.startsWith('RD')
  ) {
    return browseId;
  }
  return null;
};

const parseTrackCountFromSubtitle = (subtitle: string | null): number | null => {
  if (!subtitle) return null;
  const match = subtitle.match(
    /(\d[\d.,]*)\s+(songs?|canciones?|titres?|titoli|liederen|musiques?)/i,
  );
  if (!match?.[1]) return null;
  const count = Number(match[1].replaceAll(/[.,](?=\d{3}\b)/g, '').replace(',', '.'));
  // Prefer integer song counts; if decimal parsing looks wrong, strip non-digits.
  if (Number.isFinite(count) && Number.isInteger(count)) return count;
  const digits = Number(match[1].replaceAll(/\D/g, ''));
  return Number.isFinite(digits) ? digits : null;
};

const parseUserPlaylists = (data: unknown) => {
  const playlists: Array<{
    id: string;
    name: string | null;
    trackCount?: number | null;
    author?: string | null;
  }> = [];
  const seen = new Set<string>();

  const visit = (value: unknown, depth = 0) => {
    if (!value || typeof value !== 'object' || depth > 16) return;
    const record = value as Record<string, unknown>;

    const twoRow = record.musicTwoRowItemRenderer as
      | Record<string, unknown>
      | undefined;
    const listItem = record.musicResponsiveListItemRenderer as
      | Record<string, unknown>
      | undefined;

    const extractFromRenderer = (renderer: Record<string, unknown>) => {
      const browseId =
        (
          renderer.navigationEndpoint as
            | { browseEndpoint?: { browseId?: string } }
            | undefined
        )?.browseEndpoint?.browseId ??
        (
          (
            renderer.menu as
              | {
                  menuRenderer?: {
                    items?: Array<{
                      menuNavigationItemRenderer?: {
                        navigationEndpoint?: {
                          browseEndpoint?: { browseId?: string };
                        };
                      };
                    }>;
                  };
                }
              | undefined
          )?.menuRenderer?.items ?? []
        )
          .map(
            (item) =>
              item.menuNavigationItemRenderer?.navigationEndpoint
                ?.browseEndpoint?.browseId,
          )
          .find((id): id is string => Boolean(id));

      if (!browseId) return;
      const id = normalizePlaylistId(browseId);
      if (!id || seen.has(id)) return;

      const name =
        getTextRuns(renderer.title) ??
        getTextRuns(
          (
            (renderer.flexColumns as
              | Array<{
                  musicResponsiveListItemFlexColumnRenderer?: {
                    text?: unknown;
                  };
                }>
              | undefined)?.[0]?.musicResponsiveListItemFlexColumnRenderer
          )?.text,
        );

      const subtitle =
        getTextRuns(renderer.subtitle) ??
        getTextRuns(
          (
            (renderer.flexColumns as
              | Array<{
                  musicResponsiveListItemFlexColumnRenderer?: {
                    text?: unknown;
                  };
                }>
              | undefined)?.[1]?.musicResponsiveListItemFlexColumnRenderer
          )?.text,
        );

      const subtitleParts = subtitle
        ? subtitle
            .split('•')
            .map((part) => part.trim())
            .filter(Boolean)
        : [];
      const trackCount = parseTrackCountFromSubtitle(subtitle);
      const author =
        subtitleParts.find(
          (part) =>
            !/\d[\d.,]*\s+(songs?|canciones?|titres?|titoli|liederen|musiques?)/i.test(
              part,
            ),
        ) ?? null;

      seen.add(id);
      playlists.push({
        id,
        name,
        trackCount,
        author,
      });
    };

    if (twoRow) extractFromRenderer(twoRow);
    if (listItem) extractFromRenderer(listItem);

    for (const child of Object.values(record)) {
      visit(child, depth + 1);
    }
  };

  visit(data);
  return { playlists };
};

async function listenForApiLoad() {
  if (!isApiLoaded) {
    api = document.querySelector('#movie_player');
    if (api) {
      await onApiLoaded();

      return;
    }
  }
}

// One plugin's onPlayerApiReady throwing (e.g. a network-dependent fetch
// failing while offline) must not stop the app from initializing every
// other plugin - both the startup loop and the plugin:enable IPC handler
// call this instead of invoking onPlayerApiReady directly.
async function callOnPlayerApiReady(
  id: string,
  renderer: PluginDef<unknown, unknown, unknown>['renderer'],
  playerApi: MusicPlayer,
) {
  if (typeof renderer === 'function') return;
  try {
    await renderer?.onPlayerApiReady?.call(
      renderer,
      playerApi,
      createContext(id),
    );
  } catch (err) {
    console.error(
      LoggerPrefix,
      i18t('common.console.plugins.execute-failed', {
        pluginName: id,
        contextName: 'onPlayerApiReady',
      }),
    );
    console.trace(err);
  }
}

async function onApiLoaded() {
  type RepeatController = HTMLElement & {
    getState: () => {
      queue: {
        repeatMode: RepeatMode;
      };
    };
    onRepeatButtonClick: () => void;
  };

  // Workaround for macOS traffic lights
  {
    let osType = 'Unknown';
    if (window.electronIs.osx()) {
      osType = 'Macintosh';
    } else if (window.electronIs.windows()) {
      osType = 'Windows';
    } else if (window.electronIs.linux()) {
      osType = 'Linux';
    }
    document.documentElement.setAttribute('data-os', osType);
  }

  // YTM re-centers the player bar by clearing the widths of the left/right
  // controls and setting them again in the next animation frame. It does this
  // on every video data change, which can fire several times in a row while a
  // song is playing. When that runs from a frame callback (timers do with the
  // Performance Improvement plugin), a frame gets painted with the widths
  // cleared, so the song title and like buttons jump left and back.
  // Doing the clear, measure and set in one go means no frame sees the gap.
  {
    const playerBar = document.querySelector<
      HTMLElement &
        PlayerBarController & { polymerController?: PlayerBarController }
    >('ytmusic-player-bar');
    const controller = playerBar?.polymerController ?? playerBar;
    if (controller && typeof controller.centerPlayerBar === 'function') {
      controller.centerPlayerBar = function (this: PlayerBarController) {
        const host = this.hostElement ?? playerBar;
        const left = host?.querySelector<HTMLElement>('#left-controls');
        const right = host?.querySelector<HTMLElement>('#right-controls');
        if (!left || !right) return;

        left.style.width = '';
        right.style.width = '';
        // Same exceptions as YTM: these viewport sizes don't center the bar
        if (this.viewportSize === -3 || this.viewportSize === -4) return;

        const width = `${Math.max(left.offsetWidth, right.offsetWidth)}px`;
        left.style.width = width;
        right.style.width = width;
      };
    }
  }

  // Workaround for #2459
  document
    .querySelector('button.video-button.ytmusic-av-toggle')
    ?.addEventListener('click', () =>
      window.dispatchEvent(new Event('resize')),
    );

  window.ipcRenderer.on('peard:previous-video', () => {
    previousTrack();
  });
  window.ipcRenderer.on('peard:next-video', () => {
    nextTrack();
  });
  window.ipcRenderer.on('peard:play', (_) => {
    api?.playVideo();
  });
  window.ipcRenderer.on('peard:pause', (_) => {
    api?.pauseVideo();
  });
  window.ipcRenderer.on('peard:toggle-play', (_) => {
    if (api?.getPlayerState() === 2) api?.playVideo();
    else api?.pauseVideo();
  });
  window.ipcRenderer.on('peard:seek-to', (_, t: number) => api!.seekTo(t));
  window.ipcRenderer.on('peard:seek-by', (_, t: number) => api!.seekBy(t));
  window.ipcRenderer.on('peard:shuffle', () => {
    toggleShuffle();
  });

  window.ipcRenderer.on('peard:get-shuffle', () => {
    window.ipcRenderer.send('peard:get-shuffle-response', isShuffled());
  });

  const repeatModeOrder: RepeatMode[] = ['NONE', 'ALL', 'ONE'];

  const getRepeatController = () =>
    document.querySelector<RepeatController>('ytmusic-player-bar');

  const getRepeatMode = () =>
    getRepeatController()?.getState().queue.repeatMode;

  let preferredRepeatMode = getRepeatMode();

  const rememberPreferredRepeatMode = () => {
    preferredRepeatMode = getRepeatMode() ?? preferredRepeatMode;
  };

  const switchRepeatToMode = (targetMode: RepeatMode) => {
    const repeatController = getRepeatController();
    if (!repeatController) {
      return;
    }

    const currentMode = repeatController.getState().queue.repeatMode;
    const currentIndex = repeatModeOrder.indexOf(currentMode);
    const targetIndex = repeatModeOrder.indexOf(targetMode);
    if (currentIndex < 0 || targetIndex < 0) {
      return;
    }

    const repeatSwitches =
      (targetIndex - currentIndex + repeatModeOrder.length) %
      repeatModeOrder.length;
    for (let i = 0; i < repeatSwitches; i++) {
      repeatController.onRepeatButtonClick();
    }
  };

  document.addEventListener(
    'click',
    (event) => {
      if (
        event.target instanceof Element &&
        event.target.closest('#right-controls .repeat')
      ) {
        window.setTimeout(rememberPreferredRepeatMode, 0);
      }
    },
    { capture: true },
  );

  document.addEventListener('videodatachange', (event) => {
    const { detail } = event;
    if (detail?.name !== 'dataloaded') {
      return;
    }

    const modeToRestore = preferredRepeatMode;
    if (!modeToRestore || modeToRestore === 'NONE') {
      return;
    }

    window.setTimeout(() => {
      if (getRepeatMode() === 'NONE') {
        switchRepeatToMode(modeToRestore);
      }
    }, 350);
  });

  window.ipcRenderer.on(
    'peard:update-like',
    (_, status: 'LIKE' | 'DISLIKE' = 'LIKE') => {
      updateLike(document, status);
    },
  );
  window.ipcRenderer.on('peard:get-like-status', () => {
    window.ipcRenderer.send('peard:get-like-status-response', getLikeStatus());
  });
  window.ipcRenderer.on('peard:switch-repeat', (_, repeat: number = 1) => {
    switchRepeat(document, repeat);
    rememberPreferredRepeatMode();
  });
  window.ipcRenderer.on('peard:update-volume', (_, volume: number) => {
    const clampedVolume = Math.max(0, Math.min(100, volume));
    api?.setVolume(clampedVolume);
    for (const selector of ['#volume-slider', '#expand-volume-slider']) {
      const slider = document.querySelector<HTMLInputElement>(selector);
      if (slider) slider.value = String(clampedVolume);
    }
  });

  const isFullscreen = () => {
    const isFullscreen =
      document
        .querySelector<HTMLElement>('ytmusic-player-bar')
        ?.attributes.getNamedItem('player-fullscreened') ?? null;

    return isFullscreen !== null;
  };

  const clickFullscreenButton = (isFullscreenValue: boolean) => {
    const fullscreen = isFullscreen();
    if (isFullscreenValue === fullscreen) {
      return;
    }

    if (fullscreen) {
      document.querySelector<HTMLElement>('.exit-fullscreen-button')?.click();
    } else {
      document.querySelector<HTMLElement>('.fullscreen-button')?.click();
    }
  };

  window.ipcRenderer.on('peard:get-fullscreen', () => {
    window.ipcRenderer.send('peard:set-fullscreen', isFullscreen());
  });

  window.ipcRenderer.on(
    'peard:click-fullscreen-button',
    (_, fullscreen: boolean | undefined) => {
      clickFullscreenButton(fullscreen ?? false);
    },
  );

  window.ipcRenderer.on('peard:toggle-mute', (_) => {
    document
      .querySelector<HTMLElement & { onVolumeClick: () => void }>(
        'ytmusic-player-bar',
      )
      ?.onVolumeClick();
  });

  window.ipcRenderer.on('peard:play-video', (_, videoId: string) => {
    playVideo(document.querySelector('ytmusic-app'), videoId);
  });
  window.ipcRenderer.on('peard:get-queue', (_, requestId?: string) => {
    const queue = document.querySelector<QueueElement>('#queue');
    window.ipcRenderer.send('peard:get-queue-response', {
      requestId,
      items: queue?.queue.getItems(),
      autoPlaying: queue?.queue.autoPlaying,
      continuation: queue?.queue.continuation,
    } satisfies QueueResponse);
  });

  const addVideosToQueue = (
    videoIds: string[],
    queueInsertPosition: string,
  ) => {
    const queue = document.querySelector<QueueElement>('#queue');
    const app = document.querySelector<MusicPlayerAppElement>('ytmusic-app');
    if (!app || !Array.isArray(videoIds) || videoIds.length === 0) return;

    const store = queue?.queue.store.store;
    if (!store) return;

    const payload: {
      queueInsertPosition: string;
      videoIds: string[];
    } = {
      queueInsertPosition,
      videoIds,
    };

    app.networkManager
      .fetch('/music/get_queue', payload)
      .then((result) => {
        if (
          result &&
          typeof result === 'object' &&
          'queueDatas' in result &&
          Array.isArray(result.queueDatas)
        ) {
          const queueItems = store.getState().queue.items;
          const queueItemsLength = queueItems.length ?? 0;
          queue?.dispatch({
            type: 'ADD_ITEMS',
            payload: {
              nextQueueItemId: store.getState().queue.nextQueueItemId,
              index:
                queueInsertPosition === 'INSERT_AFTER_CURRENT_VIDEO'
                  ? queueItems.findIndex(
                      (it) =>
                        (
                          it.playlistPanelVideoRenderer ||
                          it.playlistPanelVideoWrapperRenderer
                            ?.primaryRenderer.playlistPanelVideoRenderer
                        )?.selected,
                    ) + 1 || queueItemsLength
                  : queueItemsLength,
              items: result.queueDatas
                .map((it) =>
                  typeof it === 'object' && it && 'content' in it
                    ? it.content
                    : null,
                )
                .filter(Boolean),
              shuffleEnabled: false,
              shouldAssignIds: true,
            },
          });
        }
      })
      .catch(() => {
        // ignore get_queue failures
      });
  };

  window.ipcRenderer.on(
    'peard:add-to-queue',
    (_, videoId: string, queueInsertPosition: string, insertIndex?: number,) => {
      const queue = document.querySelector<QueueElement>('#queue');
      const app = document.querySelector<MusicPlayerAppElement>('ytmusic-app');
      if (!app) return;

      const store = queue?.queue.store.store;
      if (!store) return;

      const hasCustomIndex = typeof insertIndex === 'number';

      app.networkManager
        .fetch('/music/get_queue', {
          queueContextParams: store.getState().queue.queueContextParams,
          queueInsertPosition: hasCustomIndex
            ? 'INSERT_AFTER_CURRENT_VIDEO'
            : queueInsertPosition,
          videoIds: [videoId],
        })
        .then((result) => {
          if (
            result &&
            typeof result === 'object' &&
            'queueDatas' in result &&
            Array.isArray(result.queueDatas)
          ) {
            const queueItems = store.getState().queue.items;
            const queueItemsLength = queueItems.length ?? 0;

            let index: number;
            if (hasCustomIndex) {
              index = Math.min(Math.max(insertIndex, 0), queueItemsLength);
            } else if (queueInsertPosition === 'INSERT_AFTER_CURRENT_VIDEO') {
              index =
                queueItems.findIndex(
                  (it) =>
                    (
                      it.playlistPanelVideoRenderer ||
                      it.playlistPanelVideoWrapperRenderer?.primaryRenderer
                        .playlistPanelVideoRenderer
                    )?.selected,
                ) + 1 || queueItemsLength;
            } else {
              index = queueItemsLength;
            }

            queue?.dispatch({
              type: 'ADD_ITEMS',
              payload: {
                nextQueueItemId: store.getState().queue.nextQueueItemId,
                index,
                items: result.queueDatas
                  .map((it) =>
                    typeof it === 'object' && it && 'content' in it
                      ? it.content
                      : null,
                  )
                  .filter(Boolean),
                shuffleEnabled: false,
                shouldAssignIds: true,
              },
            });
          }
        });
    },
  );
  window.ipcRenderer.on(
    'peard:add-playlist-to-queue',
    (
      _,
      playlistId: string,
      videoId: string | undefined,
      queueInsertPosition: string,
    ) => {
      const queue = document.querySelector<QueueElement>('#queue');
      const app = document.querySelector<MusicPlayerAppElement>('ytmusic-app');
      const store = queue?.queue.store.store;
      if (!app || !store) return;

      app.networkManager
        .fetch('/music/get_queue', {
          queueContextParams: store.getState().queue.queueContextParams,
          playlistId,
        })
        .then((result) => {
          const { queueDatas } = (result ?? {}) as { queueDatas?: unknown };
          if (!Array.isArray(queueDatas)) return;

          const items = (
            videoId
              ? sliceQueueDatasFromVideo(
                  queueDatas as QueueDataLike[],
                  videoId,
                )
              : queueDatas
          )
            .map((it) =>
              typeof it === 'object' && it && 'content' in it
                ? it.content
                : null,
            )
            .filter(Boolean);
          const queueItems = store.getState().queue.items;
          const selected = queueItems.findIndex(
            (it) =>
              (
                it.playlistPanelVideoRenderer ||
                it.playlistPanelVideoWrapperRenderer?.primaryRenderer
                  .playlistPanelVideoRenderer
              )?.selected,
          );

          queue.dispatch({
            type: 'ADD_ITEMS',
            payload: {
              nextQueueItemId: store.getState().queue.nextQueueItemId,
              index:
                queueInsertPosition === 'INSERT_AFTER_CURRENT_VIDEO' &&
                selected >= 0
                  ? selected + 1
                  : queueItems.length,
              items,
              shuffleEnabled: false,
              shouldAssignIds: true,
            },
          });
        })
        .catch(() => {
          // ignore get_queue failures
        });
    },
  );

  window.ipcRenderer.on(
    'peard:add-many-to-queue',
    (_, videoIds: string[], queueInsertPosition: string) => {
      addVideosToQueue(videoIds, queueInsertPosition);
    },
  );
  window.ipcRenderer.on(
    'peard:add-songs-to-playlist',
    async (
      _,
      responseChannel: string,
      playlistId: string,
      videoIds: string[],
    ) => {
      const app = document.querySelector<MusicPlayerAppElement>('ytmusic-app');
      if (!app) {
        window.ipcRenderer.send(responseChannel, 'YouTube Music is not ready');
        return;
      }

      try {
        await app.networkManager.fetch('/browse/edit_playlist', {
          playlistId,
          actions: videoIds.map((addedVideoId) => ({
            action: 'ACTION_ADD_VIDEO',
            addedVideoId,
          })),
        });
        window.ipcRenderer.send(responseChannel);
      } catch (error) {
        window.ipcRenderer.send(
          responseChannel,
          error instanceof Error
            ? error.message
            : 'Failed to add songs to playlist',
        );
      }
    },
  );
  window.ipcRenderer.on(
    'peard:get-playlist-info',
    async (_, responseChannel: string, playlistId: string) => {
      const app = document.querySelector<MusicPlayerAppElement>('ytmusic-app');
      if (!app) {
        window.ipcRenderer.send(responseChannel, 'YouTube Music is not ready');
        return;
      }

      try {
        const browseId = playlistId.startsWith('VL')
          ? playlistId
          : `VL${playlistId}`;
        const data = await app.networkManager.fetch<unknown, { browseId: string }>(
          '/browse',
          { browseId },
        );
        window.ipcRenderer.send(
          responseChannel,
          undefined,
          parsePlaylistInfo(playlistId, data),
        );
      } catch (error) {
        window.ipcRenderer.send(
          responseChannel,
          error instanceof Error
            ? error.message
            : 'Failed to get playlist info',
        );
      }
    },
  );
  window.ipcRenderer.on(
    'peard:get-user-playlists',
    async (_, responseChannel: string) => {
      const app = document.querySelector<MusicPlayerAppElement>('ytmusic-app');
      if (!app) {
        window.ipcRenderer.send(responseChannel, 'YouTube Music is not ready');
        return;
      }

      try {
        const data = await app.networkManager.fetch<
          unknown,
          { browseId: string }
        >('/browse', { browseId: 'FEmusic_liked_playlists' });
        window.ipcRenderer.send(
          responseChannel,
          undefined,
          parseUserPlaylists(data),
        );
      } catch (error) {
        window.ipcRenderer.send(
          responseChannel,
          error instanceof Error
            ? error.message
            : 'Failed to get user playlists',
        );
      }
    },
  );
  const navigateToWatch = (videoId: string, playlistId?: string) => {
    const list = playlistId ? `&list=${playlistId}` : '';
    window.location.href = `https://music.youtube.com/watch?v=${videoId}${list}`;
  };

  const playPlaylistById = async (playlistId: string, videoId?: string) => {
    const listId = playlistId.startsWith('VL')
      ? playlistId.slice(2)
      : playlistId;

    if (videoId) {
      navigateToWatch(videoId, listId);
      return;
    }

    const app = document.querySelector<MusicPlayerAppElement>('ytmusic-app');
    if (!app) return;

    try {
      const browseId = playlistId.startsWith('VL')
        ? playlistId
        : `VL${playlistId}`;
      const data = await app.networkManager.fetch<
        unknown,
        { browseId: string }
      >('/browse', { browseId });

      const endpoint = findPlayableEndpoint(data);
      if (endpoint?.videoId) {
        navigateToWatch(
          endpoint.videoId,
          endpoint.playlistId?.startsWith('VL')
            ? endpoint.playlistId.slice(2)
            : (endpoint.playlistId ?? listId),
        );
        return;
      }

      if (endpoint?.playlistId) {
        const pid = endpoint.playlistId.startsWith('VL')
          ? endpoint.playlistId.slice(2)
          : endpoint.playlistId;
        if (pid !== listId) {
          await playPlaylistById(pid);
          return;
        }
      }

      const info = parsePlaylistInfo(playlistId, data);
      const firstVideoId = info.tracks.find((track) => track.videoId)?.videoId;
      if (firstVideoId) {
        navigateToWatch(firstVideoId, listId);
      }
    } catch {
      // ignore browse failures
    }
  };

  window.ipcRenderer.on(
    'peard:play-playlist',
    async (_, playlistId: string, videoId?: string) => {
      await playPlaylistById(playlistId, videoId);
    },
  );
  window.ipcRenderer.on('peard:play-artist', async (_, channelId: string) => {
    const app = document.querySelector<MusicPlayerAppElement>('ytmusic-app');
    if (!app) return;

    try {
      const data = await app.networkManager.fetch<unknown, { browseId: string }>(
        '/browse',
        { browseId: channelId },
      );
      const endpoint = findPlayableEndpoint(data);
      if (!endpoint) return;

      if (endpoint.videoId) {
        navigateToWatch(endpoint.videoId, endpoint.playlistId);
        return;
      }

      if (endpoint.playlistId) {
        await playPlaylistById(endpoint.playlistId);
      }
    } catch {
      // ignore browse failures
    }
  });
  window.ipcRenderer.on('peard:play-album', async (_, albumId: string) => {
    const app = document.querySelector<MusicPlayerAppElement>('ytmusic-app');
    if (!app) return;

    try {
      const data = await app.networkManager.fetch<unknown, { browseId: string }>(
        '/browse',
        { browseId: albumId },
      );
      const endpoint = findPlayableEndpoint(data, true);

      if (endpoint?.playlistId?.includes('OLAK') || endpoint?.playlistId?.startsWith('PL')) {
        await playPlaylistById(endpoint.playlistId);
        return;
      }

      if (endpoint?.videoId) {
        navigateToWatch(endpoint.videoId, endpoint.playlistId);
        return;
      }

      if (endpoint?.playlistId) {
        await playPlaylistById(endpoint.playlistId);
        return;
      }

      // Album browse pages often expose tracks without a direct watch endpoint.
      const info = parsePlaylistInfo(albumId, data);
      const firstVideoId = info.tracks.find((track) => track.videoId)?.videoId;
      if (firstVideoId) {
        navigateToWatch(firstVideoId);
      }
    } catch {
      // ignore browse failures
    }
  });
  window.ipcRenderer.on(
    'peard:move-in-queue',
    (_, fromIndex: number, toIndex: number) => {
      const queue = document.querySelector<QueueElement>('#queue');
      queue?.dispatch({
        type: 'MOVE_ITEM',
        payload: {
          fromIndex,
          toIndex,
        },
      });
    },
  );
  window.ipcRenderer.on('peard:reorder-queue', (_, order: number[]) => {
    const queue = document.querySelector<QueueElement>('#queue');
    if (!queue || !Array.isArray(order) || order.length < 2) return;

    // Apply permutation as successive moves using current positions.
    const current = order.map((_, index) => index);
    for (let target = 0; target < order.length; target++) {
      const desired = order[target];
      const fromIndex = current.indexOf(desired);
      if (fromIndex === -1 || fromIndex === target) continue;
      queue.dispatch({
        type: 'MOVE_ITEM',
        payload: { fromIndex, toIndex: target },
      });
      const [moved] = current.splice(fromIndex, 1);
      current.splice(target, 0, moved);
    }
  });
  window.ipcRenderer.on('peard:remove-from-queue', (_, index: number) => {
    const queue = document.querySelector<QueueElement>('#queue');
    queue?.dispatch({
      type: 'REMOVE_ITEM',
      payload: index,
    });
  });
  window.ipcRenderer.on('peard:set-queue-index', (_, index: number) => {
    const queue = document.querySelector<QueueElement>('#queue');
    queue?.dispatch({
      type: 'SET_INDEX',
      payload: index,
    });
  });
  window.ipcRenderer.on('peard:clear-queue', () => {
    const queue = document.querySelector<QueueElement>('#queue');
    queue?.queue.store.store.dispatch({
      type: 'SET_PLAYER_PAGE_INFO',
      payload: { open: false },
    });
    queue?.dispatch({
      type: 'CLEAR',
    });
  });

  window.ipcRenderer.on(
    'peard:search',
    async (
      _,
      query: string,
      params?: string,
      continuation?: string,
      id?: string,
    ) => {
      const app = document.querySelector<MusicPlayerAppElement>('ytmusic-app');
      const searchBox =
        document.querySelector<SearchBoxElement>('ytmusic-search-box');

      if (!app || !searchBox) return;

      const result = await app.networkManager.fetch<
        unknown,
        {
          query: string;
          params?: string;
          continuation?: string;
          suggestStats?: unknown;
        }
      >('/search', {
        query,
        params,
        continuation,
        suggestStats: searchBox.getSearchboxStats(),
      });

      window.ipcRenderer.send('peard:search-results', result, id);
    },
  );

  window.ipcRenderer.on(
    'peard:innertube-request',
    async (_, requestId: string, endpoint: string, body: unknown) => {
      const responseChannel = `peard:innertube-response:${requestId}`;
      const app = document.querySelector<MusicPlayerAppElement>('ytmusic-app');
      if (!app) {
        window.ipcRenderer.send(responseChannel, {
          error: 'ytmusic-app is not available',
        });
        return;
      }

      try {
        const result = await app.networkManager.fetch<unknown, unknown>(
          endpoint,
          body,
        );
        window.ipcRenderer.send(responseChannel, { result });
      } catch (error) {
        let message: string;
        if (error instanceof Error) message = error.message;
        else if (typeof error === 'string') message = error;
        else {
          try {
            message = JSON.stringify(error);
          } catch {
            message = String(error);
          }
        }
        window.ipcRenderer.send(responseChannel, {
          error: message || 'Unknown error',
        });
      }
    },
  );

  window.ipcRenderer.on(
    'peard:play-endpoint',
    (_, requestId: string, endpoint: unknown) => {
      // Same event YouTube Music fires when a song / "Start radio" / playlist is clicked
      const app = document.querySelector('ytmusic-app');
      app?.dispatchEvent(
        new CustomEvent('yt-navigate', {
          bubbles: true,
          composed: true,
          detail: { endpoint },
        }),
      );
      window.ipcRenderer.send(
        `peard:play-endpoint-response:${requestId}`,
        !!app,
      );
    },
  );

  const video = document.querySelector('video')!;
  // Podcast audio loads as a cross-origin <video> src; without CORS mode the
  // MediaElementAudioSourceNode below outputs zeroes ("CORS access restrictions").
  // Paired with the Access-Control-Allow-Origin header added for media responses
  // in the main process, this lets that audio through. Songs stream via MSE from a
  // same-origin blob URL, so crossOrigin has no effect on them.
  video.crossOrigin = 'anonymous';
  // A track already loading when this runs (e.g. session restore) started in
  // no-CORS mode; re-fetch direct-URL media so its audio isn't left silenced.
  // Songs use an MSE blob src and are skipped.
  if (video.src && !video.src.startsWith('blob:')) video.load();
  // A playback-sized buffer absorbs renderer jank without clicks.
  const audioContext = new AudioContext({ latencyHint: 'playback' });
  const audioSource = audioContext.createMediaElementSource(video);
  // Early routing hooks must run before the default output and audio plugins
  // connect. The source/context identities remain the application's own.
  document.dispatchEvent(
    new CustomEvent('peard:audio-source-created', {
      detail: { audioContext, audioSource, mediaElement: video },
    }),
  );
  audioSource.connect(audioContext.destination);

  for (const [id, plugin] of Object.entries(getAllLoadedRendererPlugins())) {
    if (typeof plugin.renderer !== 'function') {
      await callOnPlayerApiReady(id, plugin.renderer, api!);
    }
  }

  if (firstDataLoaded) {
    document.dispatchEvent(
      new CustomEvent('videodatachange', { detail: { name: 'dataloaded' } }),
    );
  }

  const audioCanPlayEventDispatcher = () => {
    document.dispatchEvent(
      new CustomEvent('peard:audio-can-play', {
        detail: {
          audioContext,
          audioSource,
          video,
        },
      }),
    );
  };

  const loadstartListener = () => {
    // Emit "audioCanPlay" for each video
    video.addEventListener('canplaythrough', audioCanPlayEventDispatcher, {
      once: true,
    });
  };

  if (video.readyState === 4 /* HAVE_ENOUGH_DATA (loaded) */) {
    audioCanPlayEventDispatcher();
  }

  video.addEventListener('loadstart', loadstartListener, { passive: true });

  window.ipcRenderer.send('peard:player-api-loaded');

  // Navigate to "Starting page"
  const startingPage: string = window.mainConfig.get('options.startingPage');
  if (startingPage && startingPages[startingPage]) {
    document
      .querySelector<MusicPlayerAppElement>('ytmusic-app')
      ?.navigate(startingPages[startingPage]);
  }

  // Remove upgrade button
  if (window.mainConfig.get('options.removeUpgradeButton')) {
    const itemsSelector = 'ytmusic-guide-section-renderer #items';
    let selector = 'ytmusic-guide-entry-renderer:last-child';

    const upgradeBtnIcon = document.querySelector<SVGGElement>(
      'iron-iconset-svg[name="yt-sys-icons"] #\u0079\u006f\u0075\u0074\u0075\u0062\u0065_music_monochrome',
    );
    if (upgradeBtnIcon) {
      const path = upgradeBtnIcon.firstChild as SVGPathElement;
      const data = path.getAttribute('d')!.substring(0, 15);
      selector = `ytmusic-guide-entry-renderer:has(> tp-yt-paper-item > yt-icon path[d^="${data}"])`;
    }

    const styles = document.createElement('style');
    styles.textContent = `${itemsSelector} ${selector} { display: none; }`;

    document.head.appendChild(styles);
  }

  // Hide / Force show like buttons
  const likeButtonsOptions: string = window.mainConfig.get(
    'options.likeButtons',
  );
  if (likeButtonsOptions) {
    const style = document.createElement('style');
    style.textContent = `
      ytmusic-player-bar[is-mweb-player-bar-modernization-enabled] .middle-controls-buttons.ytmusic-player-bar, #like-button-renderer {
        display: ${
          likeButtonsOptions === 'hide' ? 'none' : 'inherit'
        } !important;
      }
      ytmusic-player-bar[is-mweb-player-bar-modernization-enabled] .middle-controls.ytmusic-player-bar {
        justify-content: ${
          likeButtonsOptions === 'hide' ? 'flex-start' : 'space-between'
        } !important;
      }`;

    document.head.appendChild(style);
  }

  // Swap like button order
  if (window.mainConfig.get('options.swapLikeButtonsOrder')) {
    const style = document.createElement('style');
    style.textContent = `
      #like-button-renderer {
        display: inline-flex;
        flex-direction: row-reverse;
      }`;

    document.head.appendChild(style);
  }
}

const definePearTransElements = () => {
  customElements.define(
    'pear-trans',
    class extends HTMLElement {
      connectedCallback() {
        const key = this.getAttribute('key');
        if (key) {
          const targetHtml = i18t(key);
          (this.innerHTML as string | TrustedHTML) = defaultTrustedTypePolicy
            ? defaultTrustedTypePolicy.createHTML(targetHtml)
            : targetHtml;
        }
      }
    },
  );
};

const preload = async () => {
  await loadI18n();
  await setLanguage(window.mainConfig.get('options.language') ?? 'en');
  window.i18n = {
    t: i18t.bind(i18next),
  };
  definePearTransElements();
  if (document.body?.dataset?.os) {
    document.body.dataset.os = navigator.userAgent;
  }
};

const main = async () => {
  const shareUrlRewriter = createShareUrlRewriter();
  const setShareUrlRewriterEnabled = (enabled: boolean) => {
    if (enabled) shareUrlRewriter.start();
    else shareUrlRewriter.stop();
  };

  setShareUrlRewriterEnabled(
    window.mainConfig.get('options.stripMusicFromSharedLinks'),
  );
  window.ipcRenderer.on(
    'peard:strip-music-from-shared-links',
    (_event, enabled: boolean) => setShareUrlRewriterEnabled(enabled),
  );

  await loadAllRendererPlugins();
  isPluginLoaded = true;

  window.ipcRenderer.on('plugin:unload', async (_event, id: string) => {
    await forceUnloadRendererPlugin(id);
  });
  window.ipcRenderer.on('plugin:enable', async (_event, id: string) => {
    await forceLoadRendererPlugin(id);
    if (api) {
      const plugin = getLoadedRendererPlugin(id);
      if (plugin) await callOnPlayerApiReady(id, plugin.renderer, api);
    }
  });

  window.ipcRenderer.on(
    'config-changed',
    (_event, id: string, newConfig: PluginConfig) => {
      const plugin = getAllLoadedRendererPlugins()[id];
      if (plugin && typeof plugin.renderer !== 'function') {
        plugin.renderer?.onConfigChange?.call(plugin.renderer, newConfig);
      }
    },
  );

  // Wait for complete load of the api
  await listenForApiLoad();

  // Blocks the "Are You Still There?" popup by setting the last active time to Date.now every 15min
  setInterval(() => (window._lact = Date.now()), 900_000);

  // Setup back to front logger
  if (window.electronIs.dev()) {
    window.ipcRenderer.on('log', (_event, log: string) => {
      console.log(JSON.parse(log));
    });
  }
};

const initObserver = async () => {
  // check document.documentElement is ready
  await new Promise<void>((resolve) => {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => resolve(), {
        once: true,
      });
    } else {
      resolve();
    }
  });

  const observer = new MutationObserver(() => {
    const playerApi = document.querySelector<Element & MusicPlayer>(
      '#movie_player',
    );
    if (playerApi) {
      observer.disconnect();

      // Inject song-info provider
      setupSongInfo(playerApi);
      const dataLoadedListener = (name: string) => {
        if (!firstDataLoaded && name === 'dataloaded') {
          firstDataLoaded = true;
          playerApi.removeEventListener('videodatachange', dataLoadedListener);
        }
      };
      playerApi.addEventListener('videodatachange', dataLoadedListener);

      if (isPluginLoaded && !isApiLoaded) {
        api = playerApi;
        isApiLoaded = true;

        onApiLoaded();
      }
    }
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
};

if (new URLSearchParams(window.location.search).has('settings')) {
  bootStandaloneSettings();
} else {
  initObserver().then(preload).then(main);
}
