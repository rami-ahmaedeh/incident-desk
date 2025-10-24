import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useNotificationStore = create(
  persist(
    (set, get) => ({
      notifications: [],
      unreadCount: 0,
      isLoading: false,
      
      setNotifications: (notifications) => {
        set({ notifications });
      },
      
      setUnreadCount: (count) => {
        set({ unreadCount: count });
      },
      
      setLoading: (loading) => {
        set({ isLoading: loading });
      },
      
      addNotification: (notification) => {
        set((state) => ({
          notifications: [notification, ...state.notifications],
          unreadCount: state.unreadCount + 1
        }));
      },
      
      markAsRead: (notificationId) => {
        set((state) => ({
          notifications: state.notifications.map(notif => 
            notif.notification_id === notificationId 
              ? { ...notif, is_read: true }
              : notif
          )
        }));
      },
      
      markAllAsRead: () => {
        set((state) => ({
          notifications: state.notifications.map(notif => ({ ...notif, is_read: true })),
          unreadCount: 0
        }));
      },
      
      removeNotification: (notificationId) => {
        set((state) => ({
          notifications: state.notifications.filter(n => n.notification_id !== notificationId)
        }));
      },
      
      clearAllNotifications: () => {
        set({ notifications: [], unreadCount: 0 });
      }
    }),
    {
      name: 'notifications-storage',
      partialize: (state) => ({
        notifications: state.notifications.slice(0, 50), // Keep only last 50 notifications
        unreadCount: state.unreadCount
      })
    }
  )
);

// Notification types for consistency
export const NOTIFICATION_TYPES = {
  INCIDENT_CREATED: 'incident_created',
  INCIDENT_ASSIGNED: 'incident_assigned', 
  STATUS_UPDATED: 'status_updated',
  INCIDENT_RESOLVED: 'incident_resolved',
  PRIORITY_CHANGED: 'priority_changed'
};