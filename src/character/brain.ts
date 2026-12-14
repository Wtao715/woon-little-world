// The character's own day: what to do next when nobody has asked it to go anywhere.
//
// A weighted random choice among the island's places (places.ts), so there is no fixed route. The time
// of day (from the day & night environment, a previewed period included) sets how much each kind of
// activity appeals; among the places that offer it, the weights favour a pleasant walking distance,
// places not visited lately and the parts of the island seen least so far. These are tendencies, never
// a timetable: any activity can happen at any time, just more or less often. Plain TypeScript with an
// injectable random source, so it can be simulated in tests.

import type { PeriodId } from '../data/dayNight';
import type { Brain, BrainHost, Plan } from './controller';
import { getWorldShape } from './footprints';
import { navCell, walkDistances } from './nav';
import { REGIONS, getPois, type Act, type Poi } from './places';

/**
 * How much each activity appeals in each period (0 = not at all): roughly how often it is chosen, however
 * many places offer it.
 */
const APPEAL: Record<PeriodId, Partial<Record<Act, number>>> = {
  // Dawn: up early, a stretch outside home, then a first walk.
  dawn: { stretch: 1.7, observe: 1.8, lookUp: 1.0, visit: 0.8, sit: 0.6, relax: 0.3, work: 0.3 },
  // Morning: out exploring: trees, the garden, the shore.
  morning: { observe: 2.2, lookUp: 1.6, visit: 1.5, sit: 0.9, work: 1.2, relax: 0.7, stretch: 0.4 },
  // Daytime: work at the studio and the office, drop by the doors, look around in between.
  day: { work: 2.6, visit: 1.8, observe: 1.5, lookUp: 1.0, sit: 1.0, relax: 0.9, stretch: 0.25 },
  // Golden hour: benches, the lake and the views.
  golden: { sit: 2.8, observe: 2.3, relax: 1.6, lookUp: 0.6, visit: 0.6, work: 0.4, stargaze: 0.3 },
  // Night: close to home: the porch step, the stars, short lamplit strolls.
  night: { stargaze: 2.4, sit: 1.6, observe: 0.9, visit: 0.5, relax: 0.6, lookUp: 0.3, work: 0.1 },
};

/** How long each activity lasts (seconds, a random length between the two). */
const DWELL: Record<Act, [number, number]> = {
  sit: [16, 30],
  work: [22, 40],
  observe: [8, 14],
  lookUp: [6, 10],
  relax: [16, 28],
  stargaze: [18, 32],
  stretch: [5, 7],
  visit: [4, 7],
  stroll: [2, 4],
};

const SEATED: Act[] = ['sit', 'work', 'relax', 'stargaze'];

/** Extra appeal of a particular kind of place at a particular time. */
function bonus(poi: Poi, act: Act, period: PeriodId) {
  switch (period) {
    case 'dawn':
      return poi.placeId === 'home' && act === 'stretch' ? 3 : 1;
    case 'morning':
      return poi.kind === 'tree' || poi.kind === 'garden' || poi.kind === 'orchard' || poi.kind === 'lake' ? 1.3 : 1;
    case 'day':
      return poi.kind === 'work' ? 1.6 : 1;
    case 'golden':
      return poi.kind === 'bench' || poi.kind === 'jetty' || poi.kind === 'view' || poi.kind === 'lake' || poi.kind === 'bridge' ? 1.5 : 1;
    case 'night':
      if (poi.id === 'seat:home-step') return 3.2;
      return act === 'stargaze' && (poi.kind === 'meadow' || poi.kind === 'view' || poi.kind === 'jetty') ? 1.4 : 1;
  }
}

export type Choice = { poi: Poi; act: Act; weight: number };

export class CharacterBrain implements Brain {
  /** Places visited lately, most recent first. */
  private recent: string[] = [];
  private regionVisits = new Array<number>(REGIONS).fill(0);
  /** Every finished activity, for tests: [poi id, act, period]. */
  readonly log: [string, Act, PeriodId][] = [];

