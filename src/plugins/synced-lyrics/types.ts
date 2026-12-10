import type { LyricsLanguage } from '../lyrics-provider/lyrics-language';

export type SyncedLyricsPluginConfig = {
  enabled: boolean;
  preciseTiming: boolean;
  showTimeCodes: boolean;
  defaultTextString: string | string[];
  lineEffect: LineEffect;
  romanization: boolean;
  bigRomanization: boolean;
  /** Wider lyrics panel and much bigger lyrics */
  bigLyrics?: boolean;
  autoSkipLanguages?: Partial<Record<LyricsLanguage, boolean>>;
  autoDislikeSkippedLanguages?: boolean;
  convertChineseCharacter?:
    | 'simplifiedToTraditional'
    | 'traditionalToSimplified'
    | 'disabled';
};

export type LineEffect = 'fancy' | 'scale' | 'offset' | 'focus';
