import { useId, useMemo, useState } from 'react';

type Part = { kind: string; text: string };

function analyse(raw: string) {
  const input = raw.trim();
  if (!input) return null;
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `http://${input}`);
  } catch {
    return null;
  }
  const host = url.hostname;
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[');
  const labels = host.split('.');
  const domain = isIp || labels.length < 2 ? host : labels.slice(-2).join('.');
  const sub = isIp || labels.length <= 2 ? '' : labels.slice(0, -2).join('.');

  const parts: Part[] = [{ kind: 'scheme', text: `${url.protocol}//` }];
  if (url.username) parts.push({ kind: 'userinfo', text: `${url.username}@` });
  if (sub) parts.push({ kind: 'subdomain', text: `${sub}.` });
  parts.push({ kind: 'domain', text: domain });
  if (url.port) parts.push({ kind: 'port', text: `:${url.port}` });
  if (url.pathname && url.pathname !== '/') parts.push({ kind: 'path', text: url.pathname });
  if (url.search) parts.push({ kind: 'query', text: url.search });

  const full = url.href;
  const signals = [
    { label: 'URL length', value: `${full.length} chars` },
    { label: 'Dots in host', value: String((host.match(/\./g) ?? []).length) },
    { label: 'Subdomain levels', value: String(sub ? sub.split('.').length : 0) },
    { label: 'Digits', value: String((full.match(/\d/g) ?? []).length) },
    { label: 'Hyphens in host', value: String((host.match(/-/g) ?? []).length) },
    { label: 'Uses HTTPS', value: url.protocol === 'https:' ? 'Yes' : 'No' },
    { label: 'Host is an IP address', value: isIp ? 'Yes' : 'No' },
    { label: "Contains '@'", value: input.includes('@') ? 'Yes' : 'No' },
  ];
  return { parts, signals };
}

const EXAMPLES = [
  'https://www.mmu.edu.my/',
  'http://secure-login.account-verify.example.com/update?id=88231',
  'http://192.168.10.5/bank/login.php',
];

/**
 * Illustrative URL anatomy explorer. It shows the kind of lexical clues URL-based detectors look at.
 * It is NOT the VeriqURL model and gives no verdict.
 */
export function UrlExplorer() {
  const [value, setValue] = useState(EXAMPLES[1]);
  const result = useMemo(() => analyse(value), [value]);
  const inputId = useId();

  return (
    <div className="url-explorer">
      <label htmlFor={inputId} className="small strong">
        Type or paste a URL
      </label>
      <input
        id={inputId}
        type="text"
        inputMode="url"
        spellCheck={false}
        autoComplete="off"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <div className="url-examples" aria-label="Examples">
        {EXAMPLES.map((ex, i) => (
          <button key={ex} type="button" className="btn btn-ghost btn-xs" onClick={() => setValue(ex)}>
            Example {i + 1}
          </button>
        ))}
      </div>

      {result ? (
        <>
          <p className="url-parts" aria-label="URL parts">
            {result.parts.map((p, i) => (
              <span key={i} className={`url-part part-${p.kind}`} title={p.kind}>
                {p.text}
              </span>
            ))}
          </p>
          <div className="url-legend" aria-hidden="true">
            {[...new Set(result.parts.map((p) => p.kind))].map((k) => (
              <span key={k} className={`legend part-${k}`}>
                {k}
              </span>
            ))}
          </div>
          <dl className="signals">
            {result.signals.map((s) => (
              <div key={s.label}>
                <dt>{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="muted small">That doesn't look like a URL yet.</p>
      )}
      <p className="disclaimer">
        Illustration only: this demo shows the kind of URL clues phishing detectors examine. It is not the VeriqURL
        model and does not judge whether a link is safe.
      </p>
    </div>
  );
}
