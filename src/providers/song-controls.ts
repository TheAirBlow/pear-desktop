// This is used for to control the songs
import { randomUUID } from 'node:crypto';

import { type BrowserWindow, ipcMain } from 'electron';

import { LikeType } from '@/types/datahost-get-state';

// see protocol-handler.ts
type ArgsType<T> = T | string | string[] | undefined;

const parseNumberFromArgsType = (args: ArgsType<number>) => {
  const value = typeof args === 'object' && args !== null ? args[0] : args;
  if (typeof value === 'number') {
    return value;
  }
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
};

const parseBooleanFromArgsType = (args: ArgsType<boolean>) => {
  const value = typeof args === 'object' && args !== null ? args[0] : args;
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    return value === 'true';
  }
  return null;
};

const parseStringFromArgsType = (args: ArgsType<string>) => {
  if (typeof args === 'string') {
    return args;
  } else if (Array.isArray(args)) {
    return args[0];
  } else {
    return null;
  }
};

export const getSongControls = (win: BrowserWindow) => {
  return {
    // Playback
    previous: () => win.webContents.send('peard:previous-video'),
    next: () => win.webContents.send('peard:next-video'),
    play: () => win.webContents.send('peard:play'),
    pause: () => win.webContents.send('peard:pause'),
    playPause: () => win.webContents.send('peard:toggle-play'),
    like: () => win.webContents.send('peard:update-like', LikeType.Like),
    dislike: () => win.webContents.send('peard:update-like', LikeType.Dislike),
    seekTo: (seconds: ArgsType<number>) => {
      const secondsNumber = parseNumberFromArgsType(seconds);
      if (secondsNumber !== null) {
        win.webContents.send('peard:seek-to', secondsNumber);
      }
    },
    goBack: (seconds: ArgsType<number>) => {
      const secondsNumber = parseNumberFromArgsType(seconds);
      if (secondsNumber !== null) {
        win.webContents.send('peard:seek-by', -secondsNumber);
      }
    },
    goForward: (seconds: ArgsType<number>) => {
      const secondsNumber = parseNumberFromArgsType(seconds);
      if (secondsNumber !== null) {
        win.webContents.send('peard:seek-by', secondsNumber);
      }
    },
    requestShuffleInformation: () => {
      win.webContents.send('peard:get-shuffle');
    },
    shuffle: () => win.webContents.send('peard:shuffle'),
    switchRepeat: (n: ArgsType<number> = 1) => {
      const repeat = parseNumberFromArgsType(n);
      if (repeat !== null) {
        win.webContents.send('peard:switch-repeat', repeat);
      }
    },
    // General
    setVolume: (volume: ArgsType<number>) => {
      const volumeNumber = parseNumberFromArgsType(volume);
      if (volumeNumber !== null) {
        win.webContents.send('peard:update-volume', volumeNumber);
      }
    },
    setFullscreen: (isFullscreen: ArgsType<boolean>) => {
      const isFullscreenValue = parseBooleanFromArgsType(isFullscreen);
      if (isFullscreenValue !== null) {
        win.setFullScreen(isFullscreenValue);
        win.webContents.send(
          'peard:click-fullscreen-button',
          isFullscreenValue,
        );
      }
    },
    requestFullscreenInformation: () => {
      win.webContents.send('peard:get-fullscreen');
    },
    requestQueueInformation: (requestId?: string) => {
      win.webContents.send('peard:get-queue', requestId);
    },
    playVideo: (videoId: string) =>
      win.webContents.send('peard:play-video', videoId),
    muteUnmute: () => win.webContents.send('peard:toggle-mute'),
    openSearchBox: () => {
      win.webContents.sendInputEvent({
        type: 'keyDown',
        keyCode: '/',
      });
    },
    // Queue
    addSongToQueue: (videoId: string, queueInsertPosition: string, index?: ArgsType<number>,) => {
      const videoIdValue = parseStringFromArgsType(videoId);
      if (videoIdValue === null) return;

      const indexValue = parseNumberFromArgsType(index);

      win.webContents.send(
        'peard:add-to-queue',
        videoIdValue,
        queueInsertPosition,
        indexValue !== null && Number.isInteger(indexValue) && indexValue >= 0
          ? indexValue
          : undefined,
      );
    },
    addPlaylistToQueue: (
      playlistId: string,
      videoId: string | undefined,
      queueInsertPosition: string,
    ) => {
      const playlistIdValue = parseStringFromArgsType(playlistId);
      if (playlistIdValue === null) return;

      const videoIdValue = videoId
        ? parseStringFromArgsType(videoId)
        : undefined;
      if (videoIdValue === null) return;

      win.webContents.send(
        'peard:add-playlist-to-queue',
        playlistIdValue,
        videoIdValue,
        queueInsertPosition,
      );
    },
    addSongsToQueue: (videoIds: string[], queueInsertPosition: string) => {
      if (!Array.isArray(videoIds) || videoIds.length === 0) return;
      win.webContents.send(
        'peard:add-many-to-queue',
        videoIds,
        queueInsertPosition,
      );
    },
    addSongsToPlaylist: (playlistId: string, videoIds: string[]) =>
      new Promise<void>((resolve, reject) => {
        const responseChannel = `peard:add-songs-to-playlist-response:${randomUUID()}`;
        const timeout = setTimeout(() => {
          ipcMain.removeAllListeners(responseChannel);
          reject(new Error('Adding songs to playlist timed out'));
        }, 10_000);

        ipcMain.once(responseChannel, (_, error?: string) => {
          clearTimeout(timeout);
          if (error) {
            reject(new Error(error));
          } else {
            resolve();
          }
        });

        win.webContents.send(
          'peard:add-songs-to-playlist',
          responseChannel,
          playlistId,
          videoIds,
        );
      }),
    getPlaylistInfo: (playlistId: string) =>
      new Promise<unknown>((resolve, reject) => {
        const responseChannel = `peard:get-playlist-info-response:${randomUUID()}`;
        const timeout = setTimeout(() => {
          ipcMain.removeAllListeners(responseChannel);
          reject(new Error('Getting playlist info timed out'));
        }, 15_000);

        ipcMain.once(responseChannel, (_, error?: string, data?: unknown) => {
          clearTimeout(timeout);
          if (error) {
            reject(new Error(error));
          } else {
            resolve(data);
          }
        });

        win.webContents.send(
          'peard:get-playlist-info',
          responseChannel,
          playlistId,
        );
      }),
    getUserPlaylists: () =>
      new Promise<unknown>((resolve, reject) => {
        const responseChannel = `peard:get-user-playlists-response:${randomUUID()}`;
        const timeout = setTimeout(() => {
          ipcMain.removeAllListeners(responseChannel);
          reject(new Error('Getting user playlists timed out'));
        }, 15_000);

        ipcMain.once(responseChannel, (_, error?: string, data?: unknown) => {
          clearTimeout(timeout);
          if (error) {
            reject(new Error(error));
          } else {
            resolve(data);
          }
        });

        win.webContents.send('peard:get-user-playlists', responseChannel);
      }),
    moveSongInQueue: (
      fromIndex: ArgsType<number>,
      toIndex: ArgsType<number>,
    ) => {
      const fromIndexValue = parseNumberFromArgsType(fromIndex);
      const toIndexValue = parseNumberFromArgsType(toIndex);
      if (fromIndexValue === null || toIndexValue === null) return;

      win.webContents.send('peard:move-in-queue', fromIndexValue, toIndexValue);
    },
    reorderQueue: (order: number[]) => {
      if (!Array.isArray(order) || order.length < 2) return;
      win.webContents.send('peard:reorder-queue', order);
    },
    removeSongFromQueue: (index: ArgsType<number>) => {
      const indexValue = parseNumberFromArgsType(index);
      if (indexValue === null) return;

      win.webContents.send('peard:remove-from-queue', indexValue);
    },
    setQueueIndex: (index: ArgsType<number>) => {
      const indexValue = parseNumberFromArgsType(index);
      if (indexValue === null) return;

      win.webContents.send('peard:set-queue-index', indexValue);
    },
    clearQueue: () => win.webContents.send('peard:clear-queue'),

    search: (query: string, params?: string, continuation?: string) => {
      const id = randomUUID();
      return new Promise<unknown>((resolve, reject) => {
        const handler = (
          _: Electron.IpcMainEvent,
          result: string,
          resultId?: string,
        ) => {
          if (resultId !== id) return;
          clearTimeout(timeout);
          ipcMain.removeListener('peard:search-results', handler);
          resolve(result);
        };
        const timeout = setTimeout(() => {
          ipcMain.removeListener('peard:search-results', handler);
          reject(new Error('Search request timed out'));
        }, 30_000);

        ipcMain.on('peard:search-results', handler);
        win.webContents.send('peard:search', query, params, continuation, id);
      });
    },

    // Calls YouTube Music's internal API (e.g. '/browse', '/next') through the
    // page's own network manager, so the request is made as the signed-in user
    innertubeRequest: <T = unknown>(
      endpoint: string,
      body: Record<string, unknown>,
      timeoutMs = 15_000,
    ) =>
      new Promise<T>((resolve, reject) => {
        const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const channel = `peard:innertube-response:${requestId}`;

        const listener = (
          _: unknown,
          response: { result?: unknown; error?: string },
        ) => {
          clearTimeout(timeout);
          if (response?.error) reject(new Error(response.error));
          else resolve(response?.result as T);
        };
        const timeout = setTimeout(() => {
          ipcMain.removeListener(channel, listener);
          reject(new Error(`Request to ${endpoint} timed out`));
        }, timeoutMs);

        ipcMain.once(channel, listener);
        win.webContents.send(
          'peard:innertube-request',
          requestId,
          endpoint,
          body,
        );
      }),
    // Plays a navigation endpoint (watchEndpoint / watchPlaylistEndpoint)
    // the same way clicking it inside YouTube Music does.
    // Resolves to whether the page could dispatch it
    playEndpoint: (endpoint: Record<string, unknown>, timeoutMs = 5_000) =>
      new Promise<boolean>((resolve) => {
        const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const channel = `peard:play-endpoint-response:${requestId}`;

        const listener = (_: unknown, dispatched: boolean) => {
          clearTimeout(timeout);
          resolve(dispatched);
        };
        const timeout = setTimeout(() => {
          ipcMain.removeListener(channel, listener);
          resolve(false);
        }, timeoutMs);

        ipcMain.once(channel, listener);
        win.webContents.send('peard:play-endpoint', requestId, endpoint);
      }),
    playPlaylist: (
      playlistId: ArgsType<string>,
      videoId?: ArgsType<string>,
    ) => {
      const pid = parseStringFromArgsType(playlistId);
      if (!pid) return;

      const vid = videoId ? parseStringFromArgsType(videoId) : null;
      win.webContents.send('peard:play-playlist', pid, vid ?? undefined);
    },
    playArtist: (channelId: ArgsType<string>) => {
      const id = parseStringFromArgsType(channelId);
      if (!id) return;

      win.webContents.send('peard:play-artist', id);
    },
    playAlbum: (albumId: ArgsType<string>) => {
      const id = parseStringFromArgsType(albumId);
      if (!id) return;

      // Album audio playlists / playlist IDs play via the same watch URL flow.
      if (id.startsWith('OLAK5uy') || id.startsWith('PL')) {
        const playlistId = id.startsWith('VL') ? id.slice(2) : id;
        win.webContents.send('peard:play-playlist', playlistId);
        return;
      }

      win.webContents.send('peard:play-album', id);
    },
  };
};
