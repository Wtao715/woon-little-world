// Source of truth: Woon Wen Tao's resume (reference/, never bundled).
// Anything not in the resume is marked with `pending: true` and rendered as a placeholder.

export const profile = {
  name: 'Woon Wen Tao',
  shortName: 'Woon',
  role: 'Full-Stack Developer · Computer Science (Cybersecurity) Graduate',
  location: 'Malaysia',
  summary:
    'Computer Science graduate specialising in Cybersecurity from Multimedia University (MMU), with a CGPA of 3.80. ' +
    'During my internship I developed enterprise web applications using React.js, Node.js, Express.js and PostgreSQL — ' +
    'building frontend components, integrating RESTful APIs, implementing JWT authentication and RBAC, fixing bugs and ' +
    'collaborating with my teammates throughout the software development process.',
  // Not in the resume — shown as a placeholder until provided.
  background: {
    pending: true,
    text: 'A few words about my background, interests and what drives me will live here soon.',
  },
};

export type Education = {
  title: string;
  school: string;
  period: string;
  cgpa: string;
};

export const education: Education[] = [
  {
    title: "Bachelor's Degree in Computer Science (Cybersecurity)",
    school: 'Multimedia University (Cyberjaya)',
    period: '2023 – 2026',
    cgpa: '3.80 / 4.0',
  },
  {
    title: 'Foundation in IT',
    school: 'Multimedia University (Cyberjaya)',
    period: '2022 – 2023',
    cgpa: '3.66 / 4.0',
  },
];

export const achievements = [
  { title: 'ISC2 Certified in Cybersecurity (CC)', detail: '2025', icon: 'shield' },
  { title: "Dean's List", detail: '5 semesters', icon: 'star' },
] as const;

export const contact = {
  email: 'woonwentao@gmail.com',
  phone: '01111158808',
  phoneIntl: '+601111158808',
  github: { label: 'github.com/Wtao715', url: 'https://github.com/Wtao715' },
  linkedin: { label: 'linkedin.com/in/woon-wen-tao', url: 'https://www.linkedin.com/in/woon-wen-tao' },
};
