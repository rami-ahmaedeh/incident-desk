import React, { useState, useEffect, useRef } from 'react';
import { useNotificationStore } from '../store/notificationStore';
import { useAuthStore } from '../store/authStore';
import { apiClient } from '../lib/api';
import './NotificationBell.css';

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [testMode, setTestMode] = useState(false);
  const dropdownRef = useRef(null);
  
  const { user } = useAuthStore();
  const {
    notifications,
    unreadCount,
    setNotifications,
    setUnreadCount,
    markAsRead,
    removeNotification,
    clearAllNotifications
  } = useNotificationStore();

  // Filter notifications based on user role
  const filterNotificationsByRole = (notificationsList) => {
    
    if (!user?.role) {
      return notificationsList;
    }

    const userRole = user.role.toLowerCase();
    
    const filtered = notificationsList.filter(notification => {
      const notificationType = notification.type;
      
      switch (userRole) {
        case 'admin':
          return true;
          
        case 'operator':
          // Operators monitor ALL incident activity except assignments
          const operatorNotifications = [
            'incident_created',        // New incidents from citizens
            'incident_updated',        // Any status changes
            'incident_resolved',       // Resolution notifications
            'incident_closed',         // Closure notifications
            'comment_added',           // Comments from agents/citizens
            'file_uploaded',           // File attachments
            'status_changed',          // Status modifications
            'priority_changed',        // Priority updates
            'agent_note_added',        // Agent progress notes
            'escalation_required',     // Escalation requests
            'deadline_approaching',    // SLA warnings
            'incident_reopened',       // Reopened incidents
            'assignment_changed',      // Agent reassignments (monitoring)
            'workflow_updated',        // Process changes
            'system_alert'            // System notifications
          ];
          
          const shouldShow = operatorNotifications.includes(notificationType);
          return shouldShow;
          
        case 'agent':
          // Agents get notifications about their assigned incidents
          const agentNotifications = [
            'incident_assigned',       // New assignments
            'incident_updated',        // Updates on their incidents
            'comment_added',           // Comments on their incidents
            'file_uploaded',           // Files on their incidents
            'priority_changed',        // Priority changes on their incidents
            'deadline_approaching',    // SLA warnings for their incidents
            'escalation_required',     // Escalation requests
            'reassignment_notice',     // When reassigned
            'citizen_feedback',        // Feedback on their work
            'approval_required'        // When approval needed
          ];
          return agentNotifications.includes(notificationType);
          
        case 'citizen':
          // Citizens get notifications about their reported incidents
          const citizenNotifications = [
            'incident_acknowledged',   // Incident received confirmation
            'incident_assigned',       // Agent assigned to their incident
            'incident_updated',        // Status updates on their incidents
            'incident_resolved',       // Resolution notifications
            'incident_closed',         // Closure notifications
            'comment_added',           // Replies to their incidents
            'additional_info_required', // When more info needed
            'feedback_requested',      // Rating/feedback requests
            'follow_up_required'       // Follow-up notifications
          ];
          return citizenNotifications.includes(notificationType);
          
        default:
          return true;
      }
    });
    
    return filtered;
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch unread count on component mount and set up polling
  useEffect(() => {
    
    fetchUnreadCount();
    
    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  // Fetch notifications when dropdown opens
  useEffect(() => {
    if (isOpen && notifications.length === 0) {
      fetchNotifications();
    }
  }, [isOpen]);

  // Filter notifications whenever they change or user role changes
  const filteredNotifications = React.useMemo(() => {
    return filterNotificationsByRole(notifications);
  }, [notifications, user?.role]);

  // Calculate unread count from filtered notifications
  const filteredUnreadCount = React.useMemo(() => {
    const count = filteredNotifications.filter(n => !n.read).length;
    return count;
  }, [filteredNotifications]);

  // Debug notifications state
  useEffect(() => {
  }, [notifications, filteredNotifications, unreadCount]);

  const fetchUnreadCount = async () => {
    try {
      const response = await apiClient.getUnreadNotificationCount();
      
      // Handle different response formats from backend
      const count = response.unread_count || response.count || response || 0;
      
      setUnreadCount(count);
      setTestMode(false);
    } catch (error) {
      console.error('❌ Backend connection failed for unread count:', error);
      
      // Don't set test data - show 0 count if backend fails
      setUnreadCount(0);
      setTestMode(false);
    }
  };

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const response = await apiClient.getNotifications(false, 20);
      
      // Handle both response.data and direct array response from backend
      const notificationsList = response.data || response || [];
      
      // Store raw notifications (filtering happens in useMemo)
      setNotifications(notificationsList);
      setTestMode(false);
    } catch (error) {
      console.error('❌ Backend connection failed for notifications:', error);
      
      // Show empty state when backend fails
      setNotifications([]);
      setTestMode(false);
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.read) {
      try {
        await apiClient.markNotificationAsRead(notification.id);
        markAsRead(notification.id);
        setUnreadCount(Math.max(0, unreadCount - 1));
      } catch (error) {
        console.error('❌ Failed to mark notification as read:', error);
      }
    }

    // Navigate based on notification type
    if (notification.incident_id) {
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await apiClient.markAllNotificationsAsRead();
      filteredNotifications.forEach(notification => {
        if (!notification.read) {
          markAsRead(notification.id);
        }
      });
      setUnreadCount(0);
    } catch (error) {
      console.error('❌ Failed to mark all notifications as read:', error);
    }
  };

  const handleDeleteNotification = async (notificationId, event) => {
    event.stopPropagation();
    
    try {
      await apiClient.deleteNotification(notificationId);
      const notification = notifications.find(n => n.id === notificationId);
      if (notification && !notification.read) {
        setUnreadCount(Math.max(0, unreadCount - 1));
      }
      removeNotification(notificationId);
    } catch (error) {
      console.error('❌ Failed to delete notification:', error);
    }
  };

  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now - time) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      // Incident lifecycle
      case 'incident_created':
        return '🚨'; // New incident reported
      case 'incident_acknowledged':
        return '👁️'; // Incident acknowledged
      case 'incident_assigned':
        return '👤'; // Agent assignment
      case 'incident_updated':
        return '🔄'; // General updates
      case 'incident_resolved':
        return '✅'; // Resolution
      case 'incident_closed':
        return '🔒'; // Closure
      case 'incident_reopened':
        return '🔓'; // Reopened
      
      // Communication
      case 'comment_added':
        return '💬'; // Comments/replies
      case 'file_uploaded':
        return '📎'; // File attachments
      case 'agent_note_added':
        return '📝'; // Agent notes
      
      // Status changes
      case 'status_changed':
        return '🔀'; // Status modifications
      case 'priority_changed':
        return '⚡'; // Priority updates
      case 'assignment_changed':
        return '🔄'; // Reassignments
      
      // Workflow & alerts
      case 'escalation_required':
        return '⬆️'; // Escalations
      case 'deadline_approaching':
        return '⏰'; // SLA warnings
      case 'approval_required':
        return '✋'; // Approval needed
      case 'additional_info_required':
        return '❓'; // More info needed
      
      // Feedback & follow-up
      case 'feedback_requested':
        return '⭐'; // Rating requests
      case 'citizen_feedback':
        return '💭'; // Citizen feedback
      case 'follow_up_required':
        return '📞'; // Follow-ups
      
      // System
      case 'workflow_updated':
        return '⚙️'; // Process changes
      case 'system_alert':
        return '⚠️'; // System alerts
      case 'reassignment_notice':
        return '🔄'; // Reassignment notices
      
      default:
        return '📢'; // General notifications
    }
  };

  const getNotificationTypeLabel = (type, userRole) => {
    if (userRole === 'operator') {
      switch (type) {
        case 'incident_created':
          return 'NEW REPORT';
        case 'incident_updated':
          return 'UPDATE';
        case 'incident_resolved':
          return 'RESOLVED';
        case 'incident_closed':
          return 'CLOSED';
        case 'comment_added':
          return 'COMMENT';
        case 'file_uploaded':
          return 'FILE';
        case 'agent_note_added':
          return 'AGENT NOTE';
        case 'escalation_required':
          return 'ESCALATION';
        case 'deadline_approaching':
          return 'SLA WARNING';
        case 'assignment_changed':
          return 'REASSIGNED';
        case 'priority_changed':
          return 'PRIORITY';
        case 'status_changed':
          return 'STATUS';
        default:
          return 'ACTIVITY';
      }
    } else if (userRole === 'agent') {
      switch (type) {
        case 'incident_assigned':
          return 'ASSIGNED';
        case 'comment_added':
          return 'COMMENT';
        case 'incident_updated':
          return 'UPDATE';
        case 'deadline_approaching':
          return 'URGENT';
        case 'escalation_required':
          return 'ESCALATION';
        case 'approval_required':
          return 'APPROVAL';
        default:
          return 'TASK';
      }
    } else if (userRole === 'citizen') {
      switch (type) {
        case 'incident_acknowledged':
          return 'RECEIVED';
        case 'incident_assigned':
          return 'ASSIGNED';
        case 'incident_updated':
          return 'UPDATE';
        case 'incident_resolved':
          return 'RESOLVED';
        case 'comment_added':
          return 'REPLY';
        case 'feedback_requested':
          return 'FEEDBACK';
        case 'additional_info_required':
          return 'INFO NEEDED';
        default:
          return 'STATUS';
      }
    }
    return ''; // Don't show labels for other roles
  };

  return (
    <div className="notification-bell" ref={dropdownRef}>
      <button
        className={`bell-button ${filteredUnreadCount > 0 ? 'has-unread' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-label={`Notifications (${filteredUnreadCount} unread)`}
      >
        <svg
          className="bell-icon"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        
        {filteredUnreadCount > 0 && (
          <span className="unread-badge">
            {filteredUnreadCount > 99 ? '99+' : filteredUnreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="notification-dropdown">
          <div className="dropdown-header">
            <h3>Notifications</h3>
            {filteredNotifications.length > 0 && filteredUnreadCount > 0 && (
              <button
                className="mark-all-read"
                onClick={handleMarkAllAsRead}
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="notifications-list">
            {loading ? (
              <div className="loading-state">
                <div className="spinner"></div>
                <span>Loading notifications...</span>
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">🔔</div>
                <p>No notifications yet</p>
                <span>You're all caught up!</span>
              </div>
            ) : (
              filteredNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`notification-item ${!notification.read ? 'unread' : ''}`}
                  data-type={notification.type}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="notification-content">
                    <div className="notification-icon">
                      {getNotificationIcon(notification.type)}
                    </div>
                    
                    <div className="notification-body">
                      <div className="notification-title">
                        {notification.title}
                        {getNotificationTypeLabel(notification.type, user?.role?.toLowerCase()) && (
                          <span className="notification-type-label">
                            {getNotificationTypeLabel(notification.type, user?.role?.toLowerCase())}
                          </span>
                        )}
                      </div>
                      {notification.message && (
                        <div className="notification-message">
                          {notification.message}
                        </div>
                      )}
                      <div className="notification-time">
                        {formatTimeAgo(notification.created_at)}
                      </div>
                    </div>

                    {!notification.read && (
                      <div className="unread-dot"></div>
                    )}
                  </div>

                  <button
                    className="delete-notification"
                    onClick={(e) => handleDeleteNotification(notification.id, e)}
                    aria-label="Delete notification"
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>

          {filteredNotifications.length > 0 && (
            <div className="dropdown-footer">
              <button
                className="clear-all"
                onClick={() => {
                  clearAllNotifications();
                  setUnreadCount(0);
                }}
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
