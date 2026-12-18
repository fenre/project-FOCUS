// Shapes of the open catalog's public API, as verified against catalog 8.26.0 (HANDOVER.md section 4).
// Only the fields Project FOCUS reads are typed. Unknown fields are ignored.

export type Criticality = 'critical' | 'high' | 'medium' | 'low';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced' | 'expert';
export type Wave = 'crawl' | 'walk' | 'run' | '';
export type Pillar = 'observability' | 'security' | 'both';

export interface Manifest {
  apiVersion: string;
  catalogueVersion: string;
  generatedAt: string;
  status: string;
  counts?: { useCasesTotal?: number };
  deprecations?: unknown[];
  successor?: unknown;
}

export interface SplunkbaseRef {
  id: number;
  name: string;
  role?: string;
  minVersion?: string;
}

export interface ThinUseCase {
  id: string;
  title: string;
  value: string;
  criticality: Criticality;
  difficulty: Difficulty;
  wave: Wave;
  monitoringType: string[];
  splunkPillar: Pillar;
  equipment: string[];
  equipmentModels: string[];
  prerequisiteUseCases: string[];
  app: string[];
  sb: SplunkbaseRef[];
  cimModels: string[];
  /** Models with a draft search (`qv`) in the detail record; only on use cases that have one. */
  variantModels?: string[];
}

export interface ThinIndexFile {
  apiVersion: string;
  catalogueVersion: string;
  generatedAt: string;
  useCaseCount: number;
  useCases: ThinUseCase[];
}

export interface SourcetypeIndexFile {
  apiVersion: string;
  catalogueVersion: string;
  sourcetypes: Record<string, string[]>;
}
