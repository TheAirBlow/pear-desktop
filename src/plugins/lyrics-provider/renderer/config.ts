import { createSignal } from 'solid-js';

import type { LyricsProviderPluginConfig } from '../types';

export const [config, setConfig] =
  createSignal<LyricsProviderPluginConfig | null>(null);
