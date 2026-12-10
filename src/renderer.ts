import i18next from 'i18next';
import { setTheme } from 'mdui/functions/setTheme.js';
import 'mdui/mdui.css';
import 'mdui';

import { loadI18n, setLanguage, t as i18t } from '@/i18n';
import { LoggerPrefix } from '@/utils';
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
import { setupSongInfo } from './providers/song-info-front';

import type { MusicPlayer } from '@/types/music-player';
import type { MusicPlayerAppElement } from '@/types/music-player-app-element';
import type { QueueResponse } from '@/types/music-player-desktop-internal';
import type { PluginConfig, PluginDef } from '@/types/plugins';
import type { QueueElement } from '@/types/queue';
import type { SearchBoxElement } from '@/types/search-box-element';
import type { RepeatMode } from '@/types/datahost-get-state';

setTheme('dark');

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

  window.ipcRenderer.on('peard:get-queue', () => {
    const queue = document.querySelector<QueueElement>('#queue');
    window.ipcRenderer.send('peard:get-queue-response', {
      items: queue?.queue.getItems(),
      autoPlaying: queue?.queue.autoPlaying,
      continuation: queue?.queue.continuation,
    } satisfies QueueResponse);
  });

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

initObserver().then(preload).then(main);
