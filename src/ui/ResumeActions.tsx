import { RESUME_PDF_PATH, RESUME_REQUEST_SUBJECT } from '../config';
import { contact } from '../data/profile';
import { useResumeAvailable } from '../hooks/misc';
import { Icon } from './basics';

export const resumeMailto = `mailto:${contact.email}?subject=${encodeURIComponent(RESUME_REQUEST_SUBJECT)}`;

/** "Download resume" (when a public PDF exists) + "Request by email" (always). */
export function ResumeActions({ compact = false }: { compact?: boolean }) {
  const available = useResumeAvailable();
  return (
    <div className={`resume-actions${compact ? ' compact' : ''}`}>
      {available ? (
        <a className="btn btn-primary" href={RESUME_PDF_PATH} download="Woon-Wen-Tao-Resume.pdf">
          <Icon name="download" size={17} />
          Download resume (PDF)
        </a>
      ) : (
        <a className="btn btn-primary" href={resumeMailto}>
          <Icon name="download" size={17} />
          Get my resume
        </a>
      )}
      <a className="btn btn-ghost" href={resumeMailto}>
        <Icon name="mail" size={17} />
        Request by email
      </a>
    </div>
  );
}
