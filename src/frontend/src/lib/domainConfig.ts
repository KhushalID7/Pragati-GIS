import type { DomainKey } from './domains.ts';

export interface DomainPageConfig {
  heroTitle: string;
  heroSubtitle: string;
  summaryText: string;
  priorities: string[];
  preDeploymentChecklist: string[];
  nlQueryExamples: string[];
  discovery: {
    defaultCategory: string;
    availableCategories: string[];
    defaultRadius: number;
    defaultMinScore: number;
    defaultFutureReadiness: boolean;
  };
}

export const FALLBACK_DISCOVERY_CATEGORIES = [
  'Retail Supermarket',
  'EV Charging Station',
  'Telecom Tower',
  'Warehouse / Logistics',
] as const;

export const DOMAIN_CONFIGS: Record<DomainKey, DomainPageConfig> = {
  retail: {
    heroTitle: 'Find Your Next Retail Hub',
    heroSubtitle: 'High-fidelity location intelligence for prime retail site selection and conversion optimization.',
    summaryText:
      'Prioritize population density, access, and competitive whitespace to lock high-potential storefront clusters.',
    priorities: [
      'Pedestrian accessibility and catchment demand',
      'Competition intensity within 2-5 km',
      'Upcoming growth corridors and consumer uplift',
    ],
    preDeploymentChecklist: [
      'Validate zoning and retail permit constraints',
      'Confirm anchor demand through field survey',
      'Cross-check tenant economics against rent band',
    ],
    nlQueryExamples: [
      'Find dense middle-income zones with low supermarket competition',
      'Prioritize high transit access and strong mall adjacency',
      'Boost weight on demographics and POI, reduce environmental penalty',
    ],
    discovery: {
      defaultCategory: 'Retail Supermarket',
      availableCategories: ['Retail Supermarket'],
      defaultRadius: 5000,
      defaultMinScore: 50,
      defaultFutureReadiness: true,
    },
  },
  warehouse: {
    heroTitle: 'Optimize Logistics Footprint',
    heroSubtitle: 'Multimodal logistics optimization focused on corridor connectivity and industrial land utility.',
    summaryText:
      'Bias for highway/rail access, industrial-ready parcels, and low operational risk zones for throughput efficiency.',
    priorities: [
      'Freight corridor and arterial road connectivity',
      'Industrial land suitability and parcel continuity',
      'Environmental and compliance resilience',
    ],
    preDeploymentChecklist: [
      'Verify heavy-vehicle access and turn radius',
      'Validate land title and development permissions',
      'Check flood and AQI risk before final lock',
    ],
    nlQueryExamples: [
      'Find low-density industrial corridors near highways',
      'Increase land-use and transport weights for logistics hubs',
      'Filter out poor AQI and flood-prone clusters',
    ],
    discovery: {
      defaultCategory: 'Warehouse / Logistics',
      availableCategories: ['Warehouse / Logistics'],
      defaultRadius: 8000,
      defaultMinScore: 35,
      defaultFutureReadiness: false,
    },
  },
  ev: {
    heroTitle: 'Plan EV Charging Network Growth',
    heroSubtitle: 'Data-driven site acquisition for optimized electric vehicle infrastructure and network expansion.',
    summaryText:
      'Locate charger zones where mobility flow, destination dwell points, and adoption growth align for faster utilization.',
    priorities: [
      'Traffic intensity with practical ingress/egress',
      'Dwell-friendly POIs for charging sessions',
      'Future adoption upside in near-term clusters',
    ],
    preDeploymentChecklist: [
      'Assess power infrastructure viability on-ground',
      'Validate parking and circulation constraints',
      'Confirm local demand and user behavior assumptions',
    ],
    nlQueryExamples: [
      'Identify EV charging pockets near malls and office corridors',
      'Favor transit-rich zones with strong future-readiness',
      'Increase transport and demographic signal for charger demand',
    ],
    discovery: {
      defaultCategory: 'EV Charging Station',
      availableCategories: ['EV Charging Station'],
      defaultRadius: 3000,
      defaultMinScore: 45,
      defaultFutureReadiness: true,
    },
  },
  telecom: {
    heroTitle: 'Deploy Smarter Telecom Coverage',
    heroSubtitle: 'Precision infrastructure deployment for mission-critical network coverage and capacity enhancement.',
    summaryText:
      'Pinpoint underserved demand pockets where tower addition can improve coverage and network experience quickly.',
    priorities: [
      'Coverage gap potential versus existing footprint',
      'Access and infrastructure readiness for deployment',
      'Regulatory and operational risk constraints',
    ],
    preDeploymentChecklist: [
      'Run field RF validation for predicted weak zones',
      'Confirm site access and utility readiness',
      'Verify local siting restrictions and permits',
    ],
    nlQueryExamples: [
      'Find high-demand zones with sparse current tower influence',
      'Prioritize transport corridors and mixed-use high activity clusters',
      'Lower demographic weight and raise land-use and transport signals',
    ],
    discovery: {
      defaultCategory: 'Telecom Tower',
      availableCategories: ['Telecom Tower'],
      defaultRadius: 2000,
      defaultMinScore: 30,
      defaultFutureReadiness: false,
    },
  },
  renewable: {
    heroTitle: 'Map Renewable Project Potential',
    heroSubtitle: 'Geographic intelligence and resource-aware analysis for high-yield renewable energy siting.',
    summaryText:
      'Scan larger geographies for land feasibility and environment-fit indicators to shortlist high-yield renewable zones.',
    priorities: [
      'Land and terrain suitability at project scale',
      'Environmental resilience and risk boundaries',
      'Network accessibility for build and evacuation planning',
    ],
    preDeploymentChecklist: [
      'Confirm land-use compatibility and right-of-way',
      'Run site-level environmental and topographic review',
      'Validate grid access strategy with local operators',
    ],
    nlQueryExamples: [
      'Find broad low-conflict areas suitable for renewable projects',
      'Increase land-use and environmental weights, reduce demographic impact',
      'Prioritize high-feasibility zones with lower settlement pressure',
    ],
    discovery: {
      defaultCategory: 'Warehouse / Logistics',
      availableCategories: ['Warehouse / Logistics', 'Telecom Tower'],
      defaultRadius: 15000,
      defaultMinScore: 20,
      defaultFutureReadiness: false,
    },
  },
};
