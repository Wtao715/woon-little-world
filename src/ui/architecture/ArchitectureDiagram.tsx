import { Fragment, type KeyboardEvent } from 'react';
import { ArchitectureConnection } from './ArchitectureConnection';
import { ArchitectureNode } from './ArchitectureNode';
import type { ArchIndex, Emphasis } from './model';

type Props = {
  index: ArchIndex;
  emphasis: Emphasis;
  selectedId: string | null;
  animKey: string;
  onSelect: (id: string) => void;
};

/** Layers stacked top to bottom with a connection between each pair. Arrow keys move between items. */
export function ArchitectureDiagram({ index, emphasis, selectedId, animKey, onSelect }: Props) {
  const { arch } = index;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[data-arch-item]'));
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    const n = items.length;
    const to =
      e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? Math.min(i + 1, n - 1) : Math.max(i - 1, 0);
    items[to].focus();
  };

  return (
    <div className="arch-diagram" role="group" aria-label={`${arch.title} architecture diagram`} onKeyDown={onKeyDown}>
      <p className="sr-only">{arch.description} Use the arrow keys to move between components.</p>
      {arch.layers.map((layer, i) => {
        const link = i > 0 ? index.linkBetween(arch.layers[i - 1].id, layer.id) : undefined;
        return (
          <Fragment key={layer.id}>
            {link && (
              <ArchitectureConnection
                link={link}
                state={emphasis.links.get(link.id)}
                quiet={emphasis.on.size > 0}
                on={emphasis.on.has(link.id)}
                pressed={selectedId === link.id}
                animKey={animKey}
                onSelect={onSelect}
              />
            )}
            <ArchitectureNode layer={layer} emphasis={emphasis} selectedId={selectedId} onSelect={onSelect} />
          </Fragment>
        );
      })}
    </div>
  );
}
