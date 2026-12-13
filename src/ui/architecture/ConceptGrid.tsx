import type { ArchConcept } from '../../data/architecture';
import { Chip } from '../basics';

/** High-level explanation cards for the Auth & RBAC and Database views. */
export function ConceptGrid({ concepts, onSkill }: { concepts: ArchConcept[]; onSkill?: (skillId: string) => void }) {
  return (
    <ul className="arch-concepts">
      {concepts.map((c) => (
        <li key={c.title} className="arch-concept">
          <p className="arch-concept-label">{c.label}</p>
          <p className="arch-concept-title">{c.title}</p>
          <p className="arch-concept-text">{c.text}</p>
          {c.tech && c.tech.length > 0 && (
            <div className="chips">
              {c.tech.map((t) => (
                <Chip key={t} skillId={t} onSelect={onSkill} />
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
