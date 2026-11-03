// Messages between the main thread and the catalog Worker. The full dataset never crosses this boundary.

import type { Advice } from '../core/advise/advise';
import type { NeighborQuery, NeighborResult } from '../core/map/neighbors';
import type { RecommendResult, Goal, Maturity } from '../core/recommend/engine';

export type ToWorker =
  | { type: 'advise'; requestId: number; productIds: string[]; goal: Goal; maturity: Maturity }
  | { type: 'load' }
  | {
      type: 'recommend';
      requestId: number;
      productIds: string[];
      goal: Goal;
      maturity: Maturity;
      progress?: Record<string, 'started' | 'live'>;
    }
  | {
      type: 'neighbors';
      requestId: number;
      query: NeighborQuery;
      exclude: string[];
      limit?: number;
      preferProducts?: string[];
    };

export type FromWorker =
  | { type: 'manifest'; version: string; generatedAt: string; apiVersion: string; status: string }
  | {
      type: 'ready';
      version: string;
      counts: Record<string, { count: number; excluded: number }>;
      timings: { fetchMs: number; parseAndIndexMs: number };
    }
  | { type: 'recommendation'; requestId: number; result: RecommendResult; ms: number }
  | { type: 'neighbors'; requestId: number; result: NeighborResult }
  | { type: 'advice'; requestId: number; result: Advice; ms: number }
  | {
      type: 'error';
      stage: 'manifest' | 'catalog' | 'recommend' | 'neighbors' | 'advise';
      message: string;
      requestId?: number;
    };
