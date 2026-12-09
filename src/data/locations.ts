// The seven places on the island, in guided-tour order.
// `x`/`y` is the ground point (front door) of each place in world coordinates (viewBox 1600×1000).

export type LocationId =
  | 'home'
  | 'dev-studio'
  | 'security-lab'
  | 'booknest'
  | 'automation-office'
  | 'skill-garden'
  | 'mailbox';

export type Location = {
  id: LocationId;
  name: string;
  tagline: string;
  x: number;
  y: number;
  accent: string;
};

export const locations: Location[] = [
  { id: 'home', name: 'My Home', tagline: 'About me & education', x: 330, y: 610, accent: '#4A7FC1' },
  { id: 'dev-studio', name: 'Dev Studio', tagline: 'Internship & full-stack work', x: 610, y: 400, accent: '#4A7FC1' },
  { id: 'security-lab', name: 'Security Lab', tagline: 'VeriqURL · phishing detection', x: 980, y: 330, accent: '#5FA3A0' },
  { id: 'booknest', name: 'BookNest', tagline: 'E-commerce bookstore project', x: 1255, y: 500, accent: '#B9875A' },
  { id: 'automation-office', name: 'Automation Office', tagline: 'Excel & business automation', x: 1030, y: 680, accent: '#7FA77A' },
  { id: 'skill-garden', name: 'Skill Garden', tagline: 'Languages, tools & frameworks', x: 690, y: 700, accent: '#7FA77A' },
  { id: 'mailbox', name: 'Mailbox', tagline: 'Contact & resume', x: 880, y: 905, accent: '#E8B86D' },
];

export const locationById = Object.fromEntries(locations.map((l) => [l.id, l])) as Record<LocationId, Location>;

export const isLocationId = (v: string): v is LocationId => v in locationById;
