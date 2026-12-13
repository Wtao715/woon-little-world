import type { CSSProperties } from 'react';
import type { ArchLayer } from '../../data/architecture';
import type { Emphasis } from './model';

type Props = {
  layer: ArchLayer;
  emphasis: Emphasis;
  selectedId: string | null; // null outside the Overview, where nothing is "selected"
  onSelect: (id: string) => void;
};

/**
 * One layer of the diagram. The layer header and each module are sibling buttons (never nested):
 * the header's hit area is stretched over the card in CSS, and the module list sits above it.
 */
export function ArchitectureNode({ layer, emphasis, selectedId, onSelect }: Props) {
  const { on, keep } = emphasis;
  const modules = layer.modules ?? [];
  const moduleOn = modules.some((m) => on.has(m.id));
  const anyOn = on.size > 0;
  const state = on.has(layer.id) ? ' is-on' : moduleOn ? ' is-context' : anyOn && !keep.has(layer.id) ? ' is-dim' : '';

  return (
    <div className={`arch-layer${state}`} style={{ ['--layer' as string]: layer.color } as CSSProperties}>
      <button
        type="button"
        className="arch-layer-btn"
        data-arch-item=""
        aria-pressed={selectedId === layer.id}
        onClick={() => onSelect(layer.id)}
      >
        <span className="arch-layer-name">
          <i aria-hidden="true" />
          {layer.name}
        </span>
        <span className="arch-layer-summary">{layer.summary}</span>
      </button>
      {modules.length > 0 && (
        <ul className="arch-modules" aria-label={`${layer.name} modules`}>
          {modules.map((m) => {
            const mState = on.has(m.id) ? ' is-on' : moduleOn ? ' is-dim' : '';
            return (
              <li key={m.id}>
                <button
                  type="button"
                  className={`arch-module${mState}`}
                  data-arch-item=""
                  aria-pressed={selectedId === m.id}
                  onClick={() => onSelect(m.id)}
                >
                  {m.name}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
