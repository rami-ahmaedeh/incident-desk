import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore.js';
import { apiClient } from '../lib/api.js';

const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

export function LoginPage() {
  const login = useAuthStore((state) => state.login);
  const logout = useAuthStore((state) => state.logout);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const location = useLocation();
  
  // Get email and message from registration redirect
  const prefilledEmail = location.state?.email || '';
  const registrationMessage = location.state?.message || '';

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: prefilledEmail, // Pre-fill with email from registration
      password: ''
    }
  });

  const loginMutation = useMutation({
    mutationFn: (data) =>
      apiClient.login(data.username, data.password),
    onSuccess: async (response) => {
      // First, store the token
      login(response);
      
      try {
        // Then fetch user data using the token
        const userData = await apiClient.getCurrentUser();
        // Update the auth store with user data
        const { updateUser } = useAuthStore.getState();
        updateUser(userData);
        
        // Navigate based on user role
        if (userData.role === 'admin') {
          navigate('/admin-dashboard');
        } else if (userData.role === 'operator') {
          navigate('/operator-dashboard');
        } else if (userData.role === 'agent') {
          navigate('/agent-dashboard'); // You can create this later
        } else {
          navigate('/citizen-dashboard');
        }
      } catch (error) {
        console.error('Failed to fetch user data:', error);
        // Default navigation if user data fetch fails
        navigate('/citizen-dashboard');
      }
    },
    onError: (error) => {
      const message = error?.response?.data?.detail || error?.message || 'Login failed';
      setError('root', { message });
    },
  });

  const onSubmit = (data) => {
    loginMutation.mutate(data);
  };

  return (
    <div className="gradient-bg">
      <div className="auth-card">
        <h1 className="auth-title">Login</h1>
        
        <div className="welcome-message">
          <h2>Welcome Back!</h2>
          <p>Sign in to access your incident management dashboard and stay connected with your community.</p>
        </div>

        {/* Show registration success message */}
        {registrationMessage && (
          <div style={{
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            color: 'white',
            padding: '15px',
            borderRadius: '10px',
            marginBottom: '20px',
            textAlign: 'center',
            fontWeight: '500'
          }}>
            ✅ {registrationMessage}
          </div>
        )}
        
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              type="text"
              className="form-input"
              placeholder="Type your username"
              {...register('username')}
              autoComplete="username"
            />
            {errors.username && (
              <div className="error-message">{errors.username.message}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="Type your password"
              {...register('password')}
              autoComplete="current-password"
            />
            {errors.password && (
              <div className="error-message">{errors.password.message}</div>
            )}
            <div className="forgot-password">
              <a href="#" onClick={(e) => e.preventDefault()}>Forgot password?</a>
            </div>
          </div>

          {errors.root && (
            <div className="error-message" style={{ marginBottom: '20px' }}>
              {errors.root.message}
            </div>
          )}

          <button
            type="submit"
            className="gradient-button"
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending ? 'LOGGING IN...' : 'LOGIN'}
          </button>
        </form>

        <div className="auth-links">
          <div className="social-text">Or Sign Up Using</div>
          <Link to="/register" className="auth-link">
            SIGN UP
          </Link>
        </div>

      
      </div>
    </div>
  );
}
