// Skills from the resume, plus tools evidenced by the VeriqURL and BookNest projects.
// `usedIn` lists project ids (projects.ts) where the skill is demonstrated.

export type Skill = { id: string; name: string; usedIn: string[] };
export type SkillBed = { id: string; name: string; color: string; skills: Skill[] };

export const skillBeds: SkillBed[] = [
  {
    id: 'languages',
    name: 'Languages',
    color: '#4A7FC1',
    skills: [
      { id: 'python', name: 'Python', usedIn: ['veriqurl'] },
      { id: 'javascript', name: 'JavaScript', usedIn: ['rms', 'booknest'] },
      { id: 'java', name: 'Java', usedIn: [] },
      { id: 'cpp', name: 'C++', usedIn: [] },
      { id: 'php', name: 'PHP', usedIn: ['booknest'] },
    ],
  },
  {
    id: 'frontend',
    name: 'Frontend',
    color: '#E8B86D',
    skills: [
      { id: 'react', name: 'React.js', usedIn: ['rms'] },
      { id: 'html', name: 'HTML5', usedIn: ['booknest'] },
      { id: 'css', name: 'CSS3', usedIn: ['booknest'] },
    ],
  },
  {
    id: 'backend',
    name: 'Backend',
    color: '#7FA77A',
    skills: [
      { id: 'nodejs', name: 'Node.js', usedIn: ['rms'] },
      { id: 'express', name: 'Express.js', usedIn: ['rms'] },
      { id: 'rest', name: 'REST APIs', usedIn: ['rms'] },
    ],
  },
  {
    id: 'database',
    name: 'Databases',
    color: '#9B8CC4',
    skills: [
      { id: 'postgresql', name: 'PostgreSQL', usedIn: ['rms'] },
      { id: 'mysql', name: 'MySQL', usedIn: ['booknest'] },
    ],
  },
  {
    id: 'security',
    name: 'Security',
    color: '#D98C7A',
    skills: [
      { id: 'jwt', name: 'JWT Authentication', usedIn: ['rms'] },
      { id: 'rbac', name: 'Role-Based Access Control', usedIn: ['rms', 'booknest'] },
      { id: 'securecoding', name: 'Secure coding (hashing, prepared statements, XSS escaping)', usedIn: ['booknest'] },
    ],
  },
  {
    id: 'aiml',
    name: 'AI & Machine Learning',
    color: '#5FA3A0',
    skills: [
      { id: 'sklearn', name: 'Scikit-learn', usedIn: ['veriqurl'] },
      { id: 'pytorch', name: 'PyTorch', usedIn: ['veriqurl'] },
      { id: 'randomforest', name: 'Random Forest', usedIn: ['veriqurl'] },
      { id: 'tcn', name: 'Character-level TCN', usedIn: ['veriqurl'] },
      { id: 'streamlit', name: 'Streamlit', usedIn: ['veriqurl'] },
    ],
  },
  {
    id: 'tools',
    name: 'Tools',
    color: '#8A9BB0',
    skills: [
      { id: 'git', name: 'Git & GitHub', usedIn: ['booknest', 'rms'] },
      { id: 'linux', name: 'Linux', usedIn: [] },
      { id: 'postman', name: 'Postman', usedIn: ['rms'] },
      { id: 'cloudflare', name: 'Cloudflare', usedIn: [] },
      { id: 'xampp', name: 'XAMPP', usedIn: ['booknest'] },
    ],
  },
];

export const skillById: Record<string, Skill & { bed: SkillBed }> = Object.fromEntries(
  skillBeds.flatMap((bed) => bed.skills.map((s) => [s.id, { ...s, bed }])),
);
