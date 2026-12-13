import { memo, useId } from 'react';
import type { StackGroup } from '../../data/architecture';
import { Chip } from '../basics';

type Props = { groups: StackGroup[]; onSkill?: (skillId: string) => void };

/** The project's stack grouped by layer, plus the tools used while building it. */
export const TechAndTools = memo(function TechAndTools({ groups, onSkill }: Props) {
  const titleId = useId();
  return (
    <section className="arch-tools" aria-labelledby={titleId}>
      <h5 id={titleId}>Technology &amp; tools</h5>
      <dl className="arch-stack">
        {groups.map((g) => (
          <div key={g.label} className="arch-stack-row">
            <dt>{g.label}</dt>
            <dd>
              {g.items.map((it) => (
                <span key={it.skill} className="arch-stack-item">
                  <Chip skillId={it.skill} onSelect={onSkill} />
                  {it.note && <small>{it.note}</small>}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
});
