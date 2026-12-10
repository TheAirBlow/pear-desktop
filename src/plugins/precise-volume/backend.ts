import { globalShortcut } from 'electron';

import { createBackend } from '@/utils';

import type { PreciseVolumePluginConfig } from './index';
import type { BackendContext } from '@/types/contexts';

const isValidAccelerator = (accelerator: unknown): accelerator is string => {
  if (typeof accelerator !== 'string') return false;

  const normalized = accelerator.trim();
  return (
    normalized.length > 0 &&
    normalized !== 'undefined' &&
    normalized !== 'null'
  );
};

export const backend = createBackend<
  {
    registeredShortcuts: Set<string>;
    configuredShortcuts: PreciseVolumePluginConfig['globalShortcuts'] | null;
    mediaVolumeKeys: boolean;
    ipc: BackendContext<PreciseVolumePluginConfig>['ipc'] | null;
    registerShortcuts(config: PreciseVolumePluginConfig): void;
    unregisterShortcuts(): void;
  },
  PreciseVolumePluginConfig
>({
  registeredShortcuts: new Set<string>(),
  configuredShortcuts: null,
  mediaVolumeKeys: false,
  ipc: null,
  registerShortcuts(config: PreciseVolumePluginConfig) {
    const configuredShortcuts = {
      volumeUp: config.globalShortcuts?.volumeUp ?? '',
      volumeDown: config.globalShortcuts?.volumeDown ?? '',
    };
    this.configuredShortcuts = configuredShortcuts;

    if (!this.ipc) return;

    const shortcuts: [string, boolean][] = [
      [configuredShortcuts.volumeUp, true],
      [configuredShortcuts.volumeDown, false],
    ];
    // A media key already bound as a custom shortcut keeps that binding
    this.mediaVolumeKeys = Boolean(config.mediaVolumeKeys);
    if (this.mediaVolumeKeys) {
      for (const [key, toIncrease] of [
        ['VolumeUp', true],
        ['VolumeDown', false],
      ] as const) {
        if (!shortcuts.some(([accelerator]) => accelerator === key)) {
          shortcuts.push([key, toIncrease]);
        }
      }
    }

    for (const [accelerator, toIncrease] of shortcuts) {
      if (
        !isValidAccelerator(accelerator) ||
        this.registeredShortcuts.has(accelerator)
      ) {
        continue;
      }

      try {
        if (
          globalShortcut.register(accelerator, () =>
            this.ipc?.send('changeVolume', toIncrease),
          )
        ) {
          this.registeredShortcuts.add(accelerator);
        } else {
          console.warn(
            `[precise-volume] Could not register global shortcut "${accelerator}" (already in use?)`,
          );
        }
      } catch (error) {
        console.warn(
          `[precise-volume] Invalid global shortcut "${accelerator}"`,
          error,
        );
      }
    }
  },
  unregisterShortcuts() {
    for (const accelerator of this.registeredShortcuts) {
      globalShortcut.unregister(accelerator);
    }
    this.registeredShortcuts.clear();
  },
  async start({ getConfig, ipc }) {
    this.ipc = ipc;
    this.registerShortcuts(await getConfig());
  },
  onConfigChange(newConfig) {
    const configuredShortcuts = newConfig.globalShortcuts;
    if (
      this.configuredShortcuts?.volumeUp ===
        (configuredShortcuts?.volumeUp ?? '') &&
      this.configuredShortcuts?.volumeDown ===
        (configuredShortcuts?.volumeDown ?? '') &&
      this.mediaVolumeKeys === Boolean(newConfig.mediaVolumeKeys)
    ) {
      return;
    }

    this.unregisterShortcuts();
    this.registerShortcuts(newConfig);
  },
  stop() {
    this.unregisterShortcuts();
    this.configuredShortcuts = null;
    this.ipc = null;
  },
});
