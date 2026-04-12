import { useParams } from 'react-router-dom';
import { normalizeDomain } from '../../lib/domains';
import { CompanyDomainWorkspace } from './CompanyDomainWorkspace';

export function CompanyDashboard() {
  const { domain } = useParams();
  const activeDomain = normalizeDomain(domain);
  return <CompanyDomainWorkspace activeDomain={activeDomain} />;
}
