import type { LocationId } from './locations';

export type FlowNode = { label: string; sub?: string };

export type Project = {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  context: string;
  role?: string;
  tech: string[]; // skill ids (see skills.ts)
  highlights: string[];
  flow?: { title: string; nodes: (FlowNode | FlowNode[])[] };
  links: { label: string; url: string; note?: string }[];
  location: LocationId;
  pending?: boolean;
};

export const projects: Record<string, Project> = {
  rms: {
    id: 'rms',
    title: 'Recruitment Management System',
    subtitle: 'Full-stack web application · Internship',
    summary:
      'A full-stack recruitment management system built during my internship at Eternity Recruitment Sdn Bhd.',
    context: 'Eternity Recruitment Sdn Bhd · Jul 2025 – Oct 2025',
    role: 'Full Stack System Developer Intern',
    tech: ['react', 'nodejs', 'express', 'rest', 'postgresql', 'jwt', 'rbac', 'javascript'],
    highlights: [
      'Designed and implemented RESTful APIs, database schemas, authentication and role-based access control (RBAC) for multiple user roles.',
      'Built applicant management, file upload, notification and PDF export modules to streamline recruitment workflows.',
      'Improved application performance through server-side filtering, pagination, search and optimised database queries.',
    ],
    flow: {
      title: 'How it fits together',
      nodes: [
        { label: 'React.js', sub: 'Frontend components' },
        { label: 'Express REST API', sub: 'JWT auth · RBAC' },
        { label: 'PostgreSQL', sub: 'Schemas · optimised queries' },
      ],
    },
    links: [],
    location: 'dev-studio',
  },

  booknest: {
    id: 'booknest',
    title: 'BookNest',
    subtitle: 'Mini Online Bookstore E-Commerce System',
    summary:
      'A full-stack online bookstore for customers and administrators, built as a four-person team project for Web Application Development (CIT6224).',
    context: 'MMU · CIT6224 Web Application Development · Team of 4 (equal 25% contribution)',
    role: 'My pages: Cart · Checkout · Order History',
    tech: ['php', 'mysql', 'html', 'css', 'javascript', 'rbac', 'securecoding', 'git', 'xampp'],
    highlights: [
      'Customers can register, browse and search books, manage a cart, check out with a choice of payment method, download receipts and track orders on a visual timeline.',
      'Administrators get full book CRUD, low-stock alerts, order filtering, refund management, customer messaging, a sales analytics dashboard and CSV export.',
      'Three-tier architecture: HTML/CSS/JavaScript presentation, PHP application logic and a MySQL data layer with eight related tables.',
      'Security built in: hashed passwords, prepared statements against SQL injection, output escaping against XSS, session management and role-based access control.',
    ],
    flow: {
      title: 'Three-tier architecture',
      nodes: [
        { label: 'Presentation', sub: 'HTML · CSS · JavaScript' },
        { label: 'Application', sub: 'PHP · sessions · RBAC' },
        { label: 'Data', sub: 'MySQL · 8 tables' },
      ],
    },
    links: [{ label: 'Team repository on GitHub', url: 'https://github.com/Teo2703/booknest' }],
    location: 'booknest',
  },

  veriqurl: {
    id: 'veriqurl',
    title: 'VeriqURL',
    subtitle: 'Lightweight URL-Based Phishing Detection Tool · Final Year Project',
    summary:
      'A phishing detection tool that classifies URLs using machine learning and explains the result to help users stay aware.',
    context: 'Final Year Project · Multimedia University',
    tech: ['python', 'streamlit', 'sklearn', 'pytorch', 'randomforest', 'tcn'],
    highlights: [
      'Developed phishing detection models using Random Forest and a character-level Temporal Convolutional Network (TCN).',
      'Designed URL feature extraction with explanations and awareness guidance for users.',
      'Evaluated model performance and deployed the application using Streamlit.',
    ],
    flow: {
      title: 'Detection pipeline',
      nodes: [
        { label: 'URL input' },
        { label: 'Feature extraction', sub: 'URL-based features' },
        [
          { label: 'Random Forest' },
          { label: 'Char-level TCN' },
        ],
        { label: 'Explanation', sub: 'Awareness guidance' },
        { label: 'Streamlit app' },
      ],
    },
    links: [],
    location: 'security-lab',
  },
};

// Placeholder content for the Automation Office — no details in the reference material yet.
export const automationPlaceholders = [
  {
    title: 'Excel Automation Tools',
    text: 'Tools that automate repetitive spreadsheet work. Project details, tech stack and my role are coming soon.',
  },
  {
    title: 'Business Process Automation',
    text: 'Automation experience supporting day-to-day business workflows. Details coming soon.',
  },
];
