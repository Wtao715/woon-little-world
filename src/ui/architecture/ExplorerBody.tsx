import { useId, type KeyboardEvent, type Ref } from 'react';
import type { ArchView, ArchViewId } from '../../data/architecture';
import { useReducedMotion } from '../../hooks/misc';
import { Icon } from '../basics';
import { ArchitectureDiagram } from './ArchitectureDiagram';
import { ComponentDetails } from './ComponentDetails';
import { ConceptGrid } from './ConceptGrid';
import { DataFlowPlayer } from './DataFlowPlayer';
import type { ArchIndex, Emphasis } from './model';
import { StageBar } from './StageBar';
import { TechAndTools } from './TechAndTools';
import type { FlowPlayer } from './useFlowPlayer';

export type ExplorerBodyProps = {
  index: ArchIndex;
  view: ArchView;
  selectedId: string;
  emphasis: Emphasis;
  player: FlowPlayer;
  onView: (id: ArchViewId) => void;
  onSelect: (id: string) => void;
  onSkill?: (skillId: string) => void;
};

type Props = ExplorerBodyProps & {
  layout: 'inline' | 'full';
  covered?: boolean; // the full view is open on top of this copy
  onExpand?: () => void;
  expandRef?: Ref<HTMLButtonElement>;
};

/**
 * The explorer's content. Rendered twice from one shared state: inline in the panel and,
 * on demand, in the full view. A container query switches it to two columns when there is room.
 */
export function ExplorerBody({
  index,
  view,
  selectedId,
  emphasis,
  player,
  onView,
  onSelect,
  onSkill,
  layout,
  covered,
  onExpand,
  expandRef,
}: Props) {
  const uid = useId();
  const tabId = (id: string) => `${uid}-tab-${id}`;
  const panelId = `${uid}-panel`;
  const detailsId = `${uid}-details`;
  const { arch } = index;
  const overview = view.id === 'overview';
  const reducedMotion = useReducedMotion();

  // From the pinned bar: bring the details into view and move focus to their heading.
  const showDetails = () => {
    const heading = document.getElementById(detailsId);
    heading?.closest('.arch-details')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    heading?.focus({ preventScroll: true });
  };

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = arch.views.findIndex((v) => v.id === view.id);
    const n = arch.views.length;
    const to =
      e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    onView(arch.views[to].id);
    e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[to]?.focus();
  };

  return (
    <div className={`arch arch--${layout}`} data-covered={covered || undefined}>
      <div className="arch-tabs" role="tablist" aria-label="Architecture views" onKeyDown={onTabKey}>
        {arch.views.map((v) => {
          const selected = v.id === view.id;
          return (
            <button
              key={v.id}
              type="button"
              role="tab"
              id={tabId(v.id)}
              className="arch-tab"
              aria-selected={selected}
              aria-controls={panelId}
              tabIndex={selected ? 0 : -1}
              onClick={() => onView(v.id)}
            >
              {v.label}
            </button>
          );
        })}
      </div>

      <div className="arch-main" role="tabpanel" id={panelId} aria-labelledby={tabId(view.id)}>
        <div className="arch-caption">
          <p>{view.caption}</p>
          {onExpand && (
            <button
              ref={expandRef}
              type="button"
              className="btn btn-ghost btn-xs arch-expand"
              onClick={onExpand}
              aria-haspopup="dialog"
            >
              <Icon name="expand" size={14} />
              Full view
            </button>
          )}
        </div>

        <div className="arch-stage">
          <StageBar view={view} index={index} selectedId={selectedId} player={player} onShowDetails={showDetails} />
          <ArchitectureDiagram
            index={index}
            emphasis={emphasis}
            selectedId={overview ? selectedId : null}
            animKey={`${view.id}-${player.step}`}
            onSelect={onSelect}
          />
        </div>

        <div className="arch-context">
          {overview ? (
            <ComponentDetails index={index} id={selectedId} headingId={detailsId} onSelect={onSelect} onSkill={onSkill} />
          ) : (
            <>
              {view.concepts && <ConceptGrid concepts={view.concepts} onSkill={onSkill} />}
              {view.flow && <DataFlowPlayer flow={view.flow} player={player} />}
            </>
          )}
        </div>

        <div className="arch-tools-wrap">
          <TechAndTools groups={arch.stack} onSkill={onSkill} />
        </div>
      </div>
    </div>
  );
}
