import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom'
import { WorkspaceProvider } from './context/Workspace'
import { Shell } from './components/layout/Shell'
import { Dashboard } from './pages/Dashboard'
import './styles/base.scss'

const router = createBrowserRouter([{
  element: <WorkspaceProvider><Shell><Outlet /></Shell></WorkspaceProvider>,
  children: [
    { index: true, element: <Dashboard scope="owned" /> },
    { path: 'shared', element: <Dashboard scope="shared" /> },
    { path: 'documents/:id', lazy: async () => ({ Component: (await import('./pages/DocumentPage')).DocumentPage }) },
    { path: '*', element: <Navigate to="/" replace /> },
  ],
}])

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root')
createRoot(root).render(<RouterProvider router={router} />)
