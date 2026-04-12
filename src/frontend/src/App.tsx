import { Navigate, RouterProvider, createBrowserRouter } from 'react-router-dom';
import { RootLayout } from './layouts/RootLayout';
import { ProtectedLayout } from './layouts/ProtectedLayout';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/auth/AuthPage';
import { CompanyDashboard } from './pages/company/CompanyDashboard';
import { CompanyLandingPage } from './pages/company/CompanyLandingPage';
import { RetailDomainPage } from './pages/company/RetailDomainPage';
import { WarehouseDomainPage } from './pages/company/WarehouseDomainPage';
import { EvDomainPage } from './pages/company/EvDomainPage';
import { TelecomDomainPage } from './pages/company/TelecomDomainPage';
import { RenewableDomainPage } from './pages/company/RenewableDomainPage';
import { SavedResearchPage } from './pages/company/SavedResearchPage.tsx';
import { UserDashboard } from './pages/user/UserDashboard';
import { UserMapPage } from './pages/user/UserMapPage';
import { UserTicketPage } from './pages/user/UserTicketPage';

const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      {
        index: true,
        element: <LandingPage />,
      },
      {
        path: 'auth',
        element: <AuthPage />,
      },
      {
        path: 'company',
        element: <ProtectedLayout allowedRole="company" />,
        children: [
          {
            path: 'home',
            element: <CompanyLandingPage />,
          },
          {
            path: 'domain/retail',
            element: <RetailDomainPage />,
          },
          {
            path: 'domain/warehouse',
            element: <WarehouseDomainPage />,
          },
          {
            path: 'domain/ev',
            element: <EvDomainPage />,
          },
          {
            path: 'domain/telecom',
            element: <TelecomDomainPage />,
          },
          {
            path: 'domain/renewable',
            element: <RenewableDomainPage />,
          },
          {
            path: 'domain/:domain',
            element: <CompanyDashboard />, // legacy compatibility route
          },
          {
            path: 'past-searches',
            element: <SavedResearchPage />,
          },
          {
            path: 'dashboard',
            element: <Navigate to="/company/domain/retail" replace />,
          },
        ],
      },
      {
        path: 'user',
        element: <ProtectedLayout allowedRole="user" />,
        children: [
          {
            path: 'home',
            element: <UserDashboard />,
          },
          {
            path: 'map',
            element: <UserMapPage />,
          },
          {
            path: 'tickets',
            element: <UserTicketPage />,
          },
          {
            path: 'dashboard',
            element: <Navigate to="/user/home" replace />,
          },
        ],
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
