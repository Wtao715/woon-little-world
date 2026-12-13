import type { CSSProperties } from 'react';
import type { ArchFlow } from '../../data/architecture';
import { Icon } from '../basics';
import { STEP_MS, type FlowPlayer } from './useFlowPlayer';

type Props = { flow: ArchFlow; player: FlowPlayer };

/** Play / pause / step controls and a timeline for a flow. The diagram highlights the current step. */
export function DataFlowPlayer({ flow, player }: Props) {
  const { step, playing } = player;
  const n = flow.steps.length;
  const last = n - 1;
  const current = flow.steps[step];

  return (
    <section className="arch-flow" aria-label={flow.title}>
      <div className="arch-flow-head">
        <h5>{flow.title}</h5>
        <span className="arch-flow-count">
          Step {step + 1} of {n}
        </span>
      </div>

      <div className="arch-flow-controls">
        <button
          type="button"
          className="icon-btn arch-ctl"
          onClick={player.restart}
          disabled={step === 0 && !playing}
          aria-label="Restart from step 1"
          title="Restart"
        >
          <Icon name="restart" size={16} />
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={player.prev} disabled={step === 0}>
          <Icon name="arrowLeft" size={15} />
          Back
        </button>
        <button type="button" className="btn btn-primary btn-sm arch-play" onClick={playing ? player.pause : player.play}>
          <Icon name={playing ? 'pause' : 'play'} size={15} />
          {playing ? 'Pause' : step === last ? 'Replay' : 'Play'}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={player.next} disabled={step === last}>
          Next
          <Icon name="arrowRight" size={15} />
        </button>
      </div>

      <ol className="arch-flow-steps">
        {flow.steps.map((s, i) => {
          const isCurrent = i === step;
          return (
            <li key={s.id} className={`arch-flow-step${isCurrent ? ' is-current' : ''}${i < step ? ' is-done' : ''}`}>
              <button type="button" aria-current={isCurrent ? 'step' : undefined} onClick={() => player.goTo(i)}>
                <span className="arch-flow-dot" aria-hidden="true">
                  {i + 1}
                </span>
                <span>{s.title}</span>
              </button>
              {isCurrent && (
                <div className="arch-flow-text">
                  <p>{s.text}</p>
                  {playing && (
                    <span
                      key={`p${step}`}
                      className="arch-flow-progress"
                      style={{ ['--step-ms' as string]: `${STEP_MS}ms` } as CSSProperties}
                      aria-hidden="true"
                    />
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <p className="sr-only" aria-live="polite">
        {`Step ${step + 1} of ${n}: ${current.title}. ${current.text}`}
      </p>
    </section>
  );
}
