import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Architecture, ArchViewId } from '../../data/architecture';
import { useMediaQuery } from '../../hooks/misc';
import { ArchitectureDialog } from './ArchitectureDialog';
import { ExplorerBody, type ExplorerBodyProps } from './ExplorerBody';
import { getEmphasis, indexArchitecture } from './model';
import { useFlowPlayer } from './useFlowPlayer';

type Props = {
  arch: Architecture;
  onSkill?: (skillId: string) => void;
};

/**
 * Interactive architecture explorer for a project. Owns the only copy of the explorer state
 * (view, selected item, flow playback), shared by the inline explorer and its full view.
 */
export function ArchitectureExplorer({ arch, onSkill }: Props) {
  const index = useMemo(() => indexArchitecture(arch), [arch]);
  const [viewId, setViewId] = useState<ArchViewId>('overview');
  const [selectedId, setSelectedId] = useState(arch.defaultSelection);
  const [fullOpen, setFullOpen] = useState(false);
  const view = arch.views.find((v) => v.id === viewId) ?? arch.views[0];
  const player = useFlowPlayer(view.flow?.steps.length ?? 0);
  const { reset } = player;
  const canExpand = useMediaQuery('(min-width: 900px)');
  const expandRef = useRef<HTMLButtonElement>(null);

  const emphasis = useMemo(
    () => getEmphasis(index, view, selectedId, player.step),
    [index, view, selectedId, player.step],
  );

  // Selecting anything in the diagram shows its details in the Overview.
  const onSelect = useCallback(
    (id: string) => {
      setSelectedId(id);
      setViewId('overview');
      reset();
    },
    [reset],
  );
  const onView = useCallback(
    (id: ArchViewId) => {
      setViewId(id);
      reset();
    },
    [reset],
  );
  const openFull = useCallback(() => setFullOpen(true), []);
  const closeFull = useCallback(() => {
    setFullOpen(false);
    requestAnimationFrame(() => expandRef.current?.focus());
  }, []);

  // A route change (browser Back, or a chip that opens the Skill Garden) closes the full view.
  useEffect(() => {
    if (!fullOpen) return;
    const onHash = () => setFullOpen(false);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [fullOpen]);

  const shared: ExplorerBodyProps = { index, view, selectedId, emphasis, player, onView, onSelect, onSkill };

  return (
    <>
      <ExplorerBody
        {...shared}
        layout="inline"
        covered={fullOpen}
        onExpand={canExpand ? openFull : undefined}
        expandRef={expandRef}
      />
      <ArchitectureDialog
        open={fullOpen}
        onClose={closeFull}
        eyebrow="Architecture explorer"
        title={arch.title}
        subtitle={arch.context}
      >
        <ExplorerBody {...shared} layout="full" />
      </ArchitectureDialog>
    </>
  );
}
