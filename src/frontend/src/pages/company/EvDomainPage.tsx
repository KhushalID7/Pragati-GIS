import { CompanyDomainWorkspace } from './CompanyDomainWorkspace';
import { DOMAIN_CONFIGS } from '../../lib/domainConfig';

export function EvDomainPage() {
  return <CompanyDomainWorkspace activeDomain="ev" domainConfig={DOMAIN_CONFIGS.ev} />;
}
