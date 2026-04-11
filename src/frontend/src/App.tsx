import { Navigate, RouterProvider, createBrowserRouter } from 'react-router-dom';
import { RootLayout } from './layouts/RootLayout.tsx';
import { ProtectedLayout } from './layouts/ProtectedLayout.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { AuthPage } from './pages/auth/AuthPage.tsx';
import { CompanyDashboard } from './pages/company/CompanyDashboard.tsx';
import { CompanyLandingPage } from './pages/company/CompanyLandingPage.tsx';
import { UserDashboard } from './pages/user/UserDashboard.tsx';
import { UserMapPage } from './pages/user/UserMapPage.tsx';
import { UserTicketPage } from './pages/user/UserTicketPage.tsx';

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
            path: 'domain/:domain',
            element: <CompanyDashboard />,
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
