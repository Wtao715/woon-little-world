// Everything inside the 3D canvas.

import { useCallback, useRef, type ComponentType, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { locationById, type LocationId } from '../data/locations';
import { Ambient3D } from './Ambient3D';
import { AutomationOffice } from './buildings/AutomationOffice';
import { BookNest } from './buildings/BookNest';
import { DevStudio } from './buildings/DevStudio';
import { Home } from './buildings/Home';
import { Mailbox } from './buildings/Mailbox';
import { SecurityLab } from './buildings/SecurityLab';
import { SkillGarden } from './buildings/SkillGarden';
import type { BuildingProps } from './buildings/types';
import { CameraRig, type CameraApi } from './CameraRig';
import { Character, type CharacterApi } from './Character';
import { Island } from './Island';
import { LabelProjector, type LabelRefs } from './Labels';
import { Landmarks } from './Landmarks';
import { SPOTS } from './layout';
import { Lighting } from './Lighting';
import { Nature } from './Nature';
import { PlaceAnchor } from './PlaceAnchor';
import { Water } from './Water';

const BUILDINGS: Record<LocationId, ComponentType<BuildingProps>> = {
  home: Home,
  'dev-studio': DevStudio,
  'security-lab': SecurityLab,
  booknest: BookNest,
  'automation-office': AutomationOffice,
  'skill-garden': SkillGarden,
  mailbox: Mailbox,
};

export type SceneProps = {
  active: LocationId | null;
  hovered: LocationId | null;
  setHovered: Dispatch<SetStateAction<LocationId | null>>;
  onOpen: (id: LocationId) => void;
  onBackground: () => void;
  isDesktop: boolean;
  panelWidth: number;
  reducedMotion: boolean;
  shadows: boolean;
  shadowMapSize: number;
  labelRefs: LabelRefs;
  cameraApi: RefObject<CameraApi | null>;
  controlsElement: HTMLElement | null;
};

export function Scene(p: SceneProps) {
  const animate = !p.reducedMotion;
  const character = useRef<CharacterApi | null>(null);
  const { active, onBackground } = p;
  // A click on open ground: with a place open, it only closes the panel (as before); otherwise the
  // character walks there.
  const groundClick = useCallback(
    (x: number, z: number) => {
      if (active) onBackground();
      else character.current?.moveTo(x, z);
    },
    [active, onBackground],
  );
  return (
    <>
      <Lighting shadows={p.shadows} shadowMapSize={p.shadowMapSize} />
      <CameraRig
        active={p.active}
        isDesktop={p.isDesktop}
        panelWidth={p.panelWidth}
        reducedMotion={p.reducedMotion}
        apiRef={p.cameraApi}
        domElement={p.controlsElement}
      />
      <Island onGroundClick={groundClick} />
      <Water animate={animate} />
      <Nature />
      <Landmarks animate={animate} />
      <Ambient3D animate={animate} />
      {SPOTS.map((spot) => {
        const Building = BUILDINGS[spot.id];
        const active = p.active === spot.id;
        const hovered = p.hovered === spot.id;
        return (
          <PlaceAnchor
            key={spot.id}
            spot={spot}
            accent={locationById[spot.id].accent}
            active={active}
            hovered={hovered}
            reducedMotion={p.reducedMotion}
            onOpen={p.onOpen}
            setHovered={p.setHovered}
          >
            <Building active={active} hovered={hovered} animate={animate} />
          </PlaceAnchor>
        );
      })}
      <Character active={p.active} reducedMotion={p.reducedMotion} apiRef={character} />
      <LabelProjector refs={p.labelRefs} />
    </>
  );
}
