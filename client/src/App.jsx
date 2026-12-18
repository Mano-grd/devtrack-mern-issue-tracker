import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { ToastProvider } from './hooks/useToast.jsx';
import { AuthProvider, useAuth } from './hooks/useAuth.jsx';
import AppLayout from './layouts/AppLayout.jsx';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import IssuesListPage from './pages/IssuesListPage.jsx';
import CreateIssuePage from './pages/CreateIssuePage.jsx';
import IssueDetailsPage from './pages/IssueDetailsPage.jsx';
import EditIssuePage from './pages/EditIssuePage.jsx';
import UsersPage from './pages/UsersPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

function ProtectedRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}

function PublicAuthRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const target = location.state?.from?.pathname || '/';

  if (isAuthenticated) {
    return <Navigate to={target === '/login' ? '/' : target} replace />;
  }

  return <AuthPage />;
}

function AdminRoute() {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }
  return <UsersPage />;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<PublicAuthRoute />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/issues" element={<IssuesListPage />} />
                <Route path="/issues/new" element={<CreateIssuePage />} />
                <Route path="/issues/:id" element={<IssueDetailsPage />} />
                <Route path="/issues/:id/edit" element={<EditIssuePage />} />
                <Route path="/users" element={<AdminRoute />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
