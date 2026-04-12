import { CompanyDomainWorkspace } from './CompanyDomainWorkspace';
import { DOMAIN_CONFIGS } from '../../lib/domainConfig';

export function TelecomDomainPage() {
  return <CompanyDomainWorkspace activeDomain="telecom" domainConfig={DOMAIN_CONFIGS.telecom} />;
}
