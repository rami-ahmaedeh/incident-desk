import { useAuthStore } from '../store/authStore.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const API_VERSION = import.meta.env.VITE_API_VERSION || '/api/v1';

class ApiClient {
  constructor() {
    this.baseURL = API_BASE_URL;
  }

  async makeRequest(endpoint, options = {}) {
    const token = useAuthStore.getState().token;
    
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    const url = `${this.baseURL}${API_VERSION}${endpoint}`;
    
    try {
      const response = await fetch(url, config);
      
      if (response.status === 401) {
        useAuthStore.getState().logout();
        window.location.href = '/login';
        throw new Error('Unauthorized');
      }
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        if (response.status === 422) {
          let errorMessage = 'Validation failed';
          
          if (errorData.detail && Array.isArray(errorData.detail)) {
            const fieldErrors = errorData.detail.map(err => {
              const field = err.loc ? err.loc.join('.') : 'field';
              return `${field}: ${err.msg}`;
            }).join(', ');
            errorMessage = `Validation errors: ${fieldErrors}`;
          } else if (errorData.detail) {
            errorMessage = errorData.detail;
          }
          
          const error = new Error(errorMessage);
          error.detail = errorData.detail;
          error.status = 422;
          throw error;
        }
        
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
      }
      
      const result = response.headers.get('content-type')?.includes('application/json') 
        ? await response.json() 
        : response;
      return result;
        
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Network error - please check your connection');
      }
      throw error;
    }
  }

  async login(username, password) {
    const formData = new FormData();
    formData.append('username', username);
    formData.append('password', password);
    
    return await this.makeRequest('/auth/login', {
      method: 'POST',
      body: formData,
      headers: {},
    });
  }

  async register(data) {
    return await this.makeRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
      headers: {
        'Content-Type': 'application/json',
        'accept': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  async getCurrentUser() {
    return await this.makeRequest('/auth/me', {
      method: 'GET',
    });
  }

  async getIncidents(params) {
    if (params && params.my) {
      return await this.makeRequest('/incidents/my', {
        method: 'GET',
      });
    }
    
    const queryString = params ? `?${new URLSearchParams(params).toString()}` : '';
    return await this.makeRequest(`/incidents/${queryString}`, {
      method: 'GET',
    });
  }

  async getIncident(id) {
    return await this.makeRequest(`/incidents/${id}`, {
      method: 'GET',
    });
  }

  async createIncident(data) {
    return await this.makeRequest('/incidents/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateIncident(id, data) {
    return await this.makeRequest(`/incidents/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async assignIncident(incidentId, agentId) {
    const incidentIdInt = parseInt(incidentId);
    const agentIdInt = parseInt(agentId);
    
    if (isNaN(incidentIdInt) || incidentIdInt <= 0) {
      throw new Error(`Invalid incident ID: ${incidentId}. Must be a positive integer.`);
    }
    
    if (isNaN(agentIdInt) || agentIdInt <= 0) {
      throw new Error(`Invalid agent ID: ${agentId}. Must be a positive integer.`);
    }
    
    const queryParams = new URLSearchParams({ agent_id: agentIdInt.toString() });
    const endpoint = `/incidents/${incidentIdInt}/assign?${queryParams.toString()}`;
    
    return await this.makeRequest(endpoint, {
      method: 'PUT',
    });
  }

  async deleteIncident(id) {
    return await this.makeRequest(`/incidents/${id}`, {
      method: 'DELETE',
    });
  }

  async uploadAttachment(incidentId, file) {
    const formData = new FormData();
    formData.append('file', file);

    return await this.makeRequest(`/incidents/${incidentId}/attachments`, {
      method: 'POST',
      body: formData,
      headers: {},
    });
  }

  async getAttachments(incidentId) {
    return await this.makeRequest(`/incidents/${incidentId}/attachments`, {
      method: 'GET',
    });
  }

  async downloadAttachment(incidentId, attachmentId) {
    const token = useAuthStore.getState().token;
    const url = `${this.baseURL}${API_VERSION}/incidents/${incidentId}/attachments/${attachmentId}/download`;
    
    const response = await fetch(url, {
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response;
  }

  async importIncidentsFromCsv(csvFile) {
    const formData = new FormData();
    formData.append('csv_file', csvFile);
    formData.append('import_type', 'incidents');

    return await this.makeRequest('/incidents/bulk-import', {
      method: 'POST',
      body: formData,
      headers: {},
    });
  }

  async getUsers(params = {}) {
    const queryParams = {
      skip: params.skip || 0,
      limit: params.limit || 50,
      ...params
    };
    const queryString = `?${new URLSearchParams(queryParams).toString()}`;
    
    return await this.makeRequest(`/admin/users/${queryString}`, {
      method: 'GET',
    });
  }

  async getAgents() {
    try {
      const queryParams = {
        role: 'agent',
        limit: 100
      };
      const queryString = `?${new URLSearchParams(queryParams).toString()}`;
      
      try {
        const response = await this.makeRequest(`/users/${queryString}`, {
          method: 'GET',
        });
        
        if (response && Array.isArray(response)) {
          const agents = response.filter(user => user.role === 'agent');
          return agents;
        } else if (response && response.data && Array.isArray(response.data)) {
          const agents = response.data.filter(user => user.role === 'agent');
          return agents;
        }
        
        return [];
        
      } catch (userEndpointError) {
        try {
          const adminQueryParams = {
            limit: 100
          };
          const adminQueryString = `?${new URLSearchParams(adminQueryParams).toString()}`;
          
          const adminResponse = await this.makeRequest(`/admin/users/${adminQueryString}`, {
            method: 'GET',
          });
          
          const allUsers = adminResponse.data || adminResponse || [];
          const agents = allUsers.filter(user => user.role === 'agent');
          
          return agents;
          
        } catch (adminEndpointError) {
          return [];
        }
      }
      
    } catch (error) {
      return [];
    }
  }

  async createUser(userData) {
    return await this.makeRequest('/admin/users/', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async updateUser(userId, userData) {
    return await this.makeRequest(`/admin/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  }

  async updateUserRole(userId, role) {
    const userIdInt = parseInt(userId, 10);
    
    if (isNaN(userIdInt)) {
      throw new Error(`Invalid user ID: ${userId}. Must be a valid integer.`);
    }
    
    const result = await this.makeRequest(`/admin/users/${userIdInt}/role`, {
      method: 'PUT',
      body: JSON.stringify({ new_role: role }),
    });
    
    return result;
  }

  async deleteUser(userId) {
    const result = await this.makeRequest(`/admin/users/${userId}`, {
      method: 'DELETE',
    });
    
    return result;
  }

  async getAuditLogs(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.append(key, value);
    });
    return await this.makeRequest(`/admin/audit/logs?${params}`, {
      method: 'GET',
    });
  }

  async getOperatorAuditLogs(filters = {}) {
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      
      const response = await this.makeRequest(`/operator/audit/my-actions?${params}`, {
        method: 'GET',
      });
      
      return {
        data: response.audit_logs || [],
        total: response.total_retrieved || 0,
        user_actions_only: true,
        actor: response.actor
      };
      
    } catch (error) {
      return { 
        data: [],
        total: 0,
        user_actions_only: true,
        message: 'Audit logs feature not available - operator audit endpoint not implemented'
      };
    }
  }

  getCurrentUser() {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload;
      }
    } catch (error) {
      return null;
    }
    return null;
  }

  async getNotifications(unreadOnly = false, limit = 20) {
    const params = new URLSearchParams();
    if (unreadOnly) params.append('unread_only', 'true');
    params.append('limit', limit.toString());
    
    return await this.makeRequest(`/notifications/?${params}`, {
      method: 'GET',
    });
  }

  async getUnreadNotificationCount() {
    try {
      const response = await this.makeRequest('/notifications/unread-count', {
        method: 'GET',
      });
      return response.count || 0;
    } catch (error) {
      return 0;
    }
  }

  async markNotificationAsRead(notificationId) {
    return await this.makeRequest(`/notifications/${notificationId}/read`, {
      method: 'PUT',
    });
  }

  async markAllNotificationsAsRead() {
    return await this.makeRequest('/notifications/mark-all-read', {
      method: 'PUT',
    });
  }

  async deleteNotification(notificationId) {
    return await this.makeRequest(`/notifications/${notificationId}`, {
      method: 'DELETE',
    });
  }
}

export const apiClient = new ApiClient();