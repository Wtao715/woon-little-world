// Architecture Explorer content for the Recruitment Management System (Eternity Recruitment internship).
//
// SOURCES: every statement below traces to one of
//   - Woon's resume (job experience bullets and professional summary), or
//   - facts Woon confirmed directly: JWT is accurate; Postman was used for API testing and Git/GitHub for
//     version control on this project.
// NOT KNOWN, so never shown: API endpoints or payloads, table names or relationships, user-role names or
// permissions, JWT storage/expiry/refresh, where uploaded files live, how notifications are delivered,
// PDF or ORM libraries, hosting. Cloudflare was used on the project, but its purpose is unconfirmed, so it
// stays out until Woon confirms it. Add nothing here without a source.

export type ArchLayerId = 'frontend' | 'backend' | 'database';
export type ArchLinkId = 'frontend-backend' | 'backend-database';
export type ArchViewId = 'overview' | 'request' | 'auth' | 'database';

/** Anything that can be selected in the diagram: a layer, a backend module or a connection. */
export type ArchItem = {
  id: string;
  name: string;
  tech?: string[]; // skill ids (skills.ts): rendered as chips that open the Skill Garden
  responsibility?: string;
  built?: string[]; // "What I built"
  decisions?: string[]; // only decisions whose reason is documented
};

export type ArchModule = ArchItem & {
  links?: ArchLinkId[]; // verified connections to highlight when the module is selected
};

export type ArchLayer = ArchItem & {
  id: ArchLayerId;
  summary: string; // one line under the layer name in the diagram
  color: string;
  modules?: ArchModule[];
};

export type ArchLink = ArchItem & {
  id: ArchLinkId;
  from: ArchLayerId; // upper layer: requests travel from → to
  to: ArchLayerId;
  down: string; // label for the request direction
  up: string; // label for the response direction
};

export type FlowStep = {
  id: string;
  title: string;
  text: string;
  nodes: string[]; // items to emphasise
  links?: { id: ArchLinkId; dir: 'down' | 'up' }[]; // animated in order
};

export type ArchFlow = { title: string; steps: FlowStep[] };

export type ArchConcept = { title: string; label: string; text: string; tech?: string[] };

export type ArchView = {
  id: ArchViewId;
  label: string;
  caption: string;
  focus?: { nodes: string[]; links?: ArchLinkId[] }; // static emphasis for views without a flow
  concepts?: ArchConcept[];
  flow?: ArchFlow;
};

export type StackGroup = { label: string; items: { skill: string; note?: string }[] };

export type Architecture = {
  projectId: string;
  title: string;
  context: string;
  description: string; // text alternative for the diagram
  defaultSelection: string;
  layers: ArchLayer[];
  links: ArchLink[];
  views: ArchView[];
  stack: StackGroup[];
};

const FEATURE_MODULES = ['backend.applicants', 'backend.files', 'backend.notify', 'backend.pdf', 'backend.query'];

