import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import { RootLayout } from './layouts/RootLayout.tsx';
import { ProtectedLayout } from './layouts/ProtectedLayout.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { AuthPage } from './pages/auth/AuthPage.tsx';
import { CompanyDashboard } from './pages/company/CompanyDashboard.tsx';
import { UserDashboard } from './pages/user/UserDashboard.tsx';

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
            path: 'dashboard',
            element: <CompanyDashboard />,
          },
        ],
      },
      {
        path: 'user',
        element: <ProtectedLayout allowedRole="user" />,
        children: [
          {
            path: 'dashboard',
            element: <UserDashboard />,
          },
        ],
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
