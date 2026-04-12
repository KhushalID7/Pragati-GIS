import { CompanyDomainWorkspace } from './CompanyDomainWorkspace';
import { DOMAIN_CONFIGS } from '../../lib/domainConfig';

export function WarehouseDomainPage() {
  return <CompanyDomainWorkspace activeDomain="warehouse" domainConfig={DOMAIN_CONFIGS.warehouse} />;
}
