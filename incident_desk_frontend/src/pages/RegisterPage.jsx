import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore.js';
import { apiClient } from '../lib/api.js';

const registerSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  full_name: z.string().min(2, 'Full name must be at least 2 characters'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string().min(8, 'Please confirm your password'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export function RegisterPage() {
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm({
    resolver: zodResolver(registerSchema),
  });

  const registerMutation = useMutation({
    mutationFn: (data) => {
      const payload = {
        email: data.email,
        full_name: data.full_name,
        password: data.password,
        role: "citizen" // Default role for new registrations
      };
      return apiClient.register(payload);
    },
    onSuccess: (response, variables) => {
      
      // Show success message
      alert('🎉 Account created successfully! Please login with your credentials.');
      
      // Navigate to login page with email pre-filled
      navigate('/login', { 
        state: { 
          email: variables.email,
          message: 'Registration successful! Please enter your password to login.'
        } 
      });
    },
    onError: (error) => {
      console.error('❌ REGISTRATION DEBUG - Error occurred:', error);
      console.error('❌ REGISTRATION DEBUG - Error message:', error.message);
      console.error('❌ REGISTRATION DEBUG - Error stack:', error.stack);
      const message = error?.response?.data?.detail || error.message || 'Registration failed';
      setError('root', { message });
    },
  });

  const onSubmit = (data) => {
    registerMutation.mutate(data);
  };

  return (
    <div className="gradient-bg">
      <div className="auth-card">
        <h1 className="auth-title">Sign Up</h1>
        
        <div className="welcome-message">
          <h2>Join Our Community!</h2>
          <p>Create your account to start reporting and managing incidents in your area. Together, we make communities safer.</p>
        </div>
        
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              className="form-input"
              placeholder="Enter your full name"
              {...register('full_name')}
              autoComplete="name"
            />
            {errors.full_name && (
              <div className="error-message">{errors.full_name.message}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              placeholder="Enter your email address"
              {...register('email')}
              autoComplete="email"
            />
            {errors.email && (
              <div className="error-message">{errors.email.message}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="Create a password (min 8 characters)"
              {...register('password')}
              autoComplete="new-password"
            />
            {errors.password && (
              <div className="error-message">{errors.password.message}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Confirm Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="Confirm your password"
              {...register('confirmPassword')}
              autoComplete="new-password"
            />
            {errors.confirmPassword && (
              <div className="error-message">{errors.confirmPassword.message}</div>
            )}
          </div>

          {errors.root && (
            <div className="error-message" style={{ marginBottom: '20px' }}>
              {errors.root.message}
            </div>
          )}

          <button
            type="submit"
            className="gradient-button"
            disabled={registerMutation.isPending}
          >
            {registerMutation.isPending ? 'CREATING ACCOUNT...' : 'SIGN UP'}
          </button>
        </form>

        <div className="auth-links">
          <div className="social-text">Already have an account?</div>
          <Link to="/login" className="auth-link">
            LOGIN
          </Link>
        </div>

       
        
      </div>
    </div>
  );
}
