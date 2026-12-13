import { useEffect, useState } from 'react';
import type { LocationId } from '../../data/locations';
import { rmsArchitecture } from '../../data/architecture';
import { achievements, contact, education, profile } from '../../data/profile';
import { excelAutomation, projects } from '../../data/projects';
import { skillBeds, skillById } from '../../data/skills';
import { locationById } from '../../data/locations';
import { useClipboard } from '../../hooks/misc';
import { Chip, FlowDiagram, Icon, Pending, Section } from '../../ui/basics';
import { ArchitectureExplorer } from '../../ui/architecture/ArchitectureExplorer';
import { OrderJourney } from '../../ui/OrderJourney';
import { ProjectCard } from '../../ui/ProjectCard';
import { ResumeActions } from '../../ui/ResumeActions';
import { UrlExplorer } from '../../ui/UrlExplorer';

export type ViewProps = {
  go: (id: LocationId, params?: Record<string, string>) => void;
  params: URLSearchParams;
};

const toSkill = (go: ViewProps['go']) => (skillId: string) => go('skill-garden', { skill: skillId });

/* ───────────── My Home ───────────── */
export function HomeView({ go }: ViewProps) {
  return (
    <>
      <div className="intro">
        <div className="avatar" aria-hidden="true">
          <span>WT</span>
        </div>
        <div>
          <p className="intro-name">{profile.name}</p>
          <p className="muted">{profile.role}</p>
        </div>
      </div>
      <p className="lead">{profile.summary}</p>

      <Section title="Education">
        <ol className="timeline">
          {education.map((e) => (
            <li key={e.title}>
              <span className="tl-dot" aria-hidden="true">
                <Icon name="cap" size={15} />
              </span>
              <div>
                <p className="strong">{e.title}</p>
                <p className="muted small">
                  {e.school} · {e.period}
                </p>
                <p className="small">
                  CGPA <strong>{e.cgpa}</strong>
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Achievements">
        <div className="award-grid">
          {achievements.map((a) => (
            <div key={a.title} className="award">
              <span className="award-icon" aria-hidden="true">
                <Icon name={a.icon} size={20} />
              </span>
              <div>
                <p className="strong">{a.title}</p>
                <p className="muted small">{a.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Background" aside={profile.background.pending ? <Pending /> : undefined}>
        <p className={profile.background.pending ? 'placeholder-text' : undefined}>{profile.background.text}</p>
      </Section>

      <Section title="Where to next?">
        <div className="next-grid">
          {(['dev-studio', 'security-lab', 'booknest', 'mailbox'] as LocationId[]).map((id) => (
            <button key={id} type="button" className="next-card" onClick={() => go(id)}>
              <span className="dot" style={{ background: locationById[id].accent }} />
              <span>
                <strong>{locationById[id].name}</strong>
                <small>{locationById[id].tagline}</small>
              </span>
              <Icon name="arrowRight" size={16} />
            </button>
          ))}
        </div>
      </Section>
    </>
  );
}

/* ───────────── Dev Studio ───────────── */
export function DevStudioView({ go }: ViewProps) {
  const rms = projects.rms;
  return (
    <>
      <p className="lead">
        Where I build full-stack web applications, from React components to REST APIs and PostgreSQL schemas.
      </p>
      <Section title="Experience">
        <div className="exp-card">
          <span className="award-icon" aria-hidden="true">
            <Icon name="briefcase" size={20} />
          </span>
          <div>
            <p className="strong">Full Stack System Developer Intern</p>
            <p className="muted small">Eternity Recruitment Sdn Bhd · Jul 2025 – Oct 2025</p>
            <ul className="highlights compact">
              <li>Built frontend components and integrated RESTful APIs.</li>
              <li>Implemented JWT authentication and role-based access control (RBAC).</li>
              <li>Fixed bugs and collaborated with teammates throughout the software development process.</li>
            </ul>
          </div>
        </div>
      </Section>
      <Section title="Featured project">
        <ProjectCard project={rms} defaultOpen onSkill={toSkill(go)} />
      </Section>
      <Section title="Architecture explorer" aside={<span className="badge">Interactive</span>}>
        <ArchitectureExplorer arch={rmsArchitecture} onSkill={toSkill(go)} />
      </Section>
      <Section title="Also built">
        <button type="button" className="next-card" onClick={() => go('booknest')}>
          <span className="dot" style={{ background: locationById.booknest.accent }} />
          <span>
            <strong>BookNest</strong>
            <small>PHP & MySQL e-commerce bookstore (team project)</small>
          </span>
          <Icon name="arrowRight" size={16} />
        </button>
      </Section>
    </>
  );
}

/* ───────────── Security Lab ───────────── */
export function SecurityLabView({ go }: ViewProps) {
  return (
    <>
      <p className="lead">
        My cybersecurity corner, where machine learning meets phishing detection.
      </p>
      <Section title="Final Year Project">
        <ProjectCard project={projects.veriqurl} defaultOpen onSkill={toSkill(go)} />
      </Section>
      <Section title="Explore a URL" aside={<span className="badge">Interactive</span>}>
        <UrlExplorer />
      </Section>
      <Section title="Certification">
        <div className="exp-card">
          <span className="award-icon" aria-hidden="true">
            <Icon name="shield" size={20} />
          </span>
          <div>
            <p className="strong">ISC2 Certified in Cybersecurity (CC)</p>
            <p className="muted small">2025</p>
          </div>
        </div>
      </Section>
    </>
  );
}

/* ───────────── BookNest ───────────── */
const SECURITY_PRACTICES = [
  ['Password hashing', 'Passwords stored with password_hash() and checked with password_verify().'],
  ['SQL injection prevention', 'Prepared statements for registration, login, cart, checkout, order and book queries.'],
  ['XSS protection', 'User input escaped with htmlspecialchars() before it is printed.'],
  ['Input validation', 'JavaScript validation for instant feedback, plus server-side validation.'],
  ['Session management', 'PHP sessions keep users signed in and hold the shopping cart.'],
  ['Role-based access control', 'requireCustomer() and requireAdmin() guard every customer and admin page.'],
] as const;

export function BookNestView({ go }: ViewProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  return (
    <>
      <p className="lead">
        A cozy bookshop in a tree, and the online bookstore I helped build with three teammates.
      </p>
      <Section title="The project">
        <ProjectCard project={projects.booknest} onSkill={toSkill(go)} />
      </Section>
      <Section title="Walk through an order" aside={<span className="badge">Interactive</span>}>
        <p className="muted small">
          Pages I built are marked <span className="mine-dot inline" aria-hidden="true" /> <strong>My page</strong>. The
          features described are those of the final team system.
        </p>
        <OrderJourney />
      </Section>
      <Section title="Security built in">
        <ul className="checklist">
          {SECURITY_PRACTICES.map(([title, text], i) => (
            <li key={title}>
              <button
                type="button"
                aria-expanded={openIdx === i}
                onClick={() => setOpenIdx(openIdx === i ? null : i)}
              >
                <span className="check" aria-hidden="true">
                  <Icon name="check" size={14} />
                </span>
                {title}
                <span className="chev" aria-hidden="true">
                  <Icon name="chevronDown" size={15} />
                </span>
              </button>
              {openIdx === i && <p>{text}</p>}
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

/* ───────────── Automation Office ───────────── */
export function AutomationOfficeView() {
  const p = excelAutomation;
  return (
    <>
      <p className="lead">Where spreadsheets learn to run themselves.</p>
      <Section title="Featured project">
        <article className="project-card case-study">
          <header>
            <p className="eyebrow">{p.subtitle}</p>
            <h4>{p.title}</h4>
          </header>
          <div className="impact">
            <span className="sr-only">
              Processing time reduced from {p.result.before} to about {p.result.after}.
            </span>
            <span className="impact-before" aria-hidden="true">
              {p.result.before}
            </span>
            <span className="impact-arrow" aria-hidden="true">
              <Icon name="arrowRight" size={18} />
            </span>
            <span className="impact-after" aria-hidden="true">
              {p.result.after}
            </span>
            <small aria-hidden="true">Processing time per run</small>
          </div>

          <h5>Business problem</h5>
          <p>{p.problem}</p>
          <ul className="highlights compact">
            {p.outputs.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
          <p>{p.scale}</p>

          <h5>My approach</h5>
          <p>{p.approach}</p>
          <FlowDiagram title="Workflow" nodes={p.steps} />

          <h5>Results</h5>
          <p>
            Reduced the processing time from <strong>{p.result.before}</strong> to approximately{' '}
            <strong>{p.result.after}</strong>. {p.result.text}
          </p>
        </article>
      </Section>
    </>
  );
}

/* ───────────── Skill Garden ───────────── */
export function SkillGardenView({ go, params }: ViewProps) {
  const fromUrl = params.get('skill');
  const [selected, setSelected] = useState<string | null>(fromUrl && skillById[fromUrl] ? fromUrl : null);
  useEffect(() => {
    if (fromUrl && skillById[fromUrl]) setSelected(fromUrl);
  }, [fromUrl]);

  const skill = selected ? skillById[selected] : null;
  const usedIn = skill?.usedIn.map((id) => projects[id]).filter(Boolean) ?? [];

  return (
    <>
      <p className="lead">Every bed holds one family of skills. Pick a plant to see where it has grown.</p>
      <div className="skill-detail" aria-live="polite">
        {skill ? (
          <>
            <p className="eyebrow" style={{ color: skill.bed.color }}>
              {skill.bed.name}
            </p>
            <p className="strong">{skill.name}</p>
            {usedIn.length > 0 ? (
              <div className="used-in">
                <span className="muted small">Used in</span>
                {usedIn.map((p) => (
                  <button key={p.id} type="button" className="btn btn-ghost btn-sm" onClick={() => go(p.location)}>
                    {p.title}
                    <Icon name="arrowRight" size={14} />
                  </button>
                ))}
              </div>
            ) : (
              <p className="muted small">Part of my technical toolkit.</p>
            )}
          </>
        ) : (
          <p className="muted small">Select a skill below.</p>
        )}
      </div>
      {skillBeds.map((bed) => (
        <section key={bed.id} className="bed" style={{ ['--bed' as string]: bed.color }}>
          <h3>{bed.name}</h3>
          <div className="chips">
            {bed.skills.map((s) => (
              <Chip key={s.id} skillId={s.id} active={selected === s.id} onSelect={(id) => setSelected(id === selected ? null : id)} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

/* ───────────── Mailbox ───────────── */
export function MailboxView() {
  const { copied, copy } = useClipboard();
  const rows = [
    { key: 'email', icon: 'mail' as const, label: 'Email', value: contact.email, href: `mailto:${contact.email}`, copyable: true },
    { key: 'phone', icon: 'phone' as const, label: 'Phone', value: contact.phone, href: `tel:${contact.phoneIntl}`, copyable: true },
    { key: 'github', icon: 'github' as const, label: 'GitHub', value: contact.github.label, href: contact.github.url, copyable: false },
    { key: 'linkedin', icon: 'linkedin' as const, label: 'LinkedIn', value: contact.linkedin.label, href: contact.linkedin.url, copyable: false },
  ];
  return (
    <>
      <p className="lead">Thanks for visiting! Drop me a line and I'll get back to you.</p>
      <ul className="contact-list">
        {rows.map((r) => {
          const external = r.href.startsWith('http');
          return (
            <li key={r.key}>
              <a
                className="contact-link"
                href={r.href}
                {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
              >
                <span className="contact-icon" aria-hidden="true">
                  <Icon name={r.icon} size={19} />
                </span>
                <span>
                  <small>{r.label}</small>
                  <strong>{r.value}</strong>
                </span>
                {external && <Icon name="external" size={15} />}
              </a>
              {r.copyable && (
                <button
                  type="button"
                  className="copy-btn"
                  onClick={() => copy(r.key, r.value)}
                  aria-label={`Copy ${r.label.toLowerCase()}`}
                >
                  <Icon name={copied === r.key ? 'check' : 'copy'} size={16} />
                  <span>{copied === r.key ? 'Copied' : 'Copy'}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Copied to clipboard' : ''}
      </span>
      <Section title="Resume">
        <p className="muted small">Download a copy, or ask me for the latest version by email.</p>
        <ResumeActions />
      </Section>
    </>
  );
}

export const VIEWS: Record<LocationId, (p: ViewProps) => React.JSX.Element> = {
  home: HomeView,
  'dev-studio': DevStudioView,
  'security-lab': SecurityLabView,
  booknest: BookNestView,
  'automation-office': AutomationOfficeView,
  'skill-garden': SkillGardenView,
  mailbox: MailboxView,
};
