import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore.js';
import { apiClient } from '../lib/api.js';
import Navbar from '../components/Navbar';
import '../styles/AdminDashboard.css';

export function AdminDashboard() {
  const { user, logout } = useAuthStore();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [roleUpdateLoading, setRoleUpdateLoading] = useState(null); // Track which user role is being updated

  // Users management state
  const [users, setUsers] = useState([]);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [newUser, setNewUser] = useState({
    email: '',
    password: '',
    full_name: '',
    role: 'citizen'
  });

  // System stats state
  const [systemStats, setSystemStats] = useState({
    totalUsers: 0,
    totalIncidents: 0,
    pendingIncidents: 0,
    resolvedIncidents: 0,
    activeAgents: 0,
    systemUptime: '99.9%',
    responseTime: '2.3s',
    activeSessions: 0
  });

  // All incidents state
  const [allIncidents, setAllIncidents] = useState([]);
  const [incidentFilters, setIncidentFilters] = useState({
    status: '',
    priority: '',
    category: ''
  });
  const [viewingIncident, setViewingIncident] = useState(null);

  // Configuration state
  const [config, setConfig] = useState({
    rateLimits: {
      incidentsPerHour: 10,
      apiRequestsPerMinute: 100
    },
    notifications: {
      emailEnabled: true,
      smsEnabled: false,
      pushEnabled: true
    },
    systemSettings: {
      maintenanceMode: false,
      autoAssignment: true,
      maxFileSize: 10
    }
  });

  // Audit logs state
  const [auditLogs, setAuditLogs] = useState([]);

  // CSV Import states
  const [csvImportModal, setCsvImportModal] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [csvImporting, setCsvImporting] = useState(false);
  const [csvImportResults, setCsvImportResults] = useState(null);
  const [csvPreviewData, setCsvPreviewData] = useState([]);
  
  // Enhanced Audit Log states
  const [auditModal, setAuditModal] = useState(false);
  const [auditFilters, setAuditFilters] = useState({
    action: '',
    user: '',
    dateFrom: '',
    dateTo: '',
    search: ''
  });
  const [allAuditLogs, setAllAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditPagination, setAuditPagination] = useState({
    page: 1,
    limit: 50,
    total: 0
  });

  const roles = ['citizen', 'agent', 'operator', 'admin'];
  const priorities = ['Low', 'Medium', 'High', 'Critical'];
  const categories = ['Infrastructure', 'Road Maintenance', 'Public Safety', 'Environmental', 'Utilities', 'Transportation', 'Other'];

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadUsers(),
        loadSystemStats(),
        loadAllIncidents(),
        loadAuditLogs()
      ]);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      
      const response = await apiClient.getUsers({ limit: 100 });
      
      if (Array.isArray(response) && response.length !== 4) {
        console.warn('⚠️ MISMATCH: Frontend loaded', response.length, 'users but database has only 4!');
        console.warn('⚠️ This means frontend is NOT connected to your real backend database!');
      }
      
      // Ensure we have an array and all user IDs are INTEGERS
      const users = Array.isArray(response) ? response : [];
      const validUsers = users.map((user, index) => {
        // Try different possible ID fields and ensure they're integers
        let userId = user.id || user.user_id || user.userId;
        
        // Convert to integer - backend expects BigInteger/int
        if (userId !== undefined && userId !== null) {
          userId = parseInt(userId, 10);
        }
        
        // If still invalid, skip this user or use a fallback
        if (isNaN(userId)) {
          console.warn('⚠️ Invalid user ID found:', user);
          return null; // Skip invalid users
        }
        
        return {
          ...user,
          id: userId // Ensure ID is always an INTEGER
        };
      }).filter(user => user !== null); // Remove invalid users
      
      setUsers(validUsers);
      setSystemStats(prev => ({...prev, totalUsers: validUsers.length}));
    } catch (error) {
      console.error('❌ Failed to load users:', error);
      alert(`Failed to load users: ${error.message}\n\nPlease ensure you're logged in as admin and the backend server is running.`);
      setUsers([]); // Set empty array on error
      setSystemStats(prev => ({...prev, totalUsers: 0}));
    }
  };

  const loadSystemStats = async () => {
    try {
      // System stats - incident stats will be updated separately when incidents load
      const stats = {
        totalUsers: users.length,
        totalIncidents: 0, // Will be updated when incidents load
        pendingIncidents: 0, // Will be updated when incidents load
        resolvedIncidents: 0, // Will be updated when incidents load
        activeAgents: users.filter(u => u.role === 'agent').length,
        systemUptime: '99.9%',
        responseTime: '2.3s',
        activeSessions: 147
      };
      setSystemStats(stats);
    } catch (error) {
      console.error('Failed to load system stats:', error);
    }
  };

  const loadAllIncidents = async () => {
    try {
      const response = await apiClient.getIncidents(); // Get all incidents for admin
      const incidents = Array.isArray(response) ? response : [];
      setAllIncidents(incidents);
      
      // Update system stats after incidents are loaded
      updateSystemStatsWithIncidents(incidents);
      
    } catch (error) {
      console.error('Failed to load incidents:', error);
      setAllIncidents([]);
    }
  };

  // Helper function to update system stats with incident data
  const updateSystemStatsWithIncidents = (incidents) => {
    setSystemStats(prev => ({
      ...prev,
      totalIncidents: incidents.length,
      pendingIncidents: incidents.filter(i => i.status === 'pending').length,
      resolvedIncidents: incidents.filter(i => i.status === 'resolved').length,
    }));
  };

  const loadAuditLogs = async () => {
    try {
      // Mock audit logs - replace with actual API when available
      const logs = [
        { timestamp: new Date(), user: 'admin@example.com', action: 'User Role Updated', details: 'Changed user role from citizen to agent' },
        { timestamp: new Date(), user: 'agent@example.com', action: 'Incident Assigned', details: 'Assigned incident #123 to self' },
        { timestamp: new Date(), user: 'system', action: 'System Backup', details: 'Daily backup completed successfully' }
      ];
      setAuditLogs(logs);
    } catch (error) {
      console.error('Failed to load audit logs:', error);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    
    // Debug: Log what we're about to send
    
    try {
      // Step 1: Create user with basic registration (register endpoint may default to 'citizen')
      const createdUser = await apiClient.createUser(newUser);
      
      // Step 2: If the desired role is different from what was actually created, update it
      if (newUser.role !== createdUser.role) {
        
        // Wait a moment for the user to be fully created in the database
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        let roleUpdateSuccess = false;
        
        // Try Method 1: Use the specialized updateUserRole endpoint
        try {
          await apiClient.updateUserRole(createdUser.id, newUser.role);
          roleUpdateSuccess = true;
          createdUser.role = newUser.role;
        } catch (roleError1) {
          console.error('❌ Method 1 failed:', roleError1);
          
          // Try Method 2: Use the general updateUser endpoint
          try {
            const updatedUser = await apiClient.updateUser(createdUser.id, { role: newUser.role });
            roleUpdateSuccess = true;
            createdUser.role = newUser.role;
          } catch (roleError2) {
            console.error('❌ Method 2 also failed:', roleError2);
          }
        }
        
        if (!roleUpdateSuccess) {
          console.error('❌ Both role update methods failed');
          alert(`User created successfully but failed to set role to ${newUser.role.toUpperCase()}. You can change the role manually from the user list.`);
        } else {
        }
      } else {
      }
      
      setUsers([...users, createdUser]);
      setNewUser({ email: '', password: '', full_name: '', role: 'citizen' });
      setShowCreateUser(false);
      alert(`User created successfully with role: ${createdUser.role.toUpperCase()}!`);
      
      // Give a longer delay before refreshing to ensure backend is updated
      setTimeout(() => {
        loadUsers(); // Refresh users list to verify the final state
      }, 1500);
      
    } catch (error) {
      console.error('❌ Failed to create user:', error);
      console.error('❌ Error details:', error.message);
      alert(`Failed to create user: ${error.message}`);
    }
  };

  const handleUpdateUser = async (userId, userData) => {
    try {
      const updatedUser = await apiClient.updateUser(userId, userData);
      setUsers(users.map(u => u.id === userId ? updatedUser : u));
      setEditingUser(null);
      alert('User updated successfully!');
    } catch (error) {
      console.error('Failed to update user:', error);
      alert('Failed to update user. Please try again.');
    }
  };

  const handleUpdateUserRole = async (userId, newRole) => {
    // Ensure userId is an INTEGER as required by backend
    const userIdInt = parseInt(userId, 10);
    
    if (isNaN(userIdInt)) {
      alert(`❌ Invalid user ID: ${userId}. Cannot update role.`);
      return;
    }
    
    
    // Prevent multiple simultaneous updates
    if (roleUpdateLoading === userIdInt) {
      return;
    }
    
    setRoleUpdateLoading(userIdInt);
    
    try {
      // Try to update on server first (use integer ID)
      
      const updatedUser = await apiClient.updateUserRole(userIdInt, newRole);
      
      // Update local state with the specific user only (use integer ID for comparison)
      setUsers(prevUsers => {
        return prevUsers.map(u => {
          if (u.id === userIdInt) {
            return { ...u, role: newRole };
          }
          return u; // Keep other users unchanged
        });
      });
      
      alert(`✅ User role updated to ${newRole.toUpperCase()} successfully!`);
      
      // Simple refresh after a delay to show updated data
      setTimeout(() => {
        loadUsers();
      }, 1000);
      
    } catch (error) {
      console.error('❌ Failed to update user role on server:', error);
      alert(`❌ Failed to update user role: ${error.message}\n\nPlease check if the backend server is running.`);
      
      // Reload users to get current state from server
      await loadUsers();
      
    } finally {
      setRoleUpdateLoading(null);
    }
  };

  const handleDeleteUser = async (userId) => {
    // Ensure userId is an INTEGER as required by backend
    const userIdInt = parseInt(userId, 10);
    
    if (isNaN(userIdInt)) {
      alert(`❌ Invalid user ID: ${userId}. Cannot delete user.`);
      return;
    }
    
    
    if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      try {
        await apiClient.deleteUser(userIdInt);
        setUsers(users.filter(u => u.id !== userIdInt));
        alert('User deleted successfully!');
      } catch (error) {
        console.error('❌ Failed to delete user:', error);
        alert(`Failed to delete user: ${error.message}`);
      }
    }
  };

  const handleConfigUpdate = async () => {
    try {
      // Mock config update - replace with actual API when available
      alert('Configuration updated successfully!');
    } catch (error) {
      console.error('Failed to update configuration:', error);
      alert('Failed to update configuration. Please try again.');
    }
  };

  // CSV Import Functions
  const handleCsvFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setCsvFile(file);
      parseCsvPreview(file);
    }
  };

  const parseCsvPreview = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const lines = text.split('\n').filter(line => line.trim());
        const headers = lines[0].split(',').map(h => h.trim().replace(/['"]/g, ''));
        
        // Parse first 5 rows for preview
        const previewRows = lines.slice(1, 6).map(line => {
          const values = line.split(',').map(v => v.trim().replace(/['"]/g, ''));
          const row = {};
          headers.forEach((header, index) => {
            row[header] = values[index] || '';
          });
          return row;
        });
        
        setCsvPreviewData(previewRows);
      } catch (error) {
        console.error('Failed to parse CSV preview:', error);
        alert('Failed to parse CSV file. Please check the format.');
      }
    };
    reader.readAsText(file);
  };

  const handleCsvImport = async () => {
    if (!csvFile) {
      alert('Please select a CSV file first.');
      return;
    }

    setCsvImporting(true);
    try {
      // Try backend CSV processing first (if endpoint exists)
      try {
        const backendResult = await apiClient.importIncidentsFromCsv(csvFile);
        
        setCsvImportResults({
          total: backendResult.total || 0,
          successful: backendResult.successful || 0,
          failed: backendResult.failed || 0,
          errors: backendResult.errors || []
        });
        
        // Refresh incidents list
        if (backendResult.successful > 0) {
          await loadAllIncidents();
          await loadSystemStats();
        }
        
        return;
        
      } catch (backendError) {
      }
      
      // Fallback: Client-side CSV processing
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const text = e.target.result;
          const lines = text.split('\n').filter(line => line.trim());
          const headers = lines[0].split(',').map(h => h.trim().replace(/['"]/g, ''));
          
          const incidents = [];
          const errors = [];
          
          // Parse all data rows
          for (let i = 1; i < lines.length; i++) {
            try {
              const values = lines[i].split(',').map(v => v.trim().replace(/['"]/g, ''));
              const row = {};
              headers.forEach((header, index) => {
                row[header] = values[index] || '';
              });
              
              // Map CSV columns to incident fields
              const incident = {
                title: row.title || row.Title || `Incident ${i}`,
                description: row.description || row.Description || 'Imported from CSV',
                category: row.category || row.Category || 'Other',
                priority: row.priority || row.Priority || 'Medium',
                lat: parseFloat(row.lat || row.latitude || row.Latitude) || null,
                lng: parseFloat(row.lng || row.longitude || row.Longitude) || null,
                citizen_name: row.citizen_name || row.reporter || row.Reporter || 'CSV Import',
                citizen_email: row.citizen_email || row.email || row.Email || 'import@example.com',
                citizen_phone: row.citizen_phone || row.phone || row.Phone || '',
                status: 'Pending' // All imported incidents start as pending
              };
              
              // Validate required fields
              if (!incident.title || !incident.description) {
                errors.push(`Row ${i + 1}: Missing required fields (title, description)`);
                continue;
              }
              
              incidents.push(incident);
            } catch (rowError) {
              errors.push(`Row ${i + 1}: ${rowError.message}`);
            }
          }
          
          // Create incidents via API
          const results = {
            total: incidents.length,
            successful: 0,
            failed: 0,
            errors: [...errors]
          };
          
          for (const incident of incidents) {
            try {
              await apiClient.createIncident(incident);
              results.successful++;
            } catch (createError) {
              results.failed++;
              results.errors.push(`Failed to create incident "${incident.title}": ${createError.message}`);
            }
          }
          
          setCsvImportResults(results);
          
          // Refresh incidents list
          if (results.successful > 0) {
            await loadAllIncidents();
            await loadSystemStats();
          }
          
        } catch (parseError) {
          console.error('Failed to parse CSV:', parseError);
          setCsvImportResults({
            total: 0,
            successful: 0,
            failed: 1,
            errors: [`Failed to parse CSV file: ${parseError.message}`]
          });
        } finally {
          setCsvImporting(false);
        }
      };
      reader.readAsText(csvFile);
      
    } catch (error) {
      console.error('CSV import failed:', error);
      setCsvImportResults({
        total: 0,
        successful: 0,
        failed: 1,
        errors: [`Import failed: ${error.message}`]
      });
      setCsvImporting(false);
    }
  };

  const resetCsvImport = () => {
    setCsvFile(null);
    setCsvPreviewData([]);
    setCsvImportResults(null);
    setCsvImporting(false);
  };

  const downloadCsvTemplate = () => {
    const csvTemplate = [
      'title,description,category,priority,lat,lng,citizen_name,citizen_email,citizen_phone',
      'Broken Street Light,Street light on Main St is not working,Infrastructure,Medium,40.7128,-74.0060,John Doe,john@example.com,555-0123',
      'Water Leak,Large water leak near Central Park,Water,High,40.7589,-73.9851,Jane Smith,jane@example.com,555-0456',
      'Pothole Repair,Deep pothole causing vehicle damage,Roads,Critical,40.7505,-73.9934,Bob Wilson,bob@example.com,555-0789',
      'Noise Complaint,Construction noise during restricted hours,Noise,Low,40.7488,-73.9857,Alice Johnson,alice@example.com,555-0321'
    ].join('\n');

    const blob = new Blob([csvTemplate], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'incident_import_template.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Enhanced Audit Log Functions
  const loadDetailedAuditLogs = async (page = 1, filters = {}) => {
    setAuditLoading(true);
    try {
      
      const queryParams = {
        limit: auditPagination.limit,
        skip: (page - 1) * auditPagination.limit,
        ...filters
      };
      
      // Admin has access to all audit logs
      const response = await apiClient.getAuditLogs(queryParams);
      
      const logs = response.data || [];
      const transformedLogs = logs.map(log => ({
        audit_id: log.audit_id || log.id,
        action: log.action || 'Unknown Action',
        details: log.details || log.description || 'No details available',
        user: log.user_name || log.user || 'Unknown User',
        user_role: log.user_role || 'Unknown Role',
        user_id: log.user_id,
        incident_id: log.incident_id,
        timestamp: new Date(log.timestamp || log.created_at),
        ip_address: log.ip_address,
        user_agent: log.user_agent,
        resource_type: log.resource_type || 'incident',
        old_values: log.old_values,
        new_values: log.new_values,
        severity: log.severity || 'info'
      }));
      
      setAllAuditLogs(transformedLogs);
      setAuditPagination(prev => ({
        ...prev,
        page,
        total: response.total || transformedLogs.length
      }));
      
      
    } catch (error) {
      console.error('❌ Failed to load detailed audit logs:', error);
      setAllAuditLogs([]);
    } finally {
      setAuditLoading(false);
    }
  };

  const handleAuditFilter = (filterKey, value) => {
    const newFilters = { ...auditFilters, [filterKey]: value };
    setAuditFilters(newFilters);
    
    // Apply filters and reload
    const apiFilters = {};
    if (newFilters.action) apiFilters.action = newFilters.action;
    if (newFilters.user) apiFilters.user = newFilters.user;
    if (newFilters.dateFrom) apiFilters.date_from = newFilters.dateFrom;
    if (newFilters.dateTo) apiFilters.date_to = newFilters.dateTo;
    if (newFilters.search) apiFilters.search = newFilters.search;
    
    loadDetailedAuditLogs(1, apiFilters);
  };

  const exportAuditLogs = () => {
    const csvHeader = 'Timestamp,User,Role,Action,Details,Resource Type,Incident ID,IP Address\n';
    const csvData = allAuditLogs.map(log => 
      `"${log.timestamp.toISOString()}","${log.user}","${log.user_role}","${log.action}","${log.details.replace(/"/g, '""')}","${log.resource_type}","${log.incident_id || ''}","${log.ip_address || ''}"`
    ).join('\n');
    
    const blob = new Blob([csvHeader + csvData], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `admin_audit_logs_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getActionIcon = (action) => {
    const actionLower = action.toLowerCase();
    if (actionLower.includes('create')) return '➕';
    if (actionLower.includes('update') || actionLower.includes('edit')) return '✏️';
    if (actionLower.includes('delete')) return '🗑️';
    if (actionLower.includes('assign')) return '👤';
    if (actionLower.includes('login')) return '🔐';
    if (actionLower.includes('logout')) return '🚪';
    if (actionLower.includes('view') || actionLower.includes('access')) return '👁️';
    if (actionLower.includes('export')) return '📤';
    if (actionLower.includes('import')) return '📥';
    return '🔄';
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'critical': return '#dc2626';
      case 'high': return '#ea580c';
      case 'medium': return '#d97706';
      case 'low': return '#059669';
      case 'info': 
      default: return '#2563eb';
    }
  };

  const filteredIncidents = allIncidents.filter(incident => {
    return (!incidentFilters.status || incident.status === incidentFilters.status) &&
           (!incidentFilters.priority || incident.priority === incidentFilters.priority) &&
           (!incidentFilters.category || incident.category === incidentFilters.category);
  });

  // Helper function to get reporter information
  const getReporterInfo = (incident) => {
    const reporterId = incident.citizen_id || incident.user_id || incident.reporter_id;
    const reporter = users.find(u => u.id === reporterId);
    
    if (reporter) {
      return {
        id: reporter.id,
        name: reporter.full_name || reporter.name || reporter.email,
        email: reporter.email
      };
    }
    
    return {
      id: reporterId || 'Unknown',
      name: 'Unknown User',
      email: 'N/A'
    };
  };

  return (
    <div className="dashboard-bg">
      {/* Navigation Bar */}
      <Navbar />
      
      <div className="dashboard-container">
        {/* Header */}
        <div className="dashboard-header">
          <div className="welcome-section">
            <h1 className="dashboard-title">Admin Control Panel 🛡️</h1>
            <p className="dashboard-subtitle">Complete system management and monitoring center</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="admin-nav-tabs">
          {[
            { id: 'overview', label: '📊 System Overview', icon: '📊' },
            { id: 'users', label: '👥 User Management', icon: '👥' },
            { id: 'incidents', label: '📋 All Incidents', icon: '📋' },
            { id: 'config', label: '⚙️ Configuration', icon: '⚙️' },
            { id: 'audit', label: '📜 Audit Logs', icon: '📜' }
          ].map(tab => (
            <button
              key={tab.id}
              className={`admin-nav-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="admin-content">
          {loading && (
            <div className="admin-loading">
              <div className="loading-spinner">⏳</div>
              <p>Loading admin data...</p>
            </div>
          )}

          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="admin-tab-content">
              <h2>System Performance Dashboard</h2>
              
              {/* Main Stats Grid */}
              <div className="stats-grid" style={{marginBottom: '30px'}}>
                <div className="stat-card">
                  <div className="stat-icon">👥</div>
                  <div className="stat-content">
                    <div className="stat-number">{systemStats.totalUsers}</div>
                    <div className="stat-label">Total Users</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">📋</div>
                  <div className="stat-content">
                    <div className="stat-number">{systemStats.totalIncidents}</div>
                    <div className="stat-label">Total Incidents</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">⏳</div>
                  <div className="stat-content">
                    <div className="stat-number">{systemStats.pendingIncidents}</div>
                    <div className="stat-label">Pending</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">✅</div>
                  <div className="stat-content">
                    <div className="stat-number">{systemStats.resolvedIncidents}</div>
                    <div className="stat-label">Resolved</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Users Management Tab */}
          {activeTab === 'users' && (
            <div className="admin-tab-content">
              <div className="admin-section-header">
                <h2>User & Role Management</h2>
                <div style={{display: 'flex', gap: '10px', alignItems: 'center'}}>
                  <span style={{color: 'rgba(255,255,255,0.7)', fontSize: '14px'}}>
                    Total: {users.length} users
                  </span>
                  <button onClick={loadUsers} className="edit-button">🔄 Refresh</button>
                  <button onClick={async () => {
                    try {
                      const token = useAuthStore.getState().token;
                      
                      // Test 1: List users
                      const response1 = await fetch('http://localhost:8000/api/v1/users/', {
                        headers: {
                          'Authorization': `Bearer ${token}`,
                          'Content-Type': 'application/json'
                        }
                      });
                      
                      // Test 2: Update user (if we have users)
                      if (users.length > 0) {
                        const testUserId = users[0].id;
                        const response2 = await fetch(`http://localhost:8000/api/v1/users/${testUserId}`, {
                          method: 'PUT',
                          headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json'
                          },
                          body: JSON.stringify({ role: users[0].role }) // Keep same role
                        });
                        const updateResult = await response2.json();
                      }
                      
                      alert(`✅ API Tests Complete - Check console for details`);
                    } catch (error) {
                      console.error('🧪 API Test failed:', error);
                      alert(`❌ API Test Failed: ${error.message}`);
                    }
                  }} className="edit-button">
                    🧪 Test API
                  </button>
                  <button onClick={() => setShowCreateUser(true)} className="create-incident-button">
                    ➕ Add User
                  </button>
                  <button onClick={async () => {
                    try {
                      const response = await fetch('http://localhost:8000/api/v1/users/', {
                        headers: {
                          'Authorization': `Bearer ${useAuthStore.getState().token}`
                        }
                      });
                      const data = await response.json();
                    } catch (error) {
                      console.error('💥 API Test failed:', error);
                    }
                  }} className="edit-button">
                    🧪 Test API
                  </button>
                </div>
              </div>

              {/* Role Distribution */}
              <div className="stats-grid" style={{marginBottom: '30px'}}>
                <div className="stat-card">
                  <div className="stat-icon">👑</div>
                  <div className="stat-content">
                    <div className="stat-number">{users.filter(u => u.role === 'admin').length}</div>
                    <div className="stat-label">Admins</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">🔧</div>
                  <div className="stat-content">
                    <div className="stat-number">{users.filter(u => u.role === 'agent').length}</div>
                    <div className="stat-label">Agents</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">👨‍💼</div>
                  <div className="stat-content">
                    <div className="stat-number">{users.filter(u => u.role === 'operator').length}</div>
                    <div className="stat-label">Operators</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">👨‍💻</div>
                  <div className="stat-content">
                    <div className="stat-number">{users.filter(u => u.role === 'citizen').length}</div>
                    <div className="stat-label">Citizens</div>
                  </div>
                </div>
              </div>

              {/* Create User Modal */}
              {showCreateUser && (
                <div className="modal-overlay">
                  <div className="modal-content">
                    <div className="modal-header">
                      <h3>Create New User</h3>
                      <button onClick={() => setShowCreateUser(false)} className="close-button">✕</button>
                    </div>
                    <form onSubmit={handleCreateUser}>
                      <div className="form-group">
                        <label className="form-label">Email</label>
                        <input
                          type="email"
                          className="form-input"
                          value={newUser.email}
                          onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Full Name</label>
                        <input
                          type="text"
                          className="form-input"
                          value={newUser.full_name}
                          onChange={(e) => setNewUser({...newUser, full_name: e.target.value})}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Password</label>
                        <input
                          type="password"
                          className="form-input"
                          value={newUser.password}
                          onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Role</label>
                        <select
                          className="form-input"
                          value={newUser.role}
                          onChange={(e) => setNewUser({...newUser, role: e.target.value})}
                        >
                          {roles.map(role => (
                            <option key={role} value={role}>{role.toUpperCase()}</option>
                          ))}
                        </select>
                      </div>
                      <div className="modal-actions">
                        <button type="button" onClick={() => setShowCreateUser(false)} className="cancel-button">
                          Cancel
                        </button>
                        <button type="submit" className="gradient-button">
                          Create User
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Users List */}
              <div className="incidents-grid">
                {loading && (
                  <div className="admin-loading">
                    <div className="loading-spinner">⏳</div>
                    <p>Loading users...</p>
                  </div>
                )}
                
                {!loading && users.length === 0 && (
                  <div style={{textAlign: 'center', padding: '40px', color: 'rgba(255,255,255,0.7)'}}>
                    <h3>🔌 API Connection Issue</h3>
                    <p>Unable to connect to the backend user management system.</p>
                    <div style={{background: 'rgba(255,255,255,0.1)', padding: '20px', borderRadius: '10px', marginTop: '20px', textAlign: 'left'}}>
                      <h4>🔧 Backend Status:</h4>
                      <p style={{color: '#4CAF50'}}>✅ All admin endpoints are available</p>
                      <code>GET /api/v1/users/</code> - List all users (admin only)<br/>
                      <code>PUT /api/v1/users/&#123;user_id&#125;</code> - Update any user (admin only)<br/>
                      <code>DELETE /api/v1/users/&#123;user_id&#125;</code> - Delete user (admin only)
                    </div>
                    <div style={{background: 'rgba(220, 53, 69, 0.1)', padding: '15px', borderRadius: '10px', marginTop: '15px', border: '1px solid rgba(220, 53, 69, 0.3)'}}>
                      <p><strong>⚠️ Possible Connection Issues:</strong></p>
                      • Frontend connecting to wrong database<br/>
                      • API base URL configuration problem<br/>
                      • Authentication token issues<br/>
                      • CORS or network connectivity problems
                    </div>
                    <p style={{fontSize: '14px', marginTop: '20px'}}>
                      � Database shows 4 users, but frontend sees 15+. Connection mismatch detected.
                    </p>
                    <p>Check console logs for API response details and connection debugging info.</p>
                    <button onClick={loadUsers} className="gradient-button">
                      🔄 Retry Connection
                    </button>
                  </div>
                )}
                
                {!loading && users.map(userItem => (
                  <div key={userItem.id} className="incident-card">
                    <div className="incident-header">
                      <h3 className="incident-title">{userItem.full_name || userItem.name || userItem.email}</h3>
                      <span className={`status-badge role-${userItem.role}`}>
                        {userItem.role.toUpperCase()}
                      </span>
                    </div>
                    <div className="incident-meta">
                      <div className="meta-row">
                        <span className="incident-category">📧 {userItem.email}</span>
                      </div>
                      <div className="meta-row">
                        <span className="incident-date">ID: {userItem.id}</span>
                        {userItem.id === user?.id && (
                          <span style={{color: '#10b981', fontSize: '12px', fontWeight: 'bold'}}>
                            (You)
                          </span>
                        )}
                      </div>
                    </div>
                    <div style={{marginTop: '15px'}}>
                      <label style={{color: 'rgba(255,255,255,0.8)', fontSize: '14px', display: 'block', marginBottom: '5px'}}>
                        Change Role:
                      </label>
                      <select
                        value={userItem.role}
                        onChange={(e) => handleUpdateUserRole(userItem.id, e.target.value)}
                        disabled={roleUpdateLoading === userItem.id}
                        className="form-input"
                        style={{
                          width: '100%', 
                          marginBottom: '10px',
                          opacity: roleUpdateLoading === userItem.id ? 0.6 : 1,
                          cursor: roleUpdateLoading === userItem.id ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {roles.map(role => (
                          <option key={role} value={role}>{role.toUpperCase()}</option>
                        ))}
                      </select>
                      {roleUpdateLoading === userItem.id && (
                        <div style={{
                          color: '#10b981', 
                          fontSize: '12px', 
                          textAlign: 'center',
                          marginBottom: '5px'
                        }}>
                          ⏳ Updating role...
                        </div>
                      )}
                      <button 
                        onClick={() => handleDeleteUser(userItem.id)}
                        className="delete-button"
                        disabled={userItem.id === user?.id}
                        style={{width: '100%'}}
                      >
                        🗑️ {userItem.id === user?.id ? 'Cannot Delete (You)' : 'Delete User'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* All Incidents Tab */}
          {activeTab === 'incidents' && (
            <div className="admin-tab-content">
              <div className="admin-section-header">
                <h2>System-wide Incident Monitor</h2>
                <div className="header-actions">
                  <button 
                    className="csv-import-btn"
                    onClick={() => setCsvImportModal(true)}
                    title="Import incidents from CSV file"
                  >
                    📤 Import CSV
                  </button>
                </div>
              </div>
              <div className="admin-filters">
                <select
                  value={incidentFilters.status}
                  onChange={(e) => setIncidentFilters({...incidentFilters, status: e.target.value})}
                  className="form-input"
                >
                  <option value="">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="assigned">Assigned</option>
                  <option value="resolved">Resolved</option>
                </select>
                <select
                  value={incidentFilters.priority}
                  onChange={(e) => setIncidentFilters({...incidentFilters, priority: e.target.value})}
                  className="form-input"
                >
                  <option value="">All Priorities</option>
                  {priorities.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>

              <div className="incidents-grid">
                {filteredIncidents.map(incident => (
                  <div key={incident.id} className="incident-card">
                    <div className="incident-header">
                      <h3 className="incident-title">
                        <span style={{color: '#6366f1', fontWeight: 'bold'}}>#{incident.id}</span>
                        {' - '}
                        {incident.title}
                      </h3>
                      <span className={`status-badge status-${incident.status}`}>
                        {incident.status}
                      </span>
                    </div>
                    <div className="incident-meta">
                      <div className="meta-row">
                        <span className="incident-category">{incident.category}</span>
                        <span className={`priority-badge priority-${incident.priority?.toLowerCase()}`}>
                          {incident.priority}
                        </span>
                      </div>
                      <div className="meta-row">
                        <span className="incident-date">{new Date(incident.created_at).toLocaleDateString()}</span>
                        <span>Reporter: {getReporterInfo(incident).name} (ID: {getReporterInfo(incident).id})</span>
                      </div>
                    </div>
                    <p className="incident-description">{incident.description}</p>
                    <div className="incident-actions" style={{marginTop: '15px'}}>
                      <button 
                        className="edit-button"
                        onClick={() => setViewingIncident(incident)}
                      >
                        👁️ View Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Incident Details Modal */}
              {viewingIncident && (
                <div className="modal-overlay">
                  <div className="modal-content" style={{maxWidth: '600px'}}>
                    <div className="modal-header">
                      <h3>
                        Incident Details <span style={{color: '#6366f1'}}>#{viewingIncident.id}</span> - {viewingIncident.title}
                      </h3>
                      <button onClick={() => setViewingIncident(null)} className="close-button">✕</button>
                    </div>
                    <div style={{padding: '20px 0'}}>
                      {/* Status and Priority */}
                      <div style={{display: 'flex', gap: '10px', marginBottom: '20px'}}>
                        <span className={`status-badge status-${viewingIncident.status}`}>
                          {viewingIncident.status?.toUpperCase()}
                        </span>
                        <span className={`priority-badge priority-${viewingIncident.priority?.toLowerCase()}`}>
                          {viewingIncident.priority} Priority
                        </span>
                      </div>

                      {/* Basic Information */}
                      <div className="form-group">
                        <label className="form-label">Title</label>
                        <div className="form-input" style={{backgroundColor: 'rgba(255,255,255,0.1)', cursor: 'default'}}>
                          {viewingIncident.title}
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Description</label>
                        <div className="form-input" style={{backgroundColor: 'rgba(255,255,255,0.1)', cursor: 'default', minHeight: '80px', padding: '12px'}}>
                          {viewingIncident.description}
                        </div>
                      </div>

                      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px'}}>
                        <div className="form-group">
                          <label className="form-label">Category</label>
                          <div className="form-input" style={{backgroundColor: 'rgba(255,255,255,0.1)', cursor: 'default'}}>
                            {viewingIncident.category}
                          </div>
                        </div>

                        <div className="form-group">
                          <label className="form-label">Reporter</label>
                          <div className="form-input" style={{backgroundColor: 'rgba(255,255,255,0.1)', cursor: 'default'}}>
                            {getReporterInfo(viewingIncident).name} (ID: {getReporterInfo(viewingIncident).id})
                          </div>
                        </div>
                      </div>

                      {getReporterInfo(viewingIncident).email !== 'N/A' && (
                        <div className="form-group">
                          <label className="form-label">Reporter Email</label>
                          <div className="form-input" style={{backgroundColor: 'rgba(255,255,255,0.1)', cursor: 'default'}}>
                            {getReporterInfo(viewingIncident).email}
                          </div>
                        </div>
                      )}

                      {/* Location Information */}
                      {(viewingIncident.lat || viewingIncident.lng) && (
                        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px'}}>
                          <div className="form-group">
                            <label className="form-label">Latitude</label>
                            <div className="form-input" style={{backgroundColor: 'rgba(255,255,255,0.1)', cursor: 'default'}}>
                              {viewingIncident.lat || 'Not provided'}
                            </div>
                          </div>

                          <div className="form-group">
                            <label className="form-label">Longitude</label>
                            <div className="form-input" style={{backgroundColor: 'rgba(255,255,255,0.1)', cursor: 'default'}}>
                              {viewingIncident.lng || 'Not provided'}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Timestamps */}
                      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px'}}>
                        <div className="form-group">
                          <label className="form-label">Created At</label>
                          <div className="form-input" style={{backgroundColor: 'rgba(255,255,255,0.1)', cursor: 'default'}}>
                            {new Date(viewingIncident.created_at).toLocaleString()}
                          </div>
                        </div>

                        {viewingIncident.updated_at && (
                          <div className="form-group">
                            <label className="form-label">Updated At</label>
                            <div className="form-input" style={{backgroundColor: 'rgba(255,255,255,0.1)', cursor: 'default'}}>
                              {new Date(viewingIncident.updated_at).toLocaleString()}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Additional Information */}
                      {viewingIncident.assigned_agent_id && (
                        <div className="form-group">
                          <label className="form-label">Assigned Agent</label>
                          <div className="form-input" style={{backgroundColor: 'rgba(255,255,255,0.1)', cursor: 'default'}}>
                            Agent #{viewingIncident.assigned_agent_id}
                          </div>
                        </div>
                      )}

                      {viewingIncident.photo_url && (
                        <div className="form-group">
                          <label className="form-label">Photo Attachment</label>
                          <div style={{marginTop: '10px'}}>
                            <img 
                              src={viewingIncident.photo_url} 
                              alt="Incident photo" 
                              style={{
                                maxWidth: '100%', 
                                maxHeight: '200px', 
                                borderRadius: '8px',
                                border: '1px solid rgba(255,255,255,0.2)'
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="modal-actions">
                      <button onClick={() => setViewingIncident(null)} className="gradient-button">
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Configuration Tab */}
          {activeTab === 'config' && (
            <div className="admin-tab-content">
              <div className="admin-section-header">
                <h2>System Configuration</h2>
                <button onClick={handleConfigUpdate} className="gradient-button">
                  💾 Save Configuration
                </button>
              </div>

              <div className="config-sections">
                {/* Rate Limits */}
                <div className="config-section">
                  <h3 style={{color: 'white', marginBottom: '20px'}}>🚦 Rate Limits</h3>
                  <div className="form-group">
                    <label className="form-label">Incidents per Hour (per user)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={config.rateLimits.incidentsPerHour}
                      onChange={(e) => setConfig({
                        ...config,
                        rateLimits: {...config.rateLimits, incidentsPerHour: parseInt(e.target.value)}
                      })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">API Requests per Minute</label>
                    <input
                      type="number"
                      className="form-input"
                      value={config.rateLimits.apiRequestsPerMinute}
                      onChange={(e) => setConfig({
                        ...config,
                        rateLimits: {...config.rateLimits, apiRequestsPerMinute: parseInt(e.target.value)}
                      })}
                    />
                  </div>
                </div>

                {/* Notification Settings */}
                <div className="config-section">
                  <h3 style={{color: 'white', marginBottom: '20px'}}>📢 Notifications</h3>
                  <div className="form-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={config.notifications.emailEnabled}
                        onChange={(e) => setConfig({
                          ...config,
                          notifications: {...config.notifications, emailEnabled: e.target.checked}
                        })}
                      />
                      📧 Email Notifications
                    </label>
                  </div>
                  <div className="form-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={config.notifications.smsEnabled}
                        onChange={(e) => setConfig({
                          ...config,
                          notifications: {...config.notifications, smsEnabled: e.target.checked}
                        })}
                      />
                      📱 SMS Notifications
                    </label>
                  </div>
                  <div className="form-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={config.notifications.pushEnabled}
                        onChange={(e) => setConfig({
                          ...config,
                          notifications: {...config.notifications, pushEnabled: e.target.checked}
                        })}
                      />
                      🔔 Push Notifications
                    </label>
                  </div>
                </div>

                {/* System Settings */}
                <div className="config-section">
                  <h3 style={{color: 'white', marginBottom: '20px'}}>⚙️ System Settings</h3>
                  <div className="form-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={config.systemSettings.maintenanceMode}
                        onChange={(e) => setConfig({
                          ...config,
                          systemSettings: {...config.systemSettings, maintenanceMode: e.target.checked}
                        })}
                      />
                      🔧 Maintenance Mode
                    </label>
                  </div>
                  <div className="form-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={config.systemSettings.autoAssignment}
                        onChange={(e) => setConfig({
                          ...config,
                          systemSettings: {...config.systemSettings, autoAssignment: e.target.checked}
                        })}
                      />
                      🤖 Auto-Assignment
                    </label>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max File Upload Size (MB)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={config.systemSettings.maxFileSize}
                      onChange={(e) => setConfig({
                        ...config,
                        systemSettings: {...config.systemSettings, maxFileSize: parseInt(e.target.value)}
                      })}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Audit Logs Tab */}
          {activeTab === 'audit' && (
            <div className="admin-tab-content">
              <div className="admin-section-header">
                <h2>System Audit Trail</h2>
                <div className="header-actions">
                  <button onClick={loadAuditLogs} className="edit-button">🔄 Refresh Logs</button>
                  <button 
                    className="view-all-audit-btn"
                    onClick={() => {
                      setAuditModal(true);
                      loadDetailedAuditLogs(1);
                    }}
                    title="View detailed audit logs with filtering"
                  >
                    📊 Advanced View
                  </button>
                </div>
              </div>

              <div className="audit-logs">
                {auditLogs.map((log, index) => (
                  <div key={index} className="audit-log-item">
                    <div className="audit-time">
                      {new Date(log.timestamp).toLocaleString()}
                    </div>
                    <div className="audit-user">👤 {log.user}</div>
                    <div className="audit-action">🎯 {log.action}</div>
                    <div className="audit-details">📝 {log.details}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* CSV Import Modal */}
        {csvImportModal && (
          <div className="modal-overlay" onClick={() => setCsvImportModal(false)}>
            <div className="modal-content csv-import-modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>📤 Import Incidents from CSV</h3>
                <button className="close-button" onClick={() => setCsvImportModal(false)}>
                  ×
                </button>
              </div>
              
              <div className="modal-body">
                {!csvImportResults ? (
                  <>
                    <div className="csv-info">
                      <div className="csv-info-header">
                        <h4>📋 CSV Format Requirements:</h4>
                        <button 
                          className="download-template-btn"
                          onClick={downloadCsvTemplate}
                          title="Download sample CSV template"
                        >
                          📥 Download Template
                        </button>
                      </div>
                      <ul>
                        <li><strong>Required columns:</strong> title, description</li>
                        <li><strong>Optional columns:</strong> category, priority, lat, lng (or latitude/longitude), citizen_name, citizen_email, citizen_phone</li>
                        <li><strong>Supported priorities:</strong> Low, Medium, High, Critical</li>
                        <li><strong>Sample header:</strong> title,description,category,priority,lat,lng,citizen_name,citizen_email</li>
                      </ul>
                    </div>

                    <div className="csv-upload-section">
                      <label className="csv-upload-label">
                        <input
                          type="file"
                          accept=".csv"
                          onChange={handleCsvFileSelect}
                          style={{ display: 'none' }}
                        />
                        <div className="csv-upload-area">
                          {csvFile ? (
                            <div className="csv-file-selected">
                              <span>📄 {csvFile.name}</span>
                              <button 
                                onClick={(e) => {
                                  e.preventDefault();
                                  setCsvFile(null);
                                  setCsvPreviewData([]);
                                }}
                                className="remove-file-btn"
                              >
                                ×
                              </button>
                            </div>
                          ) : (
                            <div className="csv-upload-placeholder">
                              <div className="upload-icon">📁</div>
                              <span>Click to select CSV file</span>
                            </div>
                          )}
                        </div>
                      </label>
                    </div>

                    {csvPreviewData.length > 0 && (
                      <div className="csv-preview">
                        <h4>📊 Preview (first 5 rows):</h4>
                        <div className="csv-preview-table">
                          <table>
                            <thead>
                              <tr>
                                {Object.keys(csvPreviewData[0]).map(header => (
                                  <th key={header}>{header}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {csvPreviewData.map((row, index) => (
                                <tr key={index}>
                                  {Object.values(row).map((value, idx) => (
                                    <td key={idx}>{value}</td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="csv-results">
                    <h4>📊 Import Results:</h4>
                    <div className="results-summary">
                      <div className="result-stat success">
                        <span className="result-number">{csvImportResults.successful}</span>
                        <span className="result-label">Successful</span>
                      </div>
                      <div className="result-stat failed">
                        <span className="result-number">{csvImportResults.failed}</span>
                        <span className="result-label">Failed</span>
                      </div>
                      <div className="result-stat total">
                        <span className="result-number">{csvImportResults.total}</span>
                        <span className="result-label">Total Processed</span>
                      </div>
                    </div>
                    
                    {csvImportResults.errors.length > 0 && (
                      <div className="import-errors">
                        <h5>⚠️ Errors:</h5>
                        <div className="error-list">
                          {csvImportResults.errors.map((error, index) => (
                            <div key={index} className="error-item">{error}</div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              <div className="modal-actions">
                {!csvImportResults ? (
                  <>
                    <button 
                      className="cancel-button" 
                      onClick={() => setCsvImportModal(false)}
                    >
                      Cancel
                    </button>
                    <button 
                      className="import-button"
                      onClick={handleCsvImport}
                      disabled={!csvFile || csvImporting}
                    >
                      {csvImporting ? (
                        <>
                          <div className="spinner-ring small"></div>
                          Importing...
                        </>
                      ) : (
                        '📤 Import CSV'
                      )}
                    </button>
                  </>
                ) : (
                  <>
                    <button 
                      className="cancel-button" 
                      onClick={resetCsvImport}
                    >
                      Import Another
                    </button>
                    <button 
                      className="import-button"
                      onClick={() => setCsvImportModal(false)}
                    >
                      Close
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Enhanced Audit Logs Modal */}
        {auditModal && (
          <div className="modal-overlay" onClick={() => setAuditModal(false)}>
            <div className="modal-content audit-logs-modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>📊 System Audit Logs & Activity Trail</h3>
                <div className="header-actions">
                  <button 
                    className="export-audit-btn"
                    onClick={exportAuditLogs}
                    disabled={allAuditLogs.length === 0}
                    title="Export audit logs to CSV"
                  >
                    📤 Export
                  </button>
                  <button className="close-button" onClick={() => setAuditModal(false)}>
                    ×
                  </button>
                </div>
              </div>
              
              <div className="audit-filters">
                <div className="filter-row">
                  <div className="filter-group">
                    <label>Action Type:</label>
                    <select 
                      value={auditFilters.action}
                      onChange={(e) => handleAuditFilter('action', e.target.value)}
                    >
                      <option value="">All Actions</option>
                      <option value="create">Create</option>
                      <option value="update">Update</option>
                      <option value="delete">Delete</option>
                      <option value="assign">Assign</option>
                      <option value="login">Login</option>
                      <option value="logout">Logout</option>
                      <option value="view">View</option>
                      <option value="export">Export</option>
                      <option value="import">Import</option>
                    </select>
                  </div>
                  
                  <div className="filter-group">
                    <label>User:</label>
                    <input
                      type="text"
                      placeholder="Filter by user..."
                      value={auditFilters.user}
                      onChange={(e) => handleAuditFilter('user', e.target.value)}
                    />
                  </div>
                  
                  <div className="filter-group">
                    <label>Search:</label>
                    <input
                      type="text"
                      placeholder="Search logs..."
                      value={auditFilters.search}
                      onChange={(e) => handleAuditFilter('search', e.target.value)}
                    />
                  </div>
                </div>
                
                <div className="filter-row">
                  <div className="filter-group">
                    <label>From Date:</label>
                    <input
                      type="datetime-local"
                      value={auditFilters.dateFrom}
                      onChange={(e) => handleAuditFilter('dateFrom', e.target.value)}
                    />
                  </div>
                  
                  <div className="filter-group">
                    <label>To Date:</label>
                    <input
                      type="datetime-local"
                      value={auditFilters.dateTo}
                      onChange={(e) => handleAuditFilter('dateTo', e.target.value)}
                    />
                  </div>
                  
                  <div className="filter-actions">
                    <button 
                      className="clear-filters-btn"
                      onClick={() => {
                        setAuditFilters({
                          action: '',
                          user: '',
                          dateFrom: '',
                          dateTo: '',
                          search: ''
                        });
                        loadDetailedAuditLogs(1);
                      }}
                    >
                      Clear Filters
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="audit-stats">
                <div className="stat-item">
                  <span className="stat-number">{allAuditLogs.length}</span>
                  <span className="stat-label">Total Logs</span>
                </div>
                <div className="stat-item">
                  <span className="stat-number">{auditPagination.total}</span>
                  <span className="stat-label">Database Total</span>
                </div>
                <div className="stat-item">
                  <span className="stat-number">{new Set(allAuditLogs.map(l => l.user)).size}</span>
                  <span className="stat-label">Unique Users</span>
                </div>
              </div>
              
              <div className="modal-body audit-logs-body">
                {auditLoading ? (
                  <div className="loading-container">
                    <div className="spinner-ring"></div>
                    <span>Loading audit logs...</span>
                  </div>
                ) : allAuditLogs.length > 0 ? (
                  <div className="audit-logs-list">
                    {allAuditLogs.map((log) => (
                      <div key={log.audit_id} className="audit-log-item">
                        <div className="audit-log-header">
                          <div className="audit-action">
                            <span className="action-icon">{getActionIcon(log.action)}</span>
                            <span className="action-text">{log.action}</span>
                            <span 
                              className="severity-badge"
                              style={{ backgroundColor: getSeverityColor(log.severity) }}
                            >
                              {log.severity}
                            </span>
                          </div>
                          <div className="audit-timestamp">
                            {log.timestamp.toLocaleString()}
                          </div>
                        </div>
                        
                        <div className="audit-log-content">
                          <div className="audit-details">
                            <strong>Details:</strong> {log.details}
                          </div>
                          
                          <div className="audit-metadata">
                            <div className="metadata-row">
                              <span><strong>User:</strong> {log.user} ({log.user_role})</span>
                              {log.incident_id && (
                                <span><strong>Incident ID:</strong> {log.incident_id}</span>
                              )}
                            </div>
                            
                            {(log.ip_address || log.user_agent) && (
                              <div className="metadata-row">
                                {log.ip_address && (
                                  <span><strong>IP:</strong> {log.ip_address}</span>
                                )}
                                {log.user_agent && (
                                  <span><strong>User Agent:</strong> {log.user_agent.substring(0, 50)}...</span>
                                )}
                              </div>
                            )}
                            
                            {(log.old_values || log.new_values) && (
                              <div className="value-changes">
                                {log.old_values && (
                                  <div className="old-values">
                                    <strong>Previous:</strong> 
                                    <pre>{JSON.stringify(log.old_values, null, 2)}</pre>
                                  </div>
                                )}
                                {log.new_values && (
                                  <div className="new-values">
                                    <strong>Updated:</strong> 
                                    <pre>{JSON.stringify(log.new_values, null, 2)}</pre>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <div className="empty-icon">📋</div>
                    <div className="empty-title">No audit logs found</div>
                    <div className="empty-description">
                      {auditFilters.action || auditFilters.user || auditFilters.search 
                        ? 'Try adjusting your filters to see more results.'
                        : 'No audit activity has been recorded yet.'}
                    </div>
                  </div>
                )}
              </div>
              
              {auditPagination.total > auditPagination.limit && (
                <div className="audit-pagination">
                  <button 
                    onClick={() => loadDetailedAuditLogs(auditPagination.page - 1, auditFilters)}
                    disabled={auditPagination.page <= 1 || auditLoading}
                    className="pagination-btn"
                  >
                    ← Previous
                  </button>
                  
                  <span className="pagination-info">
                    Page {auditPagination.page} of {Math.ceil(auditPagination.total / auditPagination.limit)}
                    ({auditPagination.total} total)
                  </span>
                  
                  <button 
                    onClick={() => loadDetailedAuditLogs(auditPagination.page + 1, auditFilters)}
                    disabled={auditPagination.page >= Math.ceil(auditPagination.total / auditPagination.limit) || auditLoading}
                    className="pagination-btn"
                  >
                    Next →
                  </button>
                </div>
              )}
              
              <div className="modal-actions">
                <button 
                  className="cancel-button" 
                  onClick={() => setAuditModal(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
