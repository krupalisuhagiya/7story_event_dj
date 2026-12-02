import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import BookingsTab from './components/BookingsTab';
import CmsTab from './components/CmsTab';
import QuotationsTab from './components/QuotationsTab';
import './AdminDashboard.css';

function AdminDashboard() {
  const [mainNav, setMainNav] = useState('enquiries'); // 'enquiries' | 'bookings' | 'cms' | 'quotations'
  const [enquiries, setEnquiries] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, contacted: 0, booked: 0, archived: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL, PENDING, CONTACTED, BOOKED, ARCHIVED
  const [searchQuery, setSearchQuery] = useState('');
  const [adminUser, setAdminUser] = useState(null);
  const [token, setToken] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);

  const navigate = useNavigate();
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';

  const checkAuth = useCallback(() => {
    const savedToken = localStorage.getItem('adminToken');
    const userStr = localStorage.getItem('adminUser');
    if (!savedToken) {
      navigate('/admin/login', { replace: true });
      return null;
    }
    setToken(savedToken);
    if (userStr) {
      try {
        setAdminUser(JSON.parse(userStr));
      } catch (e) {
        console.error('Error parsing admin user:', e);
      }
    }
    return savedToken;
  }, [navigate]);

  const fetchData = useCallback(async () => {
    const authToken = checkAuth();
    if (!authToken) return;

    setLoading(true);
    setError('');

    try {
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      };

      // Fetch stats
      const statsRes = await fetch(`${apiBase}/admin/stats`, { headers });
      if (statsRes.status === 401) {
        localStorage.removeItem('adminToken');
        navigate('/admin/login', { replace: true });
        return;
      }
      const statsData = await statsRes.json();
      if (statsData.success) {
        setStats(statsData.data);
      }

      // Fetch enquiries
      const queryParam = statusFilter === 'ALL' ? '' : `?status=${statusFilter}&limit=100`;
      const enquiriesRes = await fetch(`${apiBase}/enquiries${queryParam}`);
      const enquiriesData = await enquiriesRes.json();

      if (enquiriesData.success) {
        setEnquiries(enquiriesData.data || []);
      }
    } catch (err) {
      setError(err.message || 'Error fetching dashboard data');
    } finally {
      setLoading(false);
    }
  }, [apiBase, checkAuth, navigate, statusFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleStatusChange = async (id, newStatus) => {
    const authToken = checkAuth();
    if (!authToken) return;

    setUpdatingId(id);
    try {
      const res = await fetch(`${apiBase}/admin/enquiries/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();
      if (data.success) {
        setEnquiries((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
        );
        const statsRes = await fetch(`${apiBase}/admin/stats`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const statsData = await statsRes.json();
        if (statsData.success) setStats(statsData.data);
      } else {
        alert(data.message || 'Failed to update status');
      }
    } catch (err) {
      alert('Error updating status: ' + err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this enquiry? This action cannot be undone.')) {
      return;
    }

    const authToken = checkAuth();
    if (!authToken) return;

    try {
      const res = await fetch(`${apiBase}/admin/enquiries/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });

      const data = await res.json();
      if (data.success) {
        setEnquiries((prev) => prev.filter((item) => item.id !== id));
        const statsRes = await fetch(`${apiBase}/admin/stats`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const statsData = await statsRes.json();
        if (statsData.success) setStats(statsData.data);
      } else {
        alert(data.message || 'Failed to delete enquiry');
      }
    } catch (err) {
      alert('Error deleting enquiry: ' + err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    navigate('/admin/login', { replace: true });
  };

  const filteredEnquiries = enquiries.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (item.name && item.name.toLowerCase().includes(q)) ||
      (item.email && item.email.toLowerCase().includes(q)) ||
      (item.phone && item.phone.toLowerCase().includes(q)) ||
      (item.subject && item.subject.toLowerCase().includes(q)) ||
      (item.message && item.message.toLowerCase().includes(q))
    );
  });

  const getCleanPhone = (phone) => {
    if (!phone) return '';
    return phone.replace(/\D/g, '');
  };

  return (
    <div className="admin-layout">
      {/* Top Main Navbar */}
      <header className="admin-nav">
        <div className="admin-nav-left">
          <div className="admin-nav-brand">
            <span className="brand-dot"></span>
            <h2>7Story Event DJ</h2>
            <span className="admin-chip">Portal</span>
          </div>

          {/* Module Navigation Tabs */}
          <nav className="admin-top-menu">
            <button
              className={`menu-link ${mainNav === 'enquiries' ? 'active' : ''}`}
              onClick={() => setMainNav('enquiries')}
            >
              <i className="fas fa-inbox"></i> Enquiries
              {stats.pending > 0 && <span className="menu-badge">{stats.pending}</span>}
            </button>
            <button
              className={`menu-link ${mainNav === 'bookings' ? 'active' : ''}`}
              onClick={() => setMainNav('bookings')}
            >
              <i className="fas fa-calendar-alt"></i> Calendar & Bookings
            </button>
            <button
              className={`menu-link ${mainNav === 'cms' ? 'active' : ''}`}
              onClick={() => setMainNav('cms')}
            >
              <i className="fas fa-photo-video"></i> Media CMS
            </button>
            <button
              className={`menu-link ${mainNav === 'quotations' ? 'active' : ''}`}
              onClick={() => setMainNav('quotations')}
            >
              <i className="fas fa-file-invoice-dollar"></i> Quotations
            </button>
          </nav>
        </div>

        <div className="admin-nav-right">
          <Link to="/" target="_blank" className="nav-action-link" title="Open live website in new tab">
            <i className="fas fa-external-link-alt"></i> View Website
          </Link>
          <div className="admin-user-pill">
            <i className="fas fa-user-circle"></i>
            <span>{adminUser?.username || 'Admin'}</span>
          </div>
          <button onClick={handleLogout} className="logout-btn" title="Sign out">
            <i className="fas fa-sign-out-alt"></i> Logout
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="admin-content">
        {/* Render Tab Based on Selection */}
        {mainNav === 'bookings' && (
          <BookingsTab apiBase={apiBase} token={token || localStorage.getItem('adminToken')} />
        )}

        {mainNav === 'cms' && (
          <CmsTab apiBase={apiBase} token={token || localStorage.getItem('adminToken')} />
        )}

        {mainNav === 'quotations' && (
          <QuotationsTab apiBase={apiBase} token={token || localStorage.getItem('adminToken')} />
        )}

        {mainNav === 'enquiries' && (
          <div>
            {/* KPI Cards */}
            <div className="stats-grid">
              <div className="stat-card" onClick={() => setStatusFilter('ALL')}>
                <div className="stat-icon total"><i className="fas fa-inbox"></i></div>
                <div className="stat-info">
                  <h3>{stats.total}</h3>
                  <p>Total Enquiries</p>
                </div>
              </div>

              <div className="stat-card" onClick={() => setStatusFilter('PENDING')}>
                <div className="stat-icon pending"><i className="fas fa-clock"></i></div>
                <div className="stat-info">
                  <h3>{stats.pending}</h3>
                  <p>Pending Review</p>
                </div>
              </div>

              <div className="stat-card" onClick={() => setStatusFilter('CONTACTED')}>
                <div className="stat-icon contacted"><i className="fas fa-phone-alt"></i></div>
                <div className="stat-info">
                  <h3>{stats.contacted}</h3>
                  <p>Contacted</p>
                </div>
              </div>

              <div className="stat-card" onClick={() => setStatusFilter('BOOKED')}>
                <div className="stat-icon booked"><i className="fas fa-calendar-check"></i></div>
                <div className="stat-info">
                  <h3>{stats.booked}</h3>
                  <p>Confirmed Bookings</p>
                </div>
              </div>
            </div>

            {/* Action Bar: Tabs & Search */}
            <div className="dashboard-controls">
              <div className="status-tabs">
                {['ALL', 'PENDING', 'CONTACTED', 'BOOKED', 'ARCHIVED'].map((tab) => (
                  <button
                    key={tab}
                    className={`tab-btn ${statusFilter === tab ? 'active' : ''}`}
                    onClick={() => setStatusFilter(tab)}
                  >
                    {tab.charAt(0) + tab.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>

              <div className="controls-right">
                <div className="search-box">
                  <i className="fas fa-search"></i>
                  <input
                    type="text"
                    placeholder="Search name, phone, email, event..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button className="clear-search" onClick={() => setSearchQuery('')}>
                      <i className="fas fa-times"></i>
                    </button>
                  )}
                </div>
                <button className="refresh-btn" onClick={fetchData} title="Refresh data">
                  <i className="fas fa-sync-alt"></i>
                </button>
              </div>
            </div>

            {error && (
              <div className="admin-alert error">
                <i className="fas fa-exclamation-triangle"></i> {error}
              </div>
            )}

            {/* Enquiries Table */}
            <div className="table-card">
              {loading ? (
                <div className="table-loading">
                  <i className="fas fa-spinner fa-spin"></i> Loading enquiries...
                </div>
              ) : filteredEnquiries.length === 0 ? (
                <div className="table-empty">
                  <i className="fas fa-folder-open"></i>
                  <h4>No enquiries found</h4>
                  <p>
                    {searchQuery
                      ? 'No results matched your search term.'
                      : `There are currently no enquiries marked as ${statusFilter}.`}
                  </p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="enquiries-table">
                    <thead>
                      <tr>
                        <th>Date & Time</th>
                        <th>Customer Name</th>
                        <th>Contact</th>
                        <th>Event Type</th>
                        <th>Message</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredEnquiries.map((item) => {
                        const cleanPhone = getCleanPhone(item.phone);
                        const dateFormatted = new Date(item.created_at).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        });

                        return (
                          <tr key={item.id} className={`row-status-${item.status.toLowerCase()}`}>
                            <td className="cell-date">
                              <span>{dateFormatted}</span>
                              <span className="row-id">#{item.id}</span>
                            </td>
                            <td className="cell-name">
                              <strong>{item.name}</strong>
                            </td>
                            <td className="cell-contact">
                              <div className="contact-links">
                                {item.email && (
                                  <a href={`mailto:${item.email}`} title={item.email} className="email-link">
                                    <i className="fas fa-envelope"></i> {item.email}
                                  </a>
                                )}
                                {item.phone && (
                                  <a href={`tel:${item.phone}`} className="phone-link">
                                    <i className="fas fa-phone"></i> {item.phone}
                                  </a>
                                )}
                              </div>
                            </td>
                            <td className="cell-subject">
                              <span className="event-badge">
                                {item.subject || 'General Inquiry'}
                              </span>
                            </td>
                            <td className="cell-message">
                              <p className="message-snippet" title={item.message}>
                                {item.message}
                              </p>
                              {item.message && item.message.length > 60 && (
                                <button
                                  className="view-full-msg"
                                  onClick={() => setSelectedMessage(item)}
                                >
                                  Read More
                                </button>
                              )}
                            </td>
                            <td className="cell-status">
                              <select
                                className={`status-select status-${item.status.toLowerCase()}`}
                                value={item.status}
                                disabled={updatingId === item.id}
                                onChange={(e) => handleStatusChange(item.id, e.target.value)}
                              >
                                <option value="PENDING">Pending</option>
                                <option value="CONTACTED">Contacted</option>
                                <option value="BOOKED">Booked</option>
                                <option value="ARCHIVED">Archived</option>
                              </select>
                            </td>
                            <td className="cell-actions">
                              <div className="action-btns">
                                {cleanPhone && (
                                  <>
                                    <a
                                      href={`https://wa.me/91${cleanPhone}?text=Hello%20${encodeURIComponent(item.name)},%20thank%20you%20for%20reaching%20out%20to%207Story%20Event%20DJ!`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="action-btn wa-btn"
                                      title="Chat on WhatsApp"
                                    >
                                      <i className="fab fa-whatsapp"></i>
                                    </a>
                                    <a
                                      href={`tel:${cleanPhone}`}
                                      className="action-btn call-btn"
                                      title="Call Customer"
                                    >
                                      <i className="fas fa-phone-alt"></i>
                                    </a>
                                  </>
                                )}
                                <button
                                  className="action-btn delete-btn"
                                  onClick={() => handleDelete(item.id)}
                                  title="Delete Enquiry"
                                >
                                  <i className="fas fa-trash-alt"></i>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Message Modal */}
      {selectedMessage && (
        <div className="modal-backdrop" onClick={() => setSelectedMessage(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Enquiry Details #{selectedMessage.id}</h3>
              <button className="modal-close" onClick={() => setSelectedMessage(null)}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="modal-body">
              <div className="modal-info-row">
                <strong>Client:</strong> {selectedMessage.name}
              </div>
              <div className="modal-info-row">
                <strong>Email:</strong> {selectedMessage.email}
              </div>
              <div className="modal-info-row">
                <strong>Phone:</strong> {selectedMessage.phone || 'N/A'}
              </div>
              <div className="modal-info-row">
                <strong>Event Type:</strong> {selectedMessage.subject || 'General'}
              </div>
              <div className="modal-message-box">
                <strong>Message:</strong>
                <p>{selectedMessage.message}</p>
              </div>
            </div>
            <div className="modal-footer">
              {selectedMessage.phone && (
                <a
                  href={`https://wa.me/91${getCleanPhone(selectedMessage.phone)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-whatsapp"
                >
                  <i className="fab fa-whatsapp"></i> Open WhatsApp
                </a>
              )}
              <button className="btn-secondary" onClick={() => setSelectedMessage(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
