import type { CSSProperties } from 'react';
import type { ArchView } from '../../data/architecture';
import { Icon } from '../basics';
import type { ArchIndex } from './model';
import { STEP_MS, type FlowPlayer } from './useFlowPlayer';

type Props = {
  view: ArchView;
  index: ArchIndex;
  selectedId: string;
  player: FlowPlayer;
  onShowDetails: () => void;
};

const KIND = { layer: 'Layer', module: 'Module', link: 'Connection' } as const;

/**
 * A slim bar pinned to the top of the diagram in the stacked layout (drawer and phones), so the
 * current step, or the current selection, stays in view while the diagram scrolls. The two-column
 * full view hides it (CSS), because details and controls already sit beside the diagram there.
 */
export function StageBar({ view, index, selectedId, player, onShowDetails }: Props) {
  if (view.flow) {
    const { step, playing } = player;
    const n = view.flow.steps.length;
    const last = n - 1;
    const s = view.flow.steps[step];
    return (
      <div className="arch-stagebar is-flow" role="group" aria-label={`${view.flow.title}: controls`}>
        <div className="arch-stagebar-row">
          <span className="arch-stagebar-step" aria-hidden="true">
            {step + 1}/{n}
          </span>
          <strong className="arch-stagebar-title">{s.title}</strong>
          <span className="arch-stagebar-ctl">
            <button
              type="button"
              className="arch-mini"
              onClick={player.restart}
              disabled={step === 0 && !playing}
              aria-label="Restart from step 1"
              title="Restart"
            >
              <Icon name="restart" size={15} />
            </button>
            <button type="button" className="arch-mini" onClick={player.prev} disabled={step === 0} aria-label="Back" title="Back">
              <Icon name="arrowLeft" size={16} />
            </button>
            <button
              type="button"
              className="arch-mini is-primary"
              onClick={playing ? player.pause : player.play}
              aria-label={playing ? 'Pause' : step === last ? 'Replay' : 'Play'}
              title={playing ? 'Pause' : step === last ? 'Replay' : 'Play'}
            >
              <Icon name={playing ? 'pause' : 'play'} size={15} />
            </button>
            <button type="button" className="arch-mini" onClick={player.next} disabled={step === last} aria-label="Next" title="Next">
              <Icon name="arrowRight" size={16} />
            </button>
          </span>
        </div>
        <p className="arch-stagebar-text">{s.text}</p>
        {playing && (
          <span
            key={`p${step}`}
            className="arch-flow-progress"
            style={{ ['--step-ms' as string]: `${STEP_MS}ms` } as CSSProperties}
            aria-hidden="true"
          />
        )}
      </div>
    );
  }

  if (view.id !== 'overview') return null;
  const item = index.item(selectedId);
  const kind = index.kind(selectedId);
  if (!item || !kind) return null;
  return (
    <div className="arch-stagebar" role="group" aria-label="Selected component">
      <span className="arch-stagebar-sel">
        <span className="arch-stagebar-kind">{KIND[kind]}</span>
        <strong>{item.name}</strong>
      </span>
      <button type="button" className="btn btn-ghost btn-xs" onClick={onShowDetails}>
        Details
        <Icon name="chevronDown" size={14} />
      </button>
    </div>
  );
}