export const rmsArchitecture: Architecture = {
  projectId: 'rms',
  title: 'Recruitment Management System',
  context: 'Eternity Recruitment Sdn Bhd · Full Stack System Developer Intern',
  description:
    'Three layers. The Frontend (React.js) sends requests to the Backend (Node.js and Express.js) through a RESTful API. The Backend queries the Database (PostgreSQL). Results return the same way.',
  defaultSelection: 'backend',

  layers: [
    {
      id: 'frontend',
      name: 'Frontend',
      summary: 'React.js user interface',
      color: '#4A7FC1',
      tech: ['react'],
      responsibility:
        'The interface people use to work with the recruitment system. It calls the backend through RESTful APIs and presents the results.',
      built: ['Built frontend components.', 'Integrated RESTful APIs into the interface.'],
    },
    {
      id: 'backend',
      name: 'Backend',
      summary: 'Node.js · Express.js',
      color: '#7FA77A',
      tech: ['nodejs', 'express', 'rest'],
      responsibility:
        'An Express.js application running on Node.js. It exposes the RESTful APIs, controls access and runs the recruitment features.',
      built: [
        'Designed and implemented RESTful APIs.',
        'Implemented JWT authentication and role-based access control (RBAC) for multiple user roles.',
        'Built applicant management, file upload, notification and PDF export modules to streamline recruitment workflows.',
        'Implemented server-side filtering, pagination and search.',
      ],
      decisions: ['Filtering, pagination and search run on the server, which improved application performance.'],
      modules: [
        {
          id: 'backend.api',
          name: 'REST API',
          tech: ['rest', 'express'],
          responsibility: 'The entry point the frontend uses to reach backend features.',
          built: ['Designed and implemented the RESTful APIs.'],
          links: ['frontend-backend'],
        },
        {
          id: 'backend.auth',
          name: 'JWT authentication & RBAC',
          tech: ['jwt', 'rbac'],
          responsibility:
            'Authentication confirms who the user is, using JSON Web Tokens (JWT). Role-based access control (RBAC) decides what each user role may do.',
          built: ['Implemented JWT authentication.', 'Implemented role-based access control for multiple user roles.'],
          decisions: ['Access is controlled by role (RBAC), covering multiple user roles.'],
        },
        {
          id: 'backend.applicants',
          name: 'Applicant management',
          responsibility: 'Handles applicants as part of the recruitment workflow.',
          built: ['Built the applicant management module to streamline recruitment workflows.'],
        },
        {
          id: 'backend.files',
          name: 'File upload',
          responsibility: 'Lets users upload files to the system.',
          built: ['Built the file upload module to streamline recruitment workflows.'],
        },
        {
          id: 'backend.notify',
          name: 'Notifications',
          responsibility: 'Provides the system’s notifications to its users.',
          built: ['Built the notification module to streamline recruitment workflows.'],
        },
        {
          id: 'backend.pdf',
          name: 'PDF export',
          responsibility: 'Exports information from the system as PDF documents.',
          built: ['Built the PDF export module to streamline recruitment workflows.'],
        },
        {
          id: 'backend.query',
          name: 'Filtering, pagination & search',
          responsibility: 'Filters, searches and paginates results on the server instead of in the browser.',
          built: ['Implemented server-side filtering, pagination and search.'],
          decisions: [
            'Doing this work on the server, together with optimised database queries, improved application performance.',
          ],
        },
      ],
    },
    {
      id: 'database',
      name: 'Database',
      summary: 'PostgreSQL',
      color: '#E8B86D',
      tech: ['postgresql'],
      responsibility: 'PostgreSQL, a relational database, stores and retrieves the system’s data.',
      built: ['Designed the database schemas.', 'Optimised database queries.'],
      decisions: [
        'Optimised queries, together with server-side filtering, pagination and search, improved application performance.',
      ],
    },
  ],

  links: [
    {
      id: 'frontend-backend',
      name: 'REST API',
      from: 'frontend',
      to: 'backend',
      down: 'Requests',
      up: 'Responses',
      tech: ['rest'],
      responsibility:
        'The frontend sends requests to the backend’s RESTful APIs, and the responses return to the interface.',
      built: ['Designed and implemented the RESTful APIs on the backend.', 'Integrated them into the frontend.'],
    },
    {
      id: 'backend-database',
      name: 'Data access',
      from: 'backend',
      to: 'database',
      down: 'Queries',
      up: 'Results',
      tech: ['postgresql'],
      responsibility: 'The backend queries PostgreSQL to store and retrieve data.',
      built: ['Optimised database queries.'],
    },
  ],

  views: [
    {
      id: 'overview',
      label: 'Overview',
      caption: 'Select a component or connection to see what it does and what I built.',
    },
    {
      id: 'request',
      label: 'Request flow',
      caption: 'Follow a request from the interface to the database and back.',
      flow: {
        title: 'A request, step by step',
        steps: [
          {
            id: 'action',
            title: 'User action',
            text: 'A user takes an action in the React.js interface.',
            nodes: ['frontend'],
          },
          {
            id: 'request',
            title: 'API request',
            text: 'The frontend sends a request to the backend through the RESTful API.',
            nodes: ['backend.api'],
            links: [{ id: 'frontend-backend', dir: 'down' }],
          },
          {
            id: 'access',
            title: 'Access check',
            text: 'JWT authentication identifies the user, and RBAC checks that their role is allowed to perform the action.',
            nodes: ['backend.auth'],
          },
          {
            id: 'feature',
            title: 'Feature logic',
            text: 'Express.js runs the relevant feature module, such as applicant management or PDF export.',
            nodes: FEATURE_MODULES,
          },
          {
            id: 'query',
            title: 'Database query',
            text: 'The backend queries PostgreSQL to store or retrieve the data it needs.',
            nodes: ['database'],
            links: [{ id: 'backend-database', dir: 'down' }],
          },
          {
            id: 'response',
            title: 'Response',
            text: 'The result travels back through the RESTful API, and the React.js interface updates.',
            nodes: ['frontend'],
            links: [
              { id: 'backend-database', dir: 'up' },
              { id: 'frontend-backend', dir: 'up' },
            ],
          },
        ],
      },
    },
    {
      id: 'auth',
      label: 'Auth & RBAC',
      caption: 'How the system confirms who a user is and what their role allows.',
      concepts: [
        {
          label: 'Who is the user?',
          title: 'Authentication',
          text: 'The system identifies users with JSON Web Tokens (JWT): after signing in, a user’s requests carry a token that the backend verifies.',
          tech: ['jwt'],
        },
        {
          label: 'What may they do?',
          title: 'Authorisation',
          text: 'Role-based access control (RBAC) allows or refuses each action based on the user’s role, across multiple user roles.',
          tech: ['rbac'],
        },
      ],
      flow: {
        title: 'A protected request',
        steps: [
          {
            id: 'signin',
            title: 'Sign in',
            text: 'The user signs in from the React.js interface, and the request goes to the backend.',
            nodes: ['frontend'],
            links: [{ id: 'frontend-backend', dir: 'down' }],
          },
          {
            id: 'token',
            title: 'JWT issued',
            text: 'Once the user is authenticated, a JSON Web Token (JWT) is issued and returned to the interface.',
            nodes: ['backend.auth'],
            links: [{ id: 'frontend-backend', dir: 'up' }],
          },
          {
            id: 'carry',
            title: 'Token sent',
            text: 'Later requests to the RESTful API carry the token.',
            nodes: ['backend.api'],
            links: [{ id: 'frontend-backend', dir: 'down' }],
          },
          {
            id: 'verify',
            title: 'Token verified',
            text: 'The backend verifies the JWT to confirm who is making the request.',
            nodes: ['backend.auth'],
          },
          {
            id: 'role',
            title: 'Role checked',
            text: 'RBAC checks whether the user’s role is allowed to perform the action.',
            nodes: ['backend.auth'],
          },
          {
            id: 'result',
            title: 'Allowed or refused',
            text: 'If the role allows it, the request continues to the feature module; otherwise access is refused.',
            nodes: FEATURE_MODULES,
          },
        ],
      },
    },
    {
      id: 'database',
      label: 'Database',
      caption: 'How the backend works with PostgreSQL.',
      focus: { nodes: ['database', 'backend.query'], links: ['backend-database'] },
      concepts: [
        {
          label: 'Relational database',
          title: 'PostgreSQL',
          text: 'Stores and retrieves the recruitment system’s data.',
          tech: ['postgresql'],
        },
        {
          label: 'Structure',
          title: 'Schema design',
          text: 'I designed the database schemas for the system.',
        },
        {
          label: 'Performance',
          title: 'Optimised queries',
          text: 'I optimised database queries, which improved application performance.',
        },
        {
          label: 'Performance',
          title: 'Server-side filtering, pagination & search',
          text: 'Results are filtered, searched and paginated on the server rather than in the browser, which also improved performance.',
        },
      ],
    },
  ],

  stack: [
    { label: 'Frontend', items: [{ skill: 'react' }] },
    { label: 'Backend', items: [{ skill: 'nodejs' }, { skill: 'express' }, { skill: 'rest' }] },
    { label: 'Database', items: [{ skill: 'postgresql' }] },
    { label: 'Security', items: [{ skill: 'jwt' }, { skill: 'rbac' }] },
    { label: 'Language', items: [{ skill: 'javascript' }] },
    {
      label: 'Tools',
      items: [
        { skill: 'postman', note: 'API testing' },
        { skill: 'git', note: 'Version control' },
      ],
    },
  ],
};
