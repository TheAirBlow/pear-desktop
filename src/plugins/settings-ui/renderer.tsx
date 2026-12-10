import { createSignal, Show } from 'solid-js';
import { render } from 'solid-js/web';

import { createRenderer } from '@/utils';

import { SettingsModal } from './components/SettingsModal';
import { listenStorePush, refreshStore, setIpc } from './state';

const [open, setOpen] = createSignal(false);

let modalDispose: (() => void) | undefined;

const mountModal = () => {
  if (modalDispose) return;
  const host = document.createElement('div');
  host.id = 'ytmd-sui-root';
  document.body.appendChild(host);
  modalDispose = render(
    () => (
      <Show when={open()}>
        <SettingsModal onClose={() => setOpen(false)} />
      </Show>
    ),
    host,
  );
};

export const renderer = createRenderer({
  async start(ctx) {
    setIpc(ctx.ipc);
    await refreshStore();
    listenStorePush();

    mountModal();
    ctx.ipc.on('ytmd-sui:open', () => setOpen(true));
  },

  stop() {
    modalDispose?.();
    modalDispose = undefined;
    setOpen(false);
  },
});

const hot = (
  import.meta as ImportMeta & {
    hot?: { dispose: (cb: () => void) => void };
  }
).hot;
if (hot) {
  hot.dispose(() => {
    modalDispose?.();
    modalDispose = undefined;
  });
}
