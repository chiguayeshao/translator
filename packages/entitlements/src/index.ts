export type { Plan, ProviderId } from './types';

export interface Entitlement {
  plan: import('./types').Plan;
  canUseRelay: boolean;
  maxBatchSize: number;
  allowedProviders: import('./types').ProviderId[];
}

/** v1: always free tier. Swap implementation when Pro ships. */
export function getEntitlement(): Entitlement {
  return {
    plan: 'free',
    canUseRelay: false,
    maxBatchSize: 8,
    allowedProviders: ['google', 'microsoft', 'llm'],
  };
}

export function canUseProvider(id: import('./types').ProviderId): boolean {
  return getEntitlement().allowedProviders.includes(id);
}

export function canUseRelay(): boolean {
  return getEntitlement().canUseRelay;
}

export function getMaxBatchSize(): number {
  return getEntitlement().maxBatchSize;
}

/** Central gate for paid capabilities — avoid scattered `if (pro)` in app code. */
export const FeatureGate = {
  canUseProvider,
  canUseRelay,
  getMaxBatchSize,
  plan: () => getEntitlement().plan,
} as const;
