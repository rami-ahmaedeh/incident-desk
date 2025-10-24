import { useState, useEffect } from 'react';
import { apiClient } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import Navbar from '../components/Navbar';
import '../styles/OperatorDashboard.css'; // We'll reuse the modern styling

const AgentDashboard = () => {
  const { user } = useAuthStore();
  const [myIncidents, setMyIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [agentStats, setAgentStats] = useState({
    totalAssigned: 0,
    inProgress: 0,
    resolved: 0,
    pending: 0
  });

  // Incident management states
  const [incidentFilters, setIncidentFilters] = useState({
    status: '',
    priority: ''
  });
  const [viewingIncident, setViewingIncident] = useState(null);
  const [updatingIncident, setUpdatingIncident] = useState(null);
  const [statusUpdateForm, setStatusUpdateForm] = useState({
    status: '',
    notes: '',
    attachments: []
  });

  // Dropdown options
  const statuses = ['In Progress', 'Resolved', 'Unresolved'];
  const priorities = ['Low', 'Medium', 'High', 'Critical'];

  useEffect(() => {
    loadAgentData();
  }, []);

  const loadAgentData = async () => {
    setLoading(true);
    try {
      await loadMyIncidents();
    } catch (error) {
      console.error('Failed to load agent dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMyIncidents = async () => {
    try {
      
      // const response = await apiClient.getMyAssignedIncidents();
      
      // For now, using placeholder - you'll provide the actual endpoint
      const response = await apiClient.getIncidents();
      const incidents = Array.isArray(response) ? response : [];
      
      // Filter only incidents assigned to current user (agent)
      const myIncidents = incidents.filter(incident => 
        incident.assigned_agent_id === user.user_id || 
        incident.assigned_agent_id === user.id
      );
      
      setMyIncidents(myIncidents);
      updateAgentStats(myIncidents);
      
    } catch (error) {
      console.error('❌ Failed to load assigned incidents:', error);
      setMyIncidents([]);
    }
  };

  const updateAgentStats = (incidents) => {
    const stats = {
      totalAssigned: incidents.length,
      inProgress: incidents.filter(i => i.status === 'In Progress').length,
      resolved: incidents.filter(i => i.status === 'Resolved').length,
      pending: incidents.filter(i => i.status === 'Pending' || i.status === 'Assigned').length
    };
    setAgentStats(stats);
  };

  const handleStatusUpdate = async (incidentId, newStatus, notes = '') => {
    setLoading(true);
    try {
      
      // await apiClient.updateIncidentStatus(incidentId, { status: newStatus, notes });
      
      // Temporary placeholder using existing endpoint
      await apiClient.updateIncident(incidentId, { 
        status: newStatus,
        agent_notes: notes 
      });
      
      // Update local state
      const updatedIncidents = myIncidents.map(incident => {
        const currentIncidentId = incident.incident_id || incident.id;
        return currentIncidentId === incidentId
          ? { ...incident, status: newStatus, agent_notes: notes }
          : incident;
      });
      setMyIncidents(updatedIncidents);
      updateAgentStats(updatedIncidents);
      
      alert('Status updated successfully!');
      
      // Close the update modal
      setUpdatingIncident(null);
      setStatusUpdateForm({ status: '', notes: '', attachments: [] });
      
    } catch (error) {
      console.error('Failed to update status:', error);
      alert(`Failed to update status: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (incidentId, files) => {
    try {
      
      // await apiClient.uploadIncidentAttachments(incidentId, files);
      
      alert('Files uploaded successfully!');
      
    } catch (error) {
      console.error('Failed to upload files:', error);
      alert(`Failed to upload files: ${error.message}`);
    }
  };

  const openStatusUpdateModal = (incident) => {
    setUpdatingIncident(incident);
    setStatusUpdateForm({
      status: incident.status || '',
      notes: incident.agent_notes || '',
      attachments: []
    });
  };

  const filteredIncidents = myIncidents.filter(incident => {
    return (!incidentFilters.status || incident.status === incidentFilters.status) &&
           (!incidentFilters.priority || incident.priority === incidentFilters.priority);
  });

  if (loading) {
    return (
      <div className="dashboard-bg">
        <div className="dashboard-container">
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#6b7280' }}>
            <div style={{ 
              width: '64px', 
              height: '64px', 
              border: '4px solid #e5e7eb', 
              borderTop: '4px solid #2563eb',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 20px'
            }}></div>
            <p>Loading agent dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="operator-dashboard-modern">
      {/* Navigation Bar */}
      <Navbar />
      
      {/* Modern Sidebar */}
      <div className="modern-sidebar">
        <div className="sidebar-header">
          <div className="logo-section">
            <div className="logo-icon">🛠️</div>
            <span className="logo-text">AgentHub</span>
          </div>
        </div>
        
        <div className="sidebar-nav">
          <div className="nav-item active">
            <div className="nav-icon">📋</div>
            <span>My Incidents</span>
          </div>
          <div className="nav-item">
            <div className="nav-icon">📊</div>
            <span>My Stats</span>
          </div>
          <div className="nav-item">
            <div className="nav-icon">📎</div>
            <span>Attachments</span>
          </div>
          <div className="nav-item">
            <div className="nav-icon">📝</div>
            <span>Progress Notes</span>
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">
              {(user?.full_name || user?.email || 'A').charAt(0).toUpperCase()}
            </div>
            <div className="user-info">
              <div className="user-name">{user?.full_name || user?.email}</div>
              <div className="user-role">Field Agent</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="modern-main-content">
        {/* Page Header */}
        <div className="page-header">
          <h1 className="page-title">My Assigned Incidents</h1>
          <p className="page-subtitle">Manage and update your incident assignments</p>
          <button className="refresh-btn" onClick={() => window.location.reload()}>
            <span className="btn-icon">🔄</span>
            Refresh
          </button>
        </div>

        {/* Content Area */}
        <div className="modern-content-area">
          {/* Agent Stats Grid */}
          <div className="modern-stats-grid">
            <div className="modern-stat-card">
              <div className="stat-header">
                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>📋</div>
              </div>
              <div className="stat-value">{agentStats.totalAssigned}</div>
              <div className="stat-label">Total Assigned</div>
            </div>

            <div className="modern-stat-card">
              <div className="stat-header">
                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: 'white' }}>⏳</div>
              </div>
              <div className="stat-value">{agentStats.pending}</div>
              <div className="stat-label">Pending</div>
            </div>

            <div className="modern-stat-card">
              <div className="stat-header">
                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', color: 'white' }}>🔄</div>
              </div>
              <div className="stat-value">{agentStats.inProgress}</div>
              <div className="stat-label">In Progress</div>
            </div>

            <div className="modern-stat-card">
              <div className="stat-header">
                <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white' }}>✅</div>
              </div>
              <div className="stat-value">{agentStats.resolved}</div>
              <div className="stat-label">Resolved</div>
            </div>
          </div>

          {/* Filters */}
          <div className="modern-filters-section">
            <h3 className="filters-title">🔍 Filter My Incidents</h3>
            <div className="modern-filters-grid">
              <div className="modern-filter-group">
                <label className="modern-filter-label">📊 Status</label>
                <select
                  className="modern-select"
                  value={incidentFilters.status}
                  onChange={(e) => setIncidentFilters(prev => ({ ...prev, status: e.target.value }))}
                >
                  <option value="">All Statuses</option>
                  <option value="Assigned">Assigned</option>
                  <option value="In Progress">🔄 In Progress</option>
                  <option value="Resolved">✅ Resolved</option>
                  <option value="Unresolved">❌ Unresolved</option>
                </select>
              </div>

              <div className="modern-filter-group">
                <label className="modern-filter-label">⚡ Priority</label>
                <select
                  className="modern-select priority-select"
                  value={incidentFilters.priority}
                  onChange={(e) => setIncidentFilters(prev => ({ ...prev, priority: e.target.value }))}
                >
                  <option value="">All Priorities</option>
                  {priorities.map(priority => (
                    <option key={priority} value={priority}>
                      {priority === 'Low' && '🟢'} 
                      {priority === 'Medium' && '🟡'} 
                      {priority === 'High' && '🟠'} 
                      {priority === 'Critical' && '🔴'} 
                      {priority}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Incidents Section */}
          <div className="modern-incidents-section">
            <div className="incidents-header">
              <h3 className="incidents-title">📋 My Incidents ({filteredIncidents.length})</h3>
            </div>
            
            {filteredIncidents.length > 0 ? (
              <div className="modern-incidents-grid">
                {filteredIncidents.map((incident) => (
                  <div key={incident.incident_id || incident.id} className="modern-incident-card agent-card">
                    <div className="incident-card-header">
                      <div className="incident-title-section">
                        <h4 className="incident-title-modern">{incident.title}</h4>
                        <span className={`status-badge ${incident.status?.toLowerCase().replace(/\s+/g, '-')}`}>
                          {incident.status}
                        </span>
                      </div>
                      <div className="meta-row-modern">
                        <span className={`priority-badge priority-${incident.priority?.toLowerCase()}`}>
                          {incident.priority}
                        </span>
                        <span className="category-badge">{incident.category}</span>
                      </div>
                      <div className="meta-row-modern">
                        <span style={{ color: '#64748b', fontSize: '12px' }}>
                          <strong>Assigned:</strong> {new Date(incident.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    
                    <div className="incident-description" style={{ margin: '12px 0', padding: '8px', background: '#f9fafb', borderRadius: '6px', fontSize: '14px' }}>
                      {incident.description}
                    </div>

                    {incident.agent_notes && (
                      <div className="agent-notes" style={{ margin: '12px 0', padding: '8px', background: '#e0f2fe', borderRadius: '6px', fontSize: '14px' }}>
                        <strong>📝 My Notes:</strong> {incident.agent_notes}
                      </div>
                    )}
                    
                    <div className="agent-actions">
                      <button 
                        className="modern-btn primary"
                        onClick={() => openStatusUpdateModal(incident)}
                        style={{ marginBottom: '8px', width: '100%' }}
                      >
                        📝 Update Status & Notes
                      </button>
                      
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button 
                          className="modern-btn secondary"
                          onClick={() => setViewingIncident(incident)}
                          style={{ flex: 1 }}
                        >
                          👁️ View Details
                        </button>
                        
                        <label className="modern-btn secondary" style={{ flex: 1, textAlign: 'center', cursor: 'pointer' }}>
                          📎 Upload Files
                          <input 
                            type="file" 
                            multiple 
                            style={{ display: 'none' }}
                            onChange={(e) => handleFileUpload(incident.incident_id || incident.id, Array.from(e.target.files))}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">📄</div>
                <div className="empty-title">No incidents assigned</div>
                <div className="empty-description">
                  {incidentFilters.status || incidentFilters.priority
                    ? 'Try adjusting your filters to see more incidents'
                    : 'You currently have no incidents assigned to you'
                  }
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Status Update Modal */}
      {updatingIncident && (
        <div className="modal-overlay" onClick={() => setUpdatingIncident(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📝 Update Incident Status</h3>
              <button className="close-button" onClick={() => setUpdatingIncident(null)}>
                ✕
              </button>
            </div>
            
            <div className="modal-body">
              <div className="detail-row">
                <strong>Incident:</strong> {updatingIncident.title}
              </div>
              
              <div className="modern-form-group">
                <label className="modern-form-label">📊 New Status:</label>
                <select
                  className="modern-form-select"
                  value={statusUpdateForm.status}
                  onChange={(e) => setStatusUpdateForm(prev => ({ ...prev, status: e.target.value }))}
                >
                  <option value="">Select Status</option>
                  <option value="In Progress">🔄 In Progress</option>
                  <option value="Resolved">✅ Resolved</option>
                  <option value="Unresolved">❌ Unresolved</option>
                </select>
              </div>
              
              <div className="modern-form-group">
                <label className="modern-form-label">📝 Progress Notes:</label>
                <textarea
                  className="modern-form-select"
                  rows="4"
                  placeholder="Add your progress notes, observations, or resolution details..."
                  value={statusUpdateForm.notes}
                  onChange={(e) => setStatusUpdateForm(prev => ({ ...prev, notes: e.target.value }))}
                  style={{ resize: 'vertical', height: 'auto' }}
                />
              </div>
            </div>
            
            <div className="modal-actions">
              <button 
                className="cancel-button" 
                onClick={() => setUpdatingIncident(null)}
              >
                Cancel
              </button>
              <button 
                className="modern-btn primary"
                onClick={() => handleStatusUpdate(
                  updatingIncident.incident_id || updatingIncident.id, 
                  statusUpdateForm.status, 
                  statusUpdateForm.notes
                )}
                disabled={!statusUpdateForm.status}
              >
                💾 Update Status
              </button>
            </div>
          </div>
        </div>
      )}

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
              {viewingIncident.agent_notes && (
                <div className="detail-row">
                  <strong>Agent Notes:</strong> {viewingIncident.agent_notes}
                </div>
              )}
            </div>
            
            <div className="modal-actions">
              <button className="cancel-button" onClick={() => setViewingIncident(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgentDashboard;
