import { CompanyDomainWorkspace } from './CompanyDomainWorkspace';
import { DOMAIN_CONFIGS } from '../../lib/domainConfig';

export function RenewableDomainPage() {
  return <CompanyDomainWorkspace activeDomain="renewable" domainConfig={DOMAIN_CONFIGS.renewable} />;
}
