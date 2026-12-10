import { createResource, For, Match, Show, Switch as SwitchFlow } from 'solid-js';

import { Switch } from './Controls';

import { bridge, store } from '../state';

import type { MenuNode } from '@/types/settings';

type Click = (path: number[]) => void;

const Chip = (props: { node: MenuNode; onClick: () => void }) => (
  <button
    aria-pressed={props.node.checked}
    class="sui-chip"
    classList={{ 'sui-chip--selected': props.node.checked }}
    disabled={!props.node.enabled}
    onClick={() => props.onClick()}
    title={props.node.description}
    type="button"
  >
    {props.node.label}
  </button>
);

const Description = (props: { node: MenuNode }) => (
  <Show
    when={
      props.node.description && props.node.description !== props.node.label
    }
  >
    <div class="sui-field__desc">{props.node.description}</div>
  </Show>
);

const MenuItems = (props: {
  nodes: MenuNode[];
  path: number[];
  onClick: Click;
}) => (
  <For each={props.nodes}>
    {(node, index) => {
      const path = () => [...props.path, index()];
      const isChoice = () =>
        node.children?.every(
          (child) => child.type === 'radio' || child.type === 'separator',
        );

      return (
        <SwitchFlow>
          <Match when={node.type === 'submenu' && isChoice()}>
            <div class="sui-field">
              <span class="sui-field__label">{node.label}</span>
              <Description node={node} />
              <div class="sui-field__control sui-chips">
                <For each={node.children}>
                  {(child, childIndex) => (
                    <Show when={child.type === 'radio'}>
                      <Chip
                        node={child}
                        onClick={() => props.onClick([...path(), childIndex()])}
                      />
                    </Show>
                  )}
                </For>
              </div>
            </div>
          </Match>

          <Match when={node.type === 'submenu'}>
            <div class="sui-card__group-title">{node.label}</div>
            <div class="sui-menu-group">
              <MenuItems
                nodes={node.children ?? []}
                onClick={props.onClick}
                path={path()}
              />
            </div>
          </Match>

          <Match when={node.type === 'checkbox'}>
            <div class="sui-field">
              <div class="sui-field__row">
                <div class="sui-field__text">
                  <span class="sui-field__label">{node.label}</span>
                  <Description node={node} />
                </div>
                <Switch
                  checked={node.checked}
                  label={node.label}
                  onChange={() => node.enabled && props.onClick(path())}
                />
              </div>
            </div>
          </Match>

          <Match when={node.type === 'radio'}>
            <div class="sui-field">
              <Chip node={node} onClick={() => props.onClick(path())} />
            </div>
          </Match>

          <Match when={node.type === 'normal'}>
            <div class="sui-field">
              <button
                class="sui-fieldbtn"
                disabled={!node.enabled}
                onClick={() => props.onClick(path())}
                type="button"
              >
                {node.label}
              </button>
              <Description node={node} />
            </div>
          </Match>
        </SwitchFlow>
      );
    }}
  </For>
);

/** The plugin's application menu, for plugins without a settings schema */
export const PluginMenu = (props: { id: string; onChange: () => void }) => {
  const [nodes, { refetch }] = createResource(
    () => ({ id: props.id, config: store() }),
    ({ id }) => bridge.menu(id),
  );

  const click = async (path: number[]) => {
    await bridge.menuClick(props.id, path);
    props.onChange();
    await refetch();
  };

  return (
    <MenuItems
      nodes={nodes.latest ?? []}
      onClick={(path) => {
        click(path).catch(console.error);
      }}
      path={[]}
    />
  );
};
