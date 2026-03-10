import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '../pages/layout/AppLayout'
import { HomePage } from '../pages/HomePage'
import { UserLoginPage } from '../pages/auth/UserLoginPage'
import { UserSignupPage } from '../pages/auth/UserSignupPage'
import { DriverLoginPage } from '../pages/auth/DriverLoginPage'
import { DriverSignupPage } from '../pages/auth/DriverSignupPage'
import { UserDashboardPage } from '../pages/user/UserDashboardPage'
import { UserJobPage } from '../pages/user/UserJobPage'
import { DriverDashboardPage } from '../pages/driver/DriverDashboardPage'
import { DriverJobPage } from '../pages/driver/DriverJobPage'
import { RequireRole } from '../pages/layout/RequireRole'

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/auth/login', element: <UserLoginPage /> },
      { path: '/auth/signup', element: <UserSignupPage /> },
      { path: '/driver/login', element: <DriverLoginPage /> },
      { path: '/driver/signup', element: <DriverSignupPage /> },

      {
        path: '/app',
        element: (
          <RequireRole role="user">
            <UserDashboardPage />
          </RequireRole>
        ),
      },
      {
        path: '/app/jobs/:id',
        element: (
          <RequireRole role="user">
            <UserJobPage />
          </RequireRole>
        ),
      },

      {
        path: '/driver',
        element: (
          <RequireRole role="driver">
            <DriverDashboardPage />
          </RequireRole>
        ),
      },
      {
        path: '/driver/jobs/:id',
        element: (
          <RequireRole role="driver">
            <DriverJobPage />
          </RequireRole>
        ),
      },

      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])


