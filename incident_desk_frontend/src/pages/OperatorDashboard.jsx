import { useState, useEffect } from 'react';
import { apiClient } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import Navbar from '../components/Navbar';
import '../styles/OperatorDashboard.css';

const OperatorDashboard = () => {
  const { user } = useAuthStore();
  const [allIncidents, setAllIncidents] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [operatorStats, setOperatorStats] = useState({
    totalIncidents: 0,
    assignedIncidents: 0,
    pendingIncidents: 0,
    resolvedIncidents: 0
  });
  const [incidentFilters, setIncidentFilters] = useState({
    status: '',
    priority: '',
    category: '',
    agent: ''
  });
  const [auditLogs, setAuditLogs] = useState([]);
  const [viewingIncident, setViewingIncident] = useState(null);
  
  // CSV Import states
  const [csvImportModal, setCsvImportModal] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [csvImporting, setCsvImporting] = useState(false);
  const [csvImportResults, setCsvImportResults] = useState(null);
  const [csvPreviewData, setCsvPreviewData] = useState([]);
  
  // Audit Log states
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
  const [auditResponseInfo, setAuditResponseInfo] = useState({});
  
  const statuses = ['Pending', 'Assigned', 'In Progress', 'Resolved', 'Closed'];
  const priorities = ['Low', 'Medium', 'High', 'Critical'];

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadIncidents(),
        loadUsers(),
        loadAuditLogs()
      ]);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadIncidents = async () => {
    try {
      const response = await apiClient.getIncidents();
      const incidents = Array.isArray(response) ? response : [];
      setAllIncidents(incidents);
      updateOperatorStats(incidents);
    } catch (error) {
      console.error('Failed to load incidents:', error);
      setAllIncidents([]);
    }
  };

  const loadUsers = async () => {
    try {
      const response = await apiClient.getAgents({ limit: 100 });
      const agents = Array.isArray(response) ? response : (response.data || []);
      
      setAgents(agents);
      
    } catch (error) {
      console.error('❌ Failed to load agents:', error);
      setAgents([]);
    }
  };

  const loadAuditLogs = async () => {
    try {
      const response = await apiClient.getOperatorAuditLogs({ limit: 50, skip: 0 });
      const logs = Array.isArray(response) ? response : (response.data || []);
      
      if (logs.length === 0) {
        setAuditLogs([]);
        return;
      }
      
      const transformedLogs = logs.map(log => ({
        audit_id: log.audit_id,
        timestamp: new Date(log.created_at),
        user: log.actor?.email || log.actor?.full_name || 'Unknown User',
        action: log.action,
        details: `${log.action} - Incident #${log.incident_id || 'N/A'}`,
        incident_id: log.incident_id,
        old_values: log.old_values,
        new_values: log.new_values
      }));
      
      setAuditLogs(transformedLogs);
      
    } catch (error) {
      console.error('❌ Failed to load audit logs:', error);
      setAuditLogs([]);
    }
  };

  const updateOperatorStats = (incidents) => {
    const stats = {
      totalIncidents: incidents.length,
      assignedIncidents: incidents.filter(i => i.assigned_agent_id).length,
      pendingIncidents: incidents.filter(i => i.status === 'Pending').length,
      resolvedIncidents: incidents.filter(i => i.status === 'Resolved').length
    };
    setOperatorStats(stats);
  };

  const handleAssignAgent = async (incidentId, agentId) => {
    if (!agentId) return;
    
    setLoading(true);
    try {
      
      await apiClient.assignIncident(incidentId, parseInt(agentId));
      
      const updatedIncidents = allIncidents.map(incident => {
        const currentIncidentId = incident.incident_id || incident.id;
        return currentIncidentId === incidentId
          ? { ...incident, assigned_agent_id: parseInt(agentId), status: 'Assigned' }
          : incident;
      });
      setAllIncidents(updatedIncidents);
      updateOperatorStats(updatedIncidents);
      
      
      setTimeout(() => {
        loadAuditLogs();
      }, 500);
      
    } catch (error) {
      console.error('Failed to assign agent:', error);
      alert(`Failed to assign agent: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePriority = async (incidentId, newPriority) => {
    if (!newPriority) return;
    
    setLoading(true);
    try {
      
      await apiClient.updateIncident(incidentId, { priority: newPriority });
      
      const updatedIncidents = allIncidents.map(incident => {
        const currentIncidentId = incident.incident_id || incident.id;
        return currentIncidentId === incidentId
          ? { ...incident, priority: newPriority }
          : incident;
      });
      setAllIncidents(updatedIncidents);
      updateOperatorStats(updatedIncidents);
      
      
      setTimeout(() => {
        loadAuditLogs();
      }, 500);
      
    } catch (error) {
      console.error('Failed to update priority:', error);
      alert(`Failed to update priority: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const getReporterInfo = (incident) => {
    if (incident.citizen) {
      return {
        id: incident.citizen.user_id,
        name: incident.citizen.full_name || incident.citizen.email,
        email: incident.citizen.email
      };
    }
    
    const citizenId = incident.citizen_id;
    
    if (!citizenId) {
      return {
        id: 'Unknown',
        name: 'Unknown Citizen',
        email: 'N/A'
      };
    }
    
    return {
      id: citizenId,
      name: `Citizen #${citizenId}`,
      email: 'Loading...'
    };
  };

  const filteredIncidents = allIncidents.filter(incident => {
    return (!incidentFilters.status || incident.status === incidentFilters.status) &&
           (!incidentFilters.priority || incident.priority === incidentFilters.priority) &&
           (!incidentFilters.category || incident.category === incidentFilters.category) &&
           (!incidentFilters.agent || incident.assigned_agent_id?.toString() === incidentFilters.agent);
  });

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
          await loadIncidents();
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
            await loadIncidents();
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
      
      // Use the appropriate endpoint based on user role
      const response = user?.role === 'admin' 
        ? await apiClient.getAuditLogs(queryParams)
        : await apiClient.getOperatorAuditLogs(queryParams);
      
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
      
      // Store response metadata for display
      setAuditResponseInfo({
        fallback_used: response.fallback_used,
        sample_data: response.sample_data,
        user_actions_only: response.user_actions_only,
        message: response.message
      });
      
      if (response.message) {
      }
      
    } catch (error) {
      console.error('❌ Failed to load detailed audit logs:', error);
      setAllAuditLogs([]);
      setAuditResponseInfo({
        error: true,
        message: 'Failed to load audit logs'
      });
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
    link.setAttribute('download', `audit_logs_${new Date().toISOString().split('T')[0]}.csv`);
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

  return (
    <div className="operator-dashboard-modern">
      {/* Navigation Bar */}
      <Navbar />
      
      {loading && (
        <div className="modern-loading-overlay">
          <div className="modern-loading-spinner">
            <div className="spinner-ring"></div>
            <span className="loading-text">Loading...</span>
          </div>
        </div>
      )}

      {/* Modern Sidebar */}
      <div className="modern-sidebar">
        <div className="sidebar-header">
          <div className="logo-section">
            <div className="logo-icon">🎯</div>
            <span className="logo-text">IncidentHub</span>
          </div>
        </div>
        
        <div className="sidebar-nav">
          <div className="nav-item active">
            <div className="nav-icon">📊</div>
            <span>Dashboard</span>
          </div>
          <div className="nav-item">
            <div className="nav-icon">📋</div>
            <span>Incidents</span>
          </div>
          <div className="nav-item">
            <div className="nav-icon">👥</div>
            <span>Agents</span>
          </div>
          <div className="nav-item">
            <div className="nav-icon">📈</div>
            <span>Analytics</span>
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">
              {(user?.full_name || user?.email || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="user-info">
              <div className="user-name">{user?.full_name || user?.email}</div>
              <div className="user-role">Operator</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="modern-main-content">
        {/* Top Header Bar */}
        <div className="modern-header-bar">
          <div className="header-left">
            <h1 className="page-title">Dashboard Overview</h1>
            <p className="page-subtitle">Manage incidents and track performance</p>
          </div>
          <div className="header-actions">
            <button className="refresh-btn" onClick={() => window.location.reload()}>
              <span className="btn-icon">🔄</span>
              Refresh
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="modern-content-area">
          {/* Modern Stats Grid */}
          <div className="modern-stats-grid">
            <div className="modern-stat-card">
              <div className="stat-header">
                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>📊</div>
              </div>
              <div className="stat-value">{operatorStats.totalIncidents}</div>
              <div className="stat-label">Total Incidents</div>
            </div>

            <div className="modern-stat-card">
              <div className="stat-header">
                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white' }}>✅</div>
              </div>
              <div className="stat-value">{operatorStats.assignedIncidents}</div>
              <div className="stat-label">Assigned</div>
            </div>

            <div className="modern-stat-card">
              <div className="stat-header">
                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: 'white' }}>⏳</div>
              </div>
              <div className="stat-value">{operatorStats.pendingIncidents}</div>
              <div className="stat-label">Pending</div>
            </div>

            <div className="modern-stat-card">
              <div className="stat-header">
                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', color: 'white' }}>🎯</div>
              </div>
              <div className="stat-value">{operatorStats.resolvedIncidents}</div>
              <div className="stat-label">Resolved</div>
            </div>
          </div>

          {/* Modern Filters */}
          <div className="modern-filters-section">
            <h3 className="filters-title">🔍 Filter Incidents</h3>
            <div className="modern-filters-grid">
              <div className="modern-filter-group">
                <label className="modern-filter-label">Status</label>
                <select
                  className="modern-select"
                  value={incidentFilters.status}
                  onChange={(e) => setIncidentFilters(prev => ({ ...prev, status: e.target.value }))}
                >
                  <option value="">All Statuses</option>
                  {statuses.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>

              <div className="modern-filter-group">
                <label className="modern-filter-label">Priority</label>
                <select
                  className="modern-select"
                  value={incidentFilters.priority}
                  onChange={(e) => setIncidentFilters(prev => ({ ...prev, priority: e.target.value }))}
                >
                  <option value="">All Priorities</option>
                  {priorities.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>

              <div className="modern-filter-group">
                <label className="modern-filter-label">Assigned Agent</label>
                <select
                  className="modern-select"
                  value={incidentFilters.agent}
                  onChange={(e) => setIncidentFilters(prev => ({ ...prev, agent: e.target.value }))}
                >
                  <option value="">All Agents</option>
                  {agents.map(agent => (
                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Modern Incidents Section */}
          <div className="modern-incidents-section">
            <div className="incidents-header">
              <h3 className="incidents-title">📋 Active Incidents ({filteredIncidents.length})</h3>
              <button 
                className="csv-import-btn"
                onClick={() => setCsvImportModal(true)}
                title="Import incidents from CSV file"
              >
                📤 Import CSV
              </button>
            </div>
            
            {filteredIncidents.length > 0 ? (
              <div className="modern-incidents-grid">
                {filteredIncidents.map((incident) => {
                  const reporterInfo = getReporterInfo(incident);
                  
                  return (
                    <div key={incident.incident_id || incident.id} className="modern-incident-card">
                      <div className="incident-card-header">
                        <h4 className="incident-title-modern">{incident.title}</h4>
                        <span className={`modern-status-badge status-${incident.status?.toLowerCase()?.replace(' ', '-')}`}>
                          {incident.status}
                        </span>
                      </div>
                      
                      <div className="incident-meta-modern">
                        <div className="meta-row-modern">
                          <span className="incident-category-modern">{incident.category}</span>
                          {incident.priority && (
                            <span className={`modern-priority-badge priority-${incident.priority.toLowerCase()}`}>
                              {incident.priority}
                            </span>
                          )}
                        </div>
                        <div className="meta-row-modern">
                          <span style={{ color: '#64748b', fontSize: '12px' }}>
                            {new Date(incident.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="meta-row-modern">
                          <span style={{ color: '#64748b', fontSize: '12px' }}>
                            <strong>Reporter:</strong> {reporterInfo.name}
                          </span>
                        </div>
                      </div>
                      
                      <div className="modern-form-group">
                        <label className="modern-form-label">Assign Agent:</label>
                        <select
                          className="modern-form-select"
                          value={incident.assigned_agent_id || ''}
                          onChange={(e) => handleAssignAgent(incident.incident_id || incident.id, e.target.value)}
                        >
                          <option value="">Unassigned</option>
                          {agents.map(agent => (
                            <option key={agent.id} value={agent.id}>
                              {agent.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      
                      <div className="modern-form-group">
                        <label className="modern-form-label">Priority:</label>
                        <select
                          className="modern-form-select"
                          value={incident.priority || ''}
                          onChange={(e) => handleUpdatePriority(incident.incident_id || incident.id, e.target.value)}
                        >
                          {priorities.map(priority => (
                            <option key={priority} value={priority}>{priority}</option>
                          ))}
                        </select>
                      </div>

                      <button 
                        className="view-details-btn"
                        onClick={() => setViewingIncident(incident)}
                      >
                        View Details
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">📄</div>
                <div className="empty-title">No incidents found</div>
                <div className="empty-description">
                  {Object.values(incidentFilters).some(filter => filter) 
                    ? 'Try adjusting your filters to see more results.'
                    : 'No incidents have been created yet.'
                  }
                </div>
              </div>
            )}
          </div>

          {/* Modern Activity Section */}
          <div className="modern-activity-section">
            <div className="activity-header">
              <div className="activity-icon">🔔</div>
              <h3 className="activity-title">Recent Activity</h3>
              <button 
                className="view-all-audit-btn"
                onClick={() => {
                  setAuditModal(true);
                  loadDetailedAuditLogs(1);
                }}
                title="View detailed audit logs"
              >
                📊 View All
              </button>
            </div>
            
            {auditLogs.length > 0 ? (
              <div>
                {auditLogs.slice(0, 10).map((log, index) => (
                  <div key={index} className="activity-item">
                    <div className="activity-icon">🔄</div>
                    <div className="activity-content">
                      <div className="activity-action">{log.action}</div>
                      <div className="activity-details">{log.details}</div>
                      <div className="activity-time">
                        {log.timestamp.toLocaleString()} by {log.user}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">📋</div>
                <div className="empty-title">No audit logs available</div>
                <div className="empty-description">
                  Audit logs may require admin permissions or no activity has been recorded yet.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Incident Details Modal */}
      {viewingIncident && (
        <div className="modal-overlay" onClick={() => setViewingIncident(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📋 Incident Details</h3>
              <button className="close-button" onClick={() => setViewingIncident(null)}>
                ✕
              </button>
            </div>
            
            <div className="modal-body">
              <div className="detail-row">
                <strong>Title:</strong> {viewingIncident.title}
              </div>
              <div className="detail-row">
                <strong>Description:</strong> {viewingIncident.description}
              </div>
              <div className="detail-row">
                <strong>Category:</strong> {viewingIncident.category}
              </div>
              <div className="detail-row">
                <strong>Priority:</strong> {viewingIncident.priority}
              </div>
              <div className="detail-row">
                <strong>Status:</strong> {viewingIncident.status}
              </div>
              <div className="detail-row">
                <strong>Location:</strong> {
                  (viewingIncident.lat && viewingIncident.lng) 
                    ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span>{parseFloat(viewingIncident.lat).toFixed(4)}, {parseFloat(viewingIncident.lng).toFixed(4)}</span>
                        <a 
                          href={`https://www.google.com/maps?q=${viewingIncident.lat},${viewingIncident.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ 
                            color: '#3b82f6', 
                            textDecoration: 'none', 
                            fontSize: '12px',
                            background: '#eff6ff',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            border: '1px solid #dbeafe'
                          }}
                        >
                          📍 View on Map
                        </a>
                      </div>
                    )
                    : viewingIncident.location || 'Not specified'
                }
              </div>
              <div className="detail-row">
                <strong>Created:</strong> {new Date(viewingIncident.created_at).toLocaleString()}
              </div>
            </div>
            
            <div className="modal-actions">
              <button className="cancel-button" onClick={() => setViewingIncident(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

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

      {/* Comprehensive Audit Logs Modal */}
      {auditModal && (
        <div className="modal-overlay" onClick={() => setAuditModal(false)}>
          <div className="modal-content audit-logs-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📊 Audit Logs & Activity Trail</h3>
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
            
            {/* Backend Status Info */}
            {auditResponseInfo.message && !auditResponseInfo.message.includes('not available') && (
              <div className="audit-status-info info">
                <div className="status-icon">ℹ️</div>
                <div className="status-message">
                  <strong>Info:</strong>
                  {' '}{auditResponseInfo.message}
                  {auditResponseInfo.user_actions_only && (
                    <span className="user-filter-note"> (Showing only your actions)</span>
                  )}
                </div>
              </div>
            )}
            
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
                  <div className="empty-title">
                    {auditResponseInfo.message && auditResponseInfo.message.includes('not available') 
                      ? 'Audit Logs Not Available'
                      : 'No audit logs found'
                    }
                  </div>
                  <div className="empty-description">
                    {auditResponseInfo.message && auditResponseInfo.message.includes('not available')
                      ? 'The audit logging feature requires backend implementation. Contact your system administrator to enable audit trail functionality.'
                      : auditFilters.action || auditFilters.user || auditFilters.search 
                        ? 'Try adjusting your filters to see more results.'
                        : 'No audit activity has been recorded yet.'
                    }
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
  );
};

export default OperatorDashboard;
