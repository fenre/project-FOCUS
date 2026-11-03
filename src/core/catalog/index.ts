// In-memory index over the thin catalog and the sourcetype index. Built once, in the Worker.

import type { SourcetypeIndexFile, ThinIndexFile, ThinUseCase } from './types';

export interface CatalogIndex {
  version: string;
  generatedAt: string;
  byId: Map<string, ThinUseCase>;
  /** Lower-cased sourcetypes per use case id. */
  sourcetypesByUc: Map<string, string[]>;
  /** Use case ids per lower-cased sourcetype. */
  ucsBySourcetype: Map<string, string[]>;
  /** Use case ids per equipmentModels tag. */
  ucsByModel: Map<string, string[]>;
}

export function buildIndex(thin: ThinIndexFile, st: SourcetypeIndexFile): CatalogIndex {
  const byId = new Map<string, ThinUseCase>();
  const ucsByModel = new Map<string, string[]>();
  for (const uc of thin.useCases) {
    byId.set(uc.id, uc);
    for (const m of uc.equipmentModels ?? []) {
      const list = ucsByModel.get(m);
      if (list) list.push(uc.id);
      else ucsByModel.set(m, [uc.id]);
    }
  }
  const sourcetypesByUc = new Map<string, string[]>();
  const ucsBySourcetype = new Map<string, string[]>();
  for (const [sourcetype, ids] of Object.entries(st.sourcetypes ?? {})) {
    const s = sourcetype.toLowerCase();
    const known = ids.filter((id) => byId.has(id));
    const prev = ucsBySourcetype.get(s);
    ucsBySourcetype.set(s, prev ? [...new Set([...prev, ...known])] : known);
    for (const id of known) {
      const list = sourcetypesByUc.get(id);
      if (list) {
        if (!list.includes(s)) list.push(s);
      } else sourcetypesByUc.set(id, [s]);
    }
  }
  return {
    version: thin.catalogueVersion,
    generatedAt: thin.generatedAt,
    byId,
    sourcetypesByUc,
    ucsBySourcetype,
    ucsByModel,
  };
}
