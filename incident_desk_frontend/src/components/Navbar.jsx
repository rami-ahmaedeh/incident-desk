import React from 'react';
import { useAuthStore } from '../store/authStore';
import NotificationBell from './NotificationBell';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
  };

  const getUserDisplayName = () => {
    if (user?.first_name && user?.last_name) {
      return `${user.first_name} ${user.last_name}`;
    }
    return user?.email || user?.username || 'User';
  };

  const getUserInitials = () => {
    if (user?.first_name && user?.last_name) {
      return `${user.first_name[0]}${user.last_name[0]}`.toUpperCase();
    }
    const name = user?.email || user?.username || 'U';
    return name.substring(0, 2).toUpperCase();
  };

  const getRoleBadgeColor = (role) => {
    switch (role?.toLowerCase()) {
      case 'admin':
        return 'role-admin';
      case 'operator':
        return 'role-operator';
      case 'agent':
        return 'role-agent';
      case 'citizen':
        return 'role-citizen';
      default:
        return 'role-default';
    }
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <div className="brand-icon">🚨</div>
        <span className="brand-text">Incident Desk</span>
      </div>

      <div className="navbar-center">
        <div className="search-container">
          <input
            type="text"
            placeholder="Search incidents, agents, or reports..."
            className="search-input"
          />
          <div className="search-icon">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>
      </div>

      <div className="navbar-actions">
        <NotificationBell />
        
        <div className="user-menu">
          <div className="user-info">
            <div className="user-avatar">
              {getUserInitials()}
            </div>
            
            <div className="user-details">
              <span className="user-name">{getUserDisplayName()}</span>
              <span className={`user-role ${getRoleBadgeColor(user?.role)}`}>
                {user?.role || 'User'}
              </span>
            </div>
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
            title="Logout"
          >
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
          </button>
        </div>
      </div>
    </nav>
  );
}