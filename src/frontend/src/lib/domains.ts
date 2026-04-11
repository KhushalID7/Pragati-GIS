export const DOMAIN_KEYS = ['retail', 'warehouse', 'ev', 'telecom', 'renewable'] as const;

export type DomainKey = (typeof DOMAIN_KEYS)[number];

export const DOMAIN_LABELS: Record<DomainKey, string> = {
  retail: 'Retail',
  warehouse: 'Warehouse',
  ev: 'EV Charging',
  telecom: 'Telecom',
  renewable: 'Renewable',
};

export function normalizeDomain(value: string | undefined): DomainKey {
  const normalized = (value || '').toLowerCase();
  return DOMAIN_KEYS.includes(normalized as DomainKey) ? (normalized as DomainKey) : 'retail';
}
