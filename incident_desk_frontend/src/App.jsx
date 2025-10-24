import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useAuthStore } from './store/authStore.js';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { CitizenDashboard } from './pages/CitizenDashboard.jsx';
import { AdminDashboard } from './pages/AdminDashboard.jsx';
import OperatorDashboard from './pages/OperatorDashboard.jsx';
import AgentDashboard from './pages/AgentDashboard.jsx';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes
    },
  },
});

function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route 
            path="/login" 
            element={<LoginPage />}
          />
          <Route 
            path="/register" 
            element={<RegisterPage />}
          />
          
          {/* Protected Routes */}
          <Route 
            path="/citizen-dashboard" 
            element={
              !isAuthenticated ? (
                <Navigate to="/login" replace />
              ) : user?.role !== 'citizen' ? (
                <Navigate to={
                  user?.role === 'admin' ? '/admin-dashboard' : 
                  user?.role === 'operator' ? '/operator-dashboard' : 
                  user?.role === 'agent' ? '/agent-dashboard' :
                  '/citizen-dashboard'
                } replace />
              ) : (
                <CitizenDashboard />
              )
            } 
          />
          <Route 
            path="/admin-dashboard" 
            element={
              !isAuthenticated ? (
                <Navigate to="/login" replace />
              ) : user?.role !== 'admin' ? (
                <Navigate to={
                  user?.role === 'operator' ? '/operator-dashboard' : 
                  user?.role === 'agent' ? '/agent-dashboard' :
                  '/citizen-dashboard'
                } replace />
              ) : (
                <AdminDashboard />
              )
            } 
          />
          <Route 
            path="/operator-dashboard" 
            element={
              !isAuthenticated ? (
                <Navigate to="/login" replace />
              ) : user?.role !== 'operator' ? (
                <Navigate to={
                  user?.role === 'admin' ? '/admin-dashboard' : 
                  user?.role === 'agent' ? '/agent-dashboard' :
                  '/citizen-dashboard'
                } replace />
              ) : (
                <OperatorDashboard />
              )
            } 
          />
          <Route 
            path="/agent-dashboard" 
            element={
              !isAuthenticated ? (
                <Navigate to="/login" replace />
              ) : user?.role !== 'agent' ? (
                <Navigate to={
                  user?.role === 'admin' ? '/admin-dashboard' : 
                  user?.role === 'operator' ? '/operator-dashboard' : 
                  '/citizen-dashboard'
                } replace />
              ) : (
                <AgentDashboard />
              )
            } 
          />
          
          {/* Default redirect */}
          <Route 
            path="/" 
            element={
              <Navigate to={
                isAuthenticated ? (
                  user?.role === 'admin' ? '/admin-dashboard' : 
                  user?.role === 'operator' ? '/operator-dashboard' : 
                  user?.role === 'agent' ? '/agent-dashboard' :
                  '/citizen-dashboard'
                ) : '/login'
              } replace />
            } 
          />
          <Route 
            path="*" 
            element={<Navigate to="/login" replace />} 
          />
        </Routes>
      </Router>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

export default App;