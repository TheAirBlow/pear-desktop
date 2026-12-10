import { t } from '@/i18n';
import { createPlugin } from '@/utils';
import { waitForElement } from '@/utils/wait-for-element';

const selectVideoMode = () => {
  const toggle = document.querySelector('ytmusic-av-toggle');
  if (!toggle?.hasAttribute('selected-item-has-video')) return;

  const button = document.querySelector<HTMLElement>('button.video-button');
  if (button && button.getAttribute('aria-pressed') !== 'true') button.click();
};

let observer: MutationObserver | undefined;

export default createPlugin({
  name: () => t('plugins.cinemode.name'),
  description: () => t('plugins.cinemode.description'),
  restartNeeded: false,
  config: {
    enabled: false,
  },

  renderer: {
    async start() {
      const playerBar = await waitForElement<HTMLElement>(
        'ytmusic-player-bar',
      );

      observer?.disconnect();
      observer = new MutationObserver(selectVideoMode);
      observer.observe(playerBar, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['title', 'src'],
      });
      selectVideoMode();
    },
    stop() {
      observer?.disconnect();
      observer = undefined;
    },
  },
});