  constructor(
    private period: () => PeriodId,
    private rand: () => number = Math.random,
  ) {}

  /** All the options with their weights (for tests and the debug overlay). */
  options(host: BrainHost): Choice[] {
    const period = this.period();
    const appeal = APPEAL[period];
    const home = getWorldShape().places.home.door;
    const least = Math.min(...this.regionVisits);
    const out: Choice[] = [];
    // Each activity's appeal is shared among the places that offer it, so an activity offered in many
    // places (looking at things) is not chosen more often than one offered in a few (sitting down).
    const share: Partial<Record<Act, number>> = {};
    // How far each place is on foot (round the lake, over the bridge), not as the crow flies.
    const walk = walkDistances(host.x, host.z);
    for (const poi of getPois()) {
      const cell = navCell.of(poi.x, poi.z);
      const d = cell >= 0 ? walk[cell] : Infinity;
      // A pleasant walk: not right here, mostly not far, now and then across the island.
      let near = d < 1.2 ? 0.06 : d < 2.5 ? 0.8 : d <= 5 ? 1 : d <= 8 ? 0.5 : d <= 11 ? 0.25 : d < Infinity ? 0.12 : 0;
      if (period === 'night') {
        const fromHome = Math.hypot(poi.x - home.x, poi.z - home.z);
        near *= fromHome < 6 ? 1.6 : fromHome < 9 ? 1 : 0.35;
      }
      const seen = this.recent.indexOf(poi.id);
      const fresh = seen < 0 ? 1 : 0.03 + 0.05 * seen;
      const spread = 1 / (1 + 0.3 * (this.regionVisits[poi.region] - least));
      for (const act of poi.acts) {
        if (!((appeal[act] ?? 0) > 0)) continue;
        const kind = bonus(poi, act, period) * spread;
        share[act] = (share[act] ?? 0) + kind;
        out.push({ poi, act, weight: kind * near * fresh });
      }
    }
    for (const o of out) o.weight *= (appeal[o.act] ?? 0) / share[o.act]!;
    return out;
  }

  next(host: BrainHost): Plan | null {
    const options = this.options(host);
    let total = 0;
    const jittered = options.map((o) => {
      const w = o.weight * (0.75 + 0.5 * this.rand());
      total += w;
      return w;
    });
    if (total <= 0) return null;
    let pick = this.rand() * total;
    let i = 0;
    while (i < options.length - 1 && (pick -= jittered[i]) > 0) i++;
    const { poi, act } = options[i];
    return this.planFor(poi, act, host);
  }

  /** The plan for doing `act` at `poi`: where to stand, how long to stay, how fast to walk there. */
  planFor(poi: Poi, act: Act, host: BrainHost): Plan {
    const [lo, hi] = DWELL[act];
    const longer = this.period() === 'golden' && act === 'sit' ? 1.3 : 1;
    const d = Math.hypot(poi.x - host.x, poi.z - host.z);
    return {
      source: 'auto',
      kind: 'activity',
      x: poi.x,
      z: poi.z,
      // (A stretch outside a front door faces out into the morning, not the door.)
      face: act === 'stretch' && poi.kind === 'door' ? poi.face + Math.PI : poi.face,
      act,
      seat: SEATED.includes(act) ? poi.seat : undefined,
      dwell: (lo + this.rand() * (hi - lo)) * longer,
      placeId: poi.placeId,
      poiId: poi.id,
      // An unhurried stroll; a little quicker for a long way.
      speed: d > 9 ? 0.55 : 0.48,
    };
  }

  done(plan: Plan) {
    if (plan.source !== 'auto' || !plan.poiId) return;
    const poi = getPois().find((p) => p.id === plan.poiId);
    if (!poi) return;
    this.recent = [poi.id, ...this.recent.filter((id) => id !== poi.id)].slice(0, 6);
    this.regionVisits[poi.region]++;
    this.log.push([poi.id, plan.act ?? 'stroll', this.period()]);
  }
}
