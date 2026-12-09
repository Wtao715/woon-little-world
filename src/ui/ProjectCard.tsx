import { useId, useState } from 'react';
import type { Project } from '../data/projects';
import { Chip, FlowDiagram, Icon } from './basics';

type Props = {
  project: Project;
  defaultOpen?: boolean;
  onSkill?: (skillId: string) => void;
};

/** Interactive project card: summary + tech chips, expandable to highlights, a flow diagram and links. */
export function ProjectCard({ project, defaultOpen = false, onSkill }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();

  return (
    <article className={`project-card${open ? ' is-open' : ''}`}>
      <header>
        <p className="eyebrow">{project.subtitle}</p>
        <h4>{project.title}</h4>
        <p className="muted small">{project.context}</p>
        {project.role && <p className="role-line">{project.role}</p>}
      </header>
      <p>{project.summary}</p>
      <div className="chips" aria-label="Technologies">
        {project.tech.map((t) => (
          <Chip key={t} skillId={t} onSelect={onSkill} />
        ))}
      </div>
      <button
        type="button"
        className="expand-btn"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? 'Hide details' : 'Show details'}
        <span className="chev" aria-hidden="true">
          <Icon name="chevronDown" size={16} />
        </span>
      </button>
      <div id={bodyId} className="project-body" hidden={!open}>
        <ul className="highlights">
          {project.highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
        {project.flow && <FlowDiagram title={project.flow.title} nodes={project.flow.nodes} />}
        {project.links.length > 0 && (
          <div className="links">
            {project.links.map((l) => (
              <a key={l.url} className="btn btn-ghost" href={l.url} target="_blank" rel="noreferrer noopener">
                <Icon name="github" size={16} />
                {l.label}
                <Icon name="external" size={14} />
              </a>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
