import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Icon } from '../basics';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])';

type Props = {
  open: boolean;
  onClose: () => void;
  eyebrow: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
};

/**
 * The explorer's full view: a native <dialog> opened with showModal(). It sits in the browser's top
 * layer (above the panel, the panel's CSS transform and the 3D canvas) and makes the rest of the page inert.
 *
 * Keyboard: while the Dev Studio panel is open, its useFocusTrap (src/hooks/misc.ts) listens for keydown
 * on `document`. On Escape it calls preventDefault() and closes the panel; on Tab it pulls focus back
 * into the panel. This dialog lives inside the panel, so its keys would bubble up to that listener.
 * It therefore handles Escape and Tab on its own element and stops them there: Escape closes only
 * this dialog, and Tab cycles only through the dialog's controls.
 */
export function ArchitectureDialog({ open, onClose, eyebrow, title, subtitle, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const onCloseRef = useRef(onClose);
  const openRef = useRef(open);
  const downOnBackdrop = useRef(false);
  const titleId = useId();

  useLayoutEffect(() => {
    onCloseRef.current = onClose;
    openRef.current = open;
  });

  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      titleRef.current?.focus();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault(); // closed here, not by the browser's default
        e.stopPropagation(); // and never by the panel's focus trap
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      e.stopPropagation();
      const items = Array.from(d.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const i = items.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (!e.shiftKey && (i === -1 || i === items.length - 1)) {
        e.preventDefault();
        items[0].focus();
      }
    };
    // Close requests that bypass the keyboard (e.g. a mobile back gesture) still sync the state.
    const onNativeClose = () => {
      if (openRef.current) onCloseRef.current();
    };
    d.addEventListener('keydown', onKey);
    d.addEventListener('close', onNativeClose);
    return () => {
      d.removeEventListener('keydown', onKey);
      d.removeEventListener('close', onNativeClose);
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="arch-dialog"
      aria-labelledby={titleId}
      onPointerDown={(e) => {
        downOnBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        // A click on the backdrop targets the <dialog> itself; ignore drags that started inside.
        if (downOnBackdrop.current && e.target === e.currentTarget) onCloseRef.current();
        downOnBackdrop.current = false;
      }}
    >
      {open && (
        <div className="arch-dialog-inner">
          <header className="arch-dialog-head">
            <div>
              <p className="eyebrow">{eyebrow}</p>
              <h2 id={titleId} ref={titleRef} tabIndex={-1}>
                {title}
              </h2>
              {subtitle && <p className="muted small">{subtitle}</p>}
            </div>
            <button type="button" className="icon-btn" onClick={() => onCloseRef.current()} aria-label="Close full view">
              <Icon name="close" size={18} />
            </button>
          </header>
          <div className="arch-dialog-body">{children}</div>
        </div>
      )}
    </dialog>
  );
}
