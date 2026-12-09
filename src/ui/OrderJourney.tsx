import { useState } from 'react';

// Content from the BookNest technical report (CIT6224) and source code.
type Step = { id: string; label: string; mine: boolean; title: string; body: string[] };

const STEPS: Step[] = [
  {
    id: 'cart',
    label: 'Cart',
    mine: true,
    title: 'Shopping cart',
    body: [
      'Customers review the books they picked, update quantities, remove a book or clear the whole cart.',
      'Subtotal, delivery fee and total update as they go: delivery is free above RM80, otherwise RM5.',
      'The cart lives in the PHP session and is emptied after a successful checkout.',
    ],
  },
  {
    id: 'checkout',
    label: 'Checkout',
    mine: true,
    title: 'Checkout & payment',
    body: [
      'Customers enter delivery details and choose Cash on Delivery, Online Transfer (with a payment reference) or a simulated Credit/Debit Card payment that keeps only the last four digits.',
      'Placing the order stores the order and its items in MySQL and reduces book stock.',
      'Empty carts and incomplete details are rejected by both client- and server-side validation.',
    ],
  },
  {
    id: 'receipt',
    label: 'Receipt',
    mine: false,
    title: 'Receipt',
    body: [
      'A receipt is generated once the order is placed and can be reopened or printed later.',
      'Only the customer who owns the order, or an administrator, can open it.',
    ],
  },
  {
    id: 'history',
    label: 'Order History',
    mine: true,
    title: 'Order history & tracking',
    body: [
      'Customers see only their own orders, with items, totals and current status.',
      'In the final team system, orders can be followed on a status timeline, cancelled while Pending or Processing, and refunded once Completed.',
    ],
  },
];

const STATUSES = ['Pending', 'Processing', 'Completed'] as const;

/** Clickable walkthrough of the BookNest customer journey, highlighting the pages Woon built. */
export function OrderJourney() {
  const [stepIdx, setStepIdx] = useState(0);
  const [status, setStatus] = useState(0);
  const step = STEPS[stepIdx];

  return (
    <div className="journey">
      <ol className="journey-steps" role="tablist" aria-label="BookNest customer journey">
        {STEPS.map((s, i) => (
          <li key={s.id} role="presentation">
            <button
              type="button"
              role="tab"
              id={`journey-tab-${s.id}`}
              aria-selected={i === stepIdx}
              aria-controls="journey-panel"
              className={`journey-step${i === stepIdx ? ' is-current' : ''}${i < stepIdx ? ' is-done' : ''}`}
              onClick={() => setStepIdx(i)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') setStepIdx((stepIdx + 1) % STEPS.length);
                if (e.key === 'ArrowLeft') setStepIdx((stepIdx - 1 + STEPS.length) % STEPS.length);
              }}
            >
              <span className="journey-num">{i + 1}</span>
              <span className="journey-label">{s.label}</span>
              {s.mine && <span className="mine-dot" title="A page I built" />}
            </button>
          </li>
        ))}
      </ol>

      <div id="journey-panel" role="tabpanel" aria-labelledby={`journey-tab-${step.id}`} className="journey-panel">
        <div className="journey-title">
          <h4>{step.title}</h4>
          {step.mine ? <span className="badge badge-mine">My page</span> : <span className="badge">Team feature</span>}
        </div>
        <ul>
          {step.body.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>

        {step.id === 'history' && (
          <div className="status-demo">
            <p className="muted small">Try it: a tiny illustration of how an order moves through its statuses.</p>
            <div className="status-track" aria-label={`Order status: ${STATUSES[status]}`}>
              {STATUSES.map((s, i) => (
                <div key={s} className={`status-node${i <= status ? ' is-reached' : ''}`}>
                  <span />
                  <small>{s}</small>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setStatus((s) => (s + 1) % STATUSES.length)}
            >
              {status < STATUSES.length - 1 ? `Advance to ${STATUSES[status + 1]}` : 'Place a new order'}
            </button>
          </div>
        )}

        <div className="journey-nav">
          <button type="button" className="btn btn-ghost btn-sm" disabled={stepIdx === 0} onClick={() => setStepIdx(stepIdx - 1)}>
            ← Back
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={stepIdx === STEPS.length - 1}
            onClick={() => setStepIdx(stepIdx + 1)}
          >
            Next step →
          </button>
        </div>
      </div>
    </div>
  );
}
