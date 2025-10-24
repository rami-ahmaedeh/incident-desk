import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore.js';
import { apiClient } from '../lib/api.js';
import Navbar from '../components/Navbar';

export function CitizenDashboard() {
  const { user, logout } = useAuthStore();
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingIncident, setEditingIncident] = useState(null);
  const [newIncident, setNewIncident] = useState({
    title: '',
    description: '',
    category: 'Infrastructure',
    priority: 'Low',
    lat: '',
    lng: '',
    photo: null
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load incidents from backend
  useEffect(() => {
    loadIncidents();
  }, []);

  const loadIncidents = async () => {
    try {
      setLoading(true);
      const response = await apiClient.getIncidents({ my: true }); // Get only user's incidents
      setIncidents(response || []);
    } catch (error) {
      console.error('Failed to load incidents:', error);
      setIncidents([]);
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    'Infrastructure',
    'Road Maintenance',
    'Public Safety',
    'Environmental',
    'Utilities',
    'Transportation',
    'Other'
  ];

  const priorities = [
    'Low',
    'Medium', 
    'High',
    'Critical'
  ];

  const handleCreateIncident = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const incidentData = {
        title: newIncident.title,
        description: newIncident.description,
        category: newIncident.category,
        priority: newIncident.priority, // Use the selected priority from dropdown
        lat: parseFloat(newIncident.lat) || 0.0, // Convert to number, default to 0
        lng: parseFloat(newIncident.lng) || 0.0, // Convert to number, default to 0
      };
      
      const createdIncident = await apiClient.createIncident(incidentData);
      
      // Add the new incident to the list
      setIncidents([createdIncident, ...incidents]);
      
      // Reset form and close modal
      setNewIncident({ title: '', description: '', category: 'Infrastructure', priority: 'Low', lat: '', lng: '', photo: null });
      setShowCreateForm(false);
      
    } catch (error) {
      console.error('Failed to create incident:', error);
      console.error('Full error object:', JSON.stringify(error, null, 2));
      
      let errorMessage = 'Failed to create incident. Please try again.';
      
      // Handle different error response structures
      if (error.detail && Array.isArray(error.detail)) {
        // Backend returned validation errors as array
        errorMessage = `Validation errors:\n${error.detail.map(err => `- ${err.msg || err}`).join('\n')}`;
      } else if (error.message) {
        errorMessage = `Error: ${error.message}`;
      }
      
      alert(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditIncident = (incident) => {
    setEditingIncident({ ...incident });
  };

  const handleUpdateIncident = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const updatedData = {
        title: editingIncident.title,
        description: editingIncident.description,
        category: editingIncident.category,
      };
      
      const updatedIncident = await apiClient.updateIncident(editingIncident.id, updatedData);
      
      // Update the incident in the list
      setIncidents(incidents.map(inc => 
        inc.id === editingIncident.id ? updatedIncident : inc
      ));
      
      setEditingIncident(null);
      
    } catch (error) {
      console.error('Failed to update incident:', error);
      
      if (error.status === 403) {
        alert('You do not have permission to edit this incident. Only pending incidents created by you can be modified.');
      } else if (error.message?.includes('Admin role required')) {
        alert('This action requires admin permissions. Please contact support.');
      } else {
        alert('Failed to update incident. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteIncident = async (id) => {
    if (window.confirm('Are you sure you want to delete this incident?')) {
      try {
        await apiClient.deleteIncident(id);
        
        // Remove the incident from the list
        setIncidents(incidents.filter(inc => inc.id !== id));
        
      } catch (error) {
        console.error('Failed to delete incident:', error);
        
        if (error.status === 403) {
          alert('You do not have permission to delete this incident. Only pending incidents created by you can be deleted.');
        } else if (error.message?.includes('Admin role required')) {
          alert('This action requires admin permissions. Please contact support.');
        } else {
          alert('Failed to delete incident. Please try again.');
        }
      }
    }
  };

  const canEdit = (incident) => {
    // Citizens can edit/delete incidents that are still pending
    const statusLower = incident.status?.toLowerCase();
    return statusLower === 'pending';
  };

  return (
    <div className="dashboard-bg">
      {/* Navigation Bar */}
      <Navbar />
      
      <div className="dashboard-container">
        {/* Header */}
        <div className="dashboard-header">
          <div className="welcome-section">
            <h1 className="dashboard-title">Welcome back, {user?.full_name || user?.name || user?.first_name || user?.username || 'User'}! 👋</h1>
            <p className="dashboard-subtitle">Ready to make your community safer? Report incidents and track their progress.</p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">📋</div>
            <div className="stat-content">
              <div className="stat-number">{incidents.length}</div>
              <div className="stat-label">Total Reports</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">⏳</div>
            <div className="stat-content">
              <div className="stat-number">{incidents.filter(i => i.status === 'pending').length}</div>
              <div className="stat-label">Pending</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">👥</div>
            <div className="stat-content">
              <div className="stat-number">{incidents.filter(i => i.status === 'assigned').length}</div>
              <div className="stat-label">In Progress</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-content">
              <div className="stat-number">{incidents.filter(i => i.status === 'resolved').length}</div>
              <div className="stat-label">Resolved</div>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="action-section">
          <button 
            onClick={() => setShowCreateForm(true)}
            className="create-incident-button"
          >
            <span className="button-icon">➕</span>
            Report New Incident
          </button>
        </div>

        {/* Create Incident Form Modal */}
        {showCreateForm && (
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-header">
                <h2>Report New Incident</h2>
                <button onClick={() => setShowCreateForm(false)} className="close-button">✕</button>
              </div>
              <form onSubmit={handleCreateIncident}>
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={newIncident.title}
                    onChange={(e) => setNewIncident({...newIncident, title: e.target.value})}
                    placeholder="Brief description of the incident"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-input"
                    value={newIncident.category}
                    onChange={(e) => setNewIncident({...newIncident, category: e.target.value})}
                  >
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-input"
                    value={newIncident.priority}
                    onChange={(e) => setNewIncident({...newIncident, priority: e.target.value})}
                  >
                    {priorities.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={newIncident.description}
                    onChange={(e) => setNewIncident({...newIncident, description: e.target.value})}
                    placeholder="Provide detailed information about the incident..."
                    rows={4}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <input
                      type="number"
                      className="form-input"
                      value={newIncident.lat}
                      onChange={(e) => setNewIncident({...newIncident, lat: e.target.value})}
                      placeholder="Latitude (e.g., 40.7128)"
                      step="any"
                      required
                      style={{ flex: 1 }}
                    />
                    <input
                      type="number"
                      className="form-input"
                      value={newIncident.lng}
                      onChange={(e) => setNewIncident({...newIncident, lng: e.target.value})}
                      placeholder="Longitude (e.g., -74.0060)"
                      step="any"
                      required
                      style={{ flex: 1 }}
                    />
                  </div>
                  <small style={{ color: '#6b7280', fontSize: '14px', marginTop: '5px', display: 'block' }}>
                    📍 You can get coordinates from Google Maps by right-clicking on a location
                  </small>
                </div>
                <div className="form-group">
                  <label className="form-label">Photo (Optional)</label>
                  <input
                    type="file"
                    className="form-input"
                    accept="image/*"
                    onChange={(e) => setNewIncident({...newIncident, photo: e.target.files[0]})}
                  />
                </div>
                <div className="modal-actions">
                  <button type="button" onClick={() => setShowCreateForm(false)} className="cancel-button">
                    Cancel
                  </button>
                  <button type="submit" className="gradient-button" disabled={isSubmitting}>
                    {isSubmitting ? 'Creating...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Incident Form Modal */}
        {editingIncident && (
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-header">
                <h2>Edit Incident</h2>
                <button onClick={() => setEditingIncident(null)} className="close-button">✕</button>
              </div>
              <form onSubmit={handleUpdateIncident}>
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editingIncident.title}
                    onChange={(e) => setEditingIncident({...editingIncident, title: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-input"
                    value={editingIncident.category}
                    onChange={(e) => setEditingIncident({...editingIncident, category: e.target.value})}
                  >
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editingIncident.description}
                    onChange={(e) => setEditingIncident({...editingIncident, description: e.target.value})}
                    rows={4}
                    required
                  />
                </div>
                <div className="modal-actions">
                  <button type="button" onClick={() => setEditingIncident(null)} className="cancel-button">
                    Cancel
                  </button>
                  <button type="submit" className="gradient-button" disabled={isSubmitting}>
                    {isSubmitting ? 'Updating...' : 'Update Report'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Incidents List */}
        <div className="incidents-section">
          <h2 className="section-title">Your Incident Reports</h2>
           {loading ? (
            <div className="empty-state">
              <div className="empty-icon">⏳</div>
              <h3>Loading your incidents...</h3>
              <p>Please wait while we fetch your reports</p>
            </div>
          ) : incidents.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📝</div>
              <h3>No incidents reported yet</h3>
              <p>Click the button above to report your first incident</p>
            </div>
          ) : (
            <div className="incidents-grid">
              {incidents.map(incident => (
                <div key={incident.id} className="incident-card">
                  <div className="incident-header">
                    <h3 className="incident-title">{incident.title}</h3>
                    <span className={`status-badge status-${incident.status}`}>
                      {incident.status}
                    </span>
                  </div>
                  <div className="incident-meta">
                    <div className="meta-row">
                      <span className="incident-category">{incident.category}</span>
                      {incident.priority && (
                        <span className={`priority-badge priority-${incident.priority.toLowerCase()}`}>
                          {incident.priority}
                        </span>
                      )}
                    </div>
                    <div className="meta-row">
                      <span className="incident-date">{incident.created_at || incident.createdAt}</span>
                    </div>
                  </div>
                  <p className="incident-description">{incident.description}</p>
                  {canEdit(incident) && (
                    <div className="incident-actions">
                      <button 
                        onClick={() => handleEditIncident(incident)}
                        className="edit-button"
                      >
                        ✏️ Edit
                      </button>
                      <button 
                        onClick={() => handleDeleteIncident(incident.id)}
                        className="delete-button"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
