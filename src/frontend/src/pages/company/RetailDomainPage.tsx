import { CompanyDomainWorkspace } from './CompanyDomainWorkspace';
import { DOMAIN_CONFIGS } from '../../lib/domainConfig';

export function RetailDomainPage() {
  return <CompanyDomainWorkspace activeDomain="retail" domainConfig={DOMAIN_CONFIGS.retail} />;
}
