import type { CSSProperties, ReactNode } from 'react';
import { Chip, Icon } from '../basics';
import type { ArchIndex } from './model';

type Props = {
  index: ArchIndex;
  id: string;
  headingId: string;
  onSelect: (id: string) => void;
  onSkill?: (skillId: string) => void;
};

const KIND_LABEL = { layer: 'Layer', module: 'Module', link: 'Connection' } as const;
const RELATED_TITLE = { layer: 'Connected to', module: 'Related', link: 'Connects' } as const;

/** Details for the selected layer, module or connection. Sections without verified content are left out. */
export function ComponentDetails({ index, id, headingId, onSelect, onSkill }: Props) {
  const item = index.item(id);
  const kind = index.kind(id);
  if (!item || !kind) return null;
  const layer = index.layerOf(id);
  const related = index.related(id);
  const eyebrow =
    kind === 'module' && layer ? `${layer.name} module` : kind === 'link' ? `${KIND_LABEL.link} · ${linkEnds(index, id)}` : KIND_LABEL[kind];

  return (
    <article
      key={id}
      className="arch-details"
      style={{ ['--layer' as string]: layer?.color ?? 'var(--primary)' } as CSSProperties}
      aria-labelledby={headingId}
    >
      <p className="arch-details-kind">{eyebrow}</p>
      <h4 id={headingId} tabIndex={-1}>
        {item.name}
      </h4>
      {item.tech && item.tech.length > 0 && (
        <div className="chips" aria-label="Technologies">
          {item.tech.map((t) => (
            <Chip key={t} skillId={t} onSelect={onSkill} />
          ))}
        </div>
      )}
      {item.responsibility && (
        <Block title="Responsibility">
          <p>{item.responsibility}</p>
        </Block>
      )}
      {item.built && item.built.length > 0 && (
        <Block title="What I built">
          <ul className="highlights compact">
            {item.built.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </Block>
      )}
      {item.decisions && item.decisions.length > 0 && (
        <Block title="Technical decisions">
          <ul className="highlights compact">
            {item.decisions.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </Block>
      )}
      {related.length > 0 && (
        <Block title={RELATED_TITLE[kind]}>
          <div className="arch-related">
            {related.map((r) => (
              <button key={r.id} type="button" className="arch-related-btn" onClick={() => onSelect(r.id)}>
                {r.label}
                <Icon name="arrowRight" size={14} />
              </button>
            ))}
          </div>
        </Block>
      )}
    </article>
  );
}

function linkEnds(index: ArchIndex, id: string) {
  const l = index.arch.links.find((x) => x.id === id);
  return l ? `${index.item(l.from)?.name} ↔ ${index.item(l.to)?.name}` : '';
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="arch-block">
      <h5>{title}</h5>
      {children}
    </section>
  );
}
