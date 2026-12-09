import { useState } from 'react';
import { RESUME_PDF_PATH, RESUME_REQUEST_SUBJECT } from '../config';
import { contact } from '../data/profile';
import { useClipboard, useResumeAvailable } from '../hooks/misc';
import { Icon } from './basics';

export const resumeMailto = `mailto:${contact.email}?subject=${encodeURIComponent(RESUME_REQUEST_SUBJECT)}`;

/** Gmail's web compose page: works for visitors with no email app set up. */
const gmailCompose = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(contact.email)}&su=${encodeURIComponent(RESUME_REQUEST_SUBJECT)}`;

/** "Download resume" (when a public PDF exists) + "Request by email" (always). */
export function ResumeActions({ compact = false }: { compact?: boolean }) {
  const available = useResumeAvailable();
  // Email links do nothing on computers without a mail app, so offer other ways after a click.
  const [asked, setAsked] = useState(false);
  const { copied, copy } = useClipboard();
  const onEmail = () => setAsked(true);

  return (
    <div className={`resume-actions${compact ? ' compact' : ''}`}>
      {available ? (
        <a className="btn btn-primary" href={RESUME_PDF_PATH} download="Woon-Wen-Tao-Resume.pdf">
          <Icon name="download" size={17} />
          Download resume (PDF)
        </a>
      ) : (
        <a className="btn btn-primary" href={resumeMailto} onClick={onEmail}>
          <Icon name="download" size={17} />
          Get my resume
        </a>
      )}
      <a className="btn btn-ghost" href={resumeMailto} onClick={onEmail}>
        <Icon name="mail" size={17} />
        Request by email
      </a>
      {asked && (
        <p className="resume-fallback" role="status">
          No email app opened? Write to <strong>{contact.email}</strong>
          <span className="resume-fallback-actions">
            <button type="button" className="copy-btn" onClick={() => copy('resume-email', contact.email)}>
              <Icon name={copied === 'resume-email' ? 'check' : 'copy'} size={15} />
              <span>{copied === 'resume-email' ? 'Copied' : 'Copy'}</span>
            </button>
            <a className="copy-btn" href={gmailCompose} target="_blank" rel="noopener noreferrer">
              Open in Gmail
            </a>
          </span>
        </p>
      )}
    </div>
  );
}
