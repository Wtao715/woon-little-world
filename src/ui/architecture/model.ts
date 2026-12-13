import type { ArchItem, ArchLayer, ArchLink, ArchLinkId, Architecture, ArchView } from '../../data/architecture';

export type ItemKind = 'layer' | 'module' | 'link';

export type Related = { id: string; label: string };

/** Lookups derived once from the architecture data. */
export type ArchIndex = {
  arch: Architecture;
  item: (id: string) => ArchItem | undefined;
  kind: (id: string) => ItemKind | undefined;
  /** The layer an item belongs to (itself for a layer; undefined for a connection). */
  layerOf: (id: string) => ArchLayer | undefined;
  link: (id: ArchLinkId) => ArchLink;
  /** The connection drawn between two neighbouring layers. */
  linkBetween: (from: string, to: string) => ArchLink | undefined;
  related: (id: string) => Related[];
};

export function indexArchitecture(arch: Architecture): ArchIndex {
  const items = new Map<string, ArchItem>();
  const kinds = new Map<string, ItemKind>();
  const parent = new Map<string, ArchLayer>();
  const links = new Map<ArchLinkId, ArchLink>();

  for (const layer of arch.layers) {
    items.set(layer.id, layer);
    kinds.set(layer.id, 'layer');
    parent.set(layer.id, layer);
    for (const m of layer.modules ?? []) {
      items.set(m.id, m);
      kinds.set(m.id, 'module');
      parent.set(m.id, layer);
    }
  }
  for (const l of arch.links) {
    items.set(l.id, l);
    kinds.set(l.id, 'link');
    links.set(l.id, l);
  }
  const layerName = (id: string) => items.get(id)?.name ?? id;

  const related = (id: string): Related[] => {
    const kind = kinds.get(id);
    if (kind === 'layer') {
      return arch.links
        .filter((l) => l.from === id || l.to === id)
        .map((l) => {
          const other = l.from === id ? l.to : l.from;
          return { id: other, label: `${layerName(other)} · via ${l.name}` };
        });
    }
    if (kind === 'module') {
      const layer = parent.get(id)!;
      const own = (arch.layers.flatMap((x) => x.modules ?? []).find((m) => m.id === id)?.links ?? []).map((lid) => ({
        id: lid,
        label: `${links.get(lid)!.name} connection`,
      }));
      return [{ id: layer.id, label: `Part of the ${layer.name}` }, ...own];
    }
    if (kind === 'link') {
      const l = links.get(id as ArchLinkId)!;
      return [l.from, l.to].map((x) => ({ id: x, label: layerName(x) }));
    }
    return [];
  };

  return {
    arch,
    item: (id) => items.get(id),
    kind: (id) => kinds.get(id),
    layerOf: (id) => parent.get(id),
    link: (id) => links.get(id)!,
    linkBetween: (from, to) => arch.links.find((l) => l.from === from && l.to === to),
    related,
  };
}

export type LinkState = { mode: 'related' | 'down' | 'up'; order: number };

/** What the diagram should emphasise right now. */
export type Emphasis = {
  on: ReadonlySet<string>; // emphasised items
  keep: ReadonlySet<string>; // layers shown at full strength; every other layer dims
  links: ReadonlyMap<ArchLinkId, LinkState>;
};

/**
 * Overview: the selected item, plus the connections it is verified to use.
 * Flow views: the current step. Other views: their fixed focus.
 */
export function getEmphasis(index: ArchIndex, view: ArchView, selectedId: string, step: number): Emphasis {
  const on = new Set<string>();
  const links = new Map<ArchLinkId, LinkState>();

  if (view.flow) {
    const s = view.flow.steps[Math.min(step, view.flow.steps.length - 1)];
    s.nodes.forEach((n) => on.add(n));
    s.links?.forEach((l, i) => links.set(l.id, { mode: l.dir, order: i }));
  } else if (view.focus) {
    view.focus.nodes.forEach((n) => on.add(n));
    view.focus.links?.forEach((id) => links.set(id, { mode: 'related', order: 0 }));
  } else {
    on.add(selectedId);
    const kind = index.kind(selectedId);
    if (kind === 'layer') {
      index.arch.links
        .filter((l) => l.from === selectedId || l.to === selectedId)
        .forEach((l) => links.set(l.id, { mode: 'related', order: 0 }));
    } else if (kind === 'module') {
      const mod = index.layerOf(selectedId)?.modules?.find((m) => m.id === selectedId);
      mod?.links?.forEach((id) => links.set(id, { mode: 'related', order: 0 }));
    } else if (kind === 'link') {
      links.set(selectedId as ArchLinkId, { mode: 'related', order: 0 });
    }
  }

  const keep = new Set<string>();
  for (const id of on) {
    const layer = index.layerOf(id);
    if (layer) keep.add(layer.id);
  }
  for (const id of links.keys()) {
    const l = index.link(id);
    keep.add(l.from);
    keep.add(l.to);
  }
  return { on, keep, links };
}
