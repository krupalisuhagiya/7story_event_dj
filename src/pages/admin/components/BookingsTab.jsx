import React, { useState, useEffect, useCallback } from 'react';

function BookingsTab({ apiBase, token }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar' or 'list'
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);
  const [conflictWarning, setConflictWarning] = useState(null);

  const [formData, setFormData] = useState({
    client_name: '',
    client_phone: '',
    client_email: '',
    event_title: '',
    event_type: 'Luxury Wedding',
    event_date: '',
    start_time: '18:00',
    end_time: '23:30',
    venue_name: '',
    venue_address: '',
    status: 'CONFIRMED',
    total_amount: '',
    advance_paid: '',
    setup_notes: '',
  });

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/bookings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setBookings(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching bookings:', err);
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Check date conflicts when selecting a date
  const checkConflict = async (dateStr, excludeId = null) => {
    if (!dateStr) return;
    try {
      const url = `${apiBase}/bookings/conflicts?date=${dateStr}${excludeId ? `&excludeId=${excludeId}` : ''}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.hasConflict) {
        setConflictWarning(
          `Alert: ${data.conflictCount} existing event(s) already scheduled on this date: ${data.conflicts.map(c => `${c.event_title} (${c.status})`).join(', ')}`
        );
      } else {
        setConflictWarning(null);
      }
    } catch (err) {
      console.error('Conflict check error:', err);
    }
  };

  const handleDateChange = (dateStr) => {
    setFormData(prev => ({ ...prev, event_date: dateStr }));
    checkConflict(dateStr, editingBooking?.id);
  };

  const openNewModal = (dateStr = '') => {
    setEditingBooking(null);
    setConflictWarning(null);
    const initialDate = dateStr || new Date().toISOString().split('T')[0];
    setFormData({
      client_name: '',
      client_phone: '',
      client_email: '',
      event_title: '',
      event_type: 'Luxury Wedding',
      event_date: initialDate,
      start_time: '18:00',
      end_time: '23:30',
      venue_name: '',
      venue_address: '',
      status: 'CONFIRMED',
      total_amount: '',
      advance_paid: '',
      setup_notes: '',
    });
    checkConflict(initialDate);
    setShowModal(true);
  };

  const openEditModal = (booking) => {
    setEditingBooking(booking);
    setConflictWarning(null);
    setFormData({
      client_name: booking.client_name || '',
      client_phone: booking.client_phone || '',
      client_email: booking.client_email || '',
      event_title: booking.event_title || '',
      event_type: booking.event_type || 'Luxury Wedding',
      event_date: booking.event_date ? booking.event_date.split('T')[0] : '',
      start_time: booking.start_time || '18:00',
      end_time: booking.end_time || '23:30',
      venue_name: booking.venue_name || '',
      venue_address: booking.venue_address || '',
      status: booking.status || 'CONFIRMED',
      total_amount: booking.total_amount || '',
      advance_paid: booking.advance_paid || '',
      setup_notes: booking.setup_notes || '',
    });
    checkConflict(booking.event_date.split('T')[0], booking.id);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const url = editingBooking 
        ? `${apiBase}/bookings/${editingBooking.id}` 
        : `${apiBase}/bookings`;
      const method = editingBooking ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (data.success) {
        setShowModal(false);
        fetchBookings();
      } else {
        alert(data.message || 'Failed to save booking');
      }
    } catch (err) {
      alert('Error saving booking: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this booking?')) return;
    try {
      const res = await fetch(`${apiBase}/bookings/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        fetchBookings();
      }
    } catch (err) {
      alert('Error deleting booking: ' + err.message);
    }
  };

  // Calendar math
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const todayMonth = () => setCurrentDate(new Date());

  // Filter bookings
  const filteredBookings = bookings.filter((b) => {
    if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        (b.client_name && b.client_name.toLowerCase().includes(q)) ||
        (b.client_phone && b.client_phone.includes(q)) ||
        (b.event_title && b.event_title.toLowerCase().includes(q)) ||
        (b.venue_name && b.venue_name.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="tab-pane-content">
      {/* Top Controls */}
      <div className="tab-header-row">
        <div>
          <h3>Event Booking & Calendar</h3>
          <p className="tab-subtitle">Schedule events, manage DJ crew & sound equipment, and prevent double-booking.</p>
        </div>
        <div className="tab-header-actions">
          <div className="view-mode-toggle">
            <button
              className={`toggle-btn ${viewMode === 'calendar' ? 'active' : ''}`}
              onClick={() => setViewMode('calendar')}
            >
              <i className="fas fa-calendar-alt"></i> Calendar
            </button>
            <button
              className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <i className="fas fa-list"></i> List View
            </button>
          </div>
          <button className="primary-add-btn" onClick={() => openNewModal()}>
            <i className="fas fa-plus"></i> New Booking
          </button>
        </div>
      </div>

      {/* Calendar View */}
      {viewMode === 'calendar' ? (
        <div className="calendar-container">
          <div className="calendar-nav-bar">
            <h4>{monthName}</h4>
            <div className="calendar-nav-buttons">
              <button onClick={prevMonth} className="btn-cal-nav"><i className="fas fa-chevron-left"></i></button>
              <button onClick={todayMonth} className="btn-cal-today">Today</button>
              <button onClick={nextMonth} className="btn-cal-nav"><i className="fas fa-chevron-right"></i></button>
            </div>
          </div>

          <div className="calendar-grid">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="calendar-day-header">{d}</div>
            ))}

            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`empty-${i}`} className="calendar-cell empty"></div>
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayBookings = bookings.filter(b => b.event_date && b.event_date.split('T')[0] === dateKey);
              const isToday = new Date().toISOString().split('T')[0] === dateKey;

              return (
                <div
                  key={day}
                  className={`calendar-cell ${isToday ? 'today' : ''} ${dayBookings.length > 1 ? 'cell-conflict' : ''}`}
                  onClick={() => openNewModal(dateKey)}
                >
                  <div className="calendar-date-number">{day}</div>
                  <div className="calendar-events-list">
                    {dayBookings.map(b => (
                      <div
                        key={b.id}
                        className={`calendar-event-chip status-${b.status.toLowerCase()}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(b);
                        }}
                        title={`${b.event_title} (${b.client_name}) - ${b.status}`}
                      >
                        <span className="chip-time">{b.start_time || 'Event'}</span>
                        <span className="chip-title">{b.event_title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* List View */
        <div className="table-card">
          <div className="table-filter-bar">
            <div className="status-tabs">
              {['ALL', 'CONFIRMED', 'TENTATIVE', 'COMPLETED', 'CANCELLED'].map((st) => (
                <button
                  key={st}
                  className={`tab-btn ${statusFilter === st ? 'active' : ''}`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st.charAt(0) + st.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
            <div className="search-box">
              <i className="fas fa-search"></i>
              <input
                type="text"
                placeholder="Search client, event, venue..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="table-responsive">
            <table className="enquiries-table">
              <thead>
                <tr>
                  <th>Event Date</th>
                  <th>Client Name</th>
                  <th>Event Details</th>
                  <th>Venue</th>
                  <th>Financials</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '40px' }}>
                      No bookings found for the selected criteria.
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((b) => (
                    <tr key={b.id}>
                      <td className="cell-date">
                        <strong>{b.event_date ? new Date(b.event_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}</strong>
                        <span className="row-id">{b.start_time || ''} - {b.end_time || ''}</span>
                      </td>
                      <td className="cell-name">
                        <strong>{b.client_name}</strong>
                        <div className="contact-links">
                          {b.client_phone && (
                            <a href={`tel:${b.client_phone}`} className="phone-link">
                              <i className="fas fa-phone"></i> {b.client_phone}
                            </a>
                          )}
                        </div>
                      </td>
                      <td>
                        <strong>{b.event_title}</strong>
                        <div><span className="event-badge">{b.event_type}</span></div>
                      </td>
                      <td>
                        <div><strong>{b.venue_name || 'TBD'}</strong></div>
                        <small style={{ color: '#64748b' }}>{b.venue_address || ''}</small>
                      </td>
                      <td>
                        <div>Total: ₹{parseFloat(b.total_amount || 0).toLocaleString('en-IN')}</div>
                        <small style={{ color: '#16a34a' }}>Adv: ₹{parseFloat(b.advance_paid || 0).toLocaleString('en-IN')}</small>
                        <small style={{ color: '#dc2626', display: 'block' }}>Due: ₹{parseFloat(b.balance_due || 0).toLocaleString('en-IN')}</small>
                      </td>
                      <td>
                        <span className={`status-select status-${b.status.toLowerCase()}`}>
                          {b.status}
                        </span>
                      </td>
                      <td className="cell-actions">
                        <div className="action-btns">
                          {b.client_phone && (
                            <a
                              href={`https://wa.me/91${b.client_phone.replace(/\D/g, '')}?text=Hello%20${encodeURIComponent(b.client_name)},%20regarding%20your%20booking%20for%20${encodeURIComponent(b.event_title)}...`}
                              target="_blank"
                              rel="noreferrer"
                              className="action-btn wa-btn"
                              title="Chat on WhatsApp"
                            >
                              <i className="fab fa-whatsapp"></i>
                            </a>
                          )}
                          <button
                            className="action-btn"
                            style={{ background: '#e0e7ff', color: '#4338ca' }}
                            onClick={() => openEditModal(b)}
                            title="Edit Booking"
                          >
                            <i className="fas fa-edit"></i>
                          </button>
                          <button
                            className="action-btn delete-btn"
                            onClick={() => handleDelete(b.id)}
                            title="Delete Booking"
                          >
                            <i className="fas fa-trash-alt"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Booking Modal */}
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingBooking ? `Edit Booking #${editingBooking.id}` : 'Schedule New Event Booking'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}><i className="fas fa-times"></i></button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {conflictWarning && (
                  <div className="admin-alert error" style={{ margin: '0 0 16px 0', fontSize: '13px' }}>
                    <i className="fas fa-exclamation-triangle"></i> {conflictWarning}
                  </div>
                )}

                <div className="modal-form-grid">
                  <div className="admin-form-group">
                    <label>Client Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.client_name}
                      onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
                      placeholder="e.g. Ramesh Patel"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Client Phone *</label>
                    <input
                      type="tel"
                      required
                      value={formData.client_phone}
                      onChange={(e) => setFormData({ ...formData, client_phone: e.target.value })}
                      placeholder="10-digit number"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Event Title *</label>
                    <input
                      type="text"
                      required
                      value={formData.event_title}
                      onChange={(e) => setFormData({ ...formData, event_title: e.target.value })}
                      placeholder="e.g. Patel Family Sangeet & DJ Night"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Event Type</label>
                    <select
                      value={formData.event_type}
                      onChange={(e) => setFormData({ ...formData, event_type: e.target.value })}
                    >
                      <option>Luxury Wedding</option>
                      <option>Sangeet & Garba</option>
                      <option>Engagement</option>
                      <option>DJ Night / Club Event</option>
                      <option>Corporate Gala</option>
                      <option>Dayro / Traditional</option>
                      <option>Other</option>
                    </select>
                  </div>

                  <div className="admin-form-group">
                    <label>Event Date *</label>
                    <input
                      type="date"
                      required
                      value={formData.event_date}
                      onChange={(e) => handleDateChange(e.target.value)}
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Timings (Start - End)</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="time"
                        value={formData.start_time}
                        onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                      />
                      <input
                        type="time"
                        value={formData.end_time}
                        onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="admin-form-group">
                    <label>Venue Name</label>
                    <input
                      type="text"
                      value={formData.venue_name}
                      onChange={(e) => setFormData({ ...formData, venue_name: e.target.value })}
                      placeholder="e.g. Avadh Utopia, Surat"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Booking Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    >
                      <option value="CONFIRMED">CONFIRMED (Date Locked)</option>
                      <option value="TENTATIVE">TENTATIVE (Pending Advance)</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </div>

                  <div className="admin-form-group">
                    <label>Total Package Amount (₹)</label>
                    <input
                      type="number"
                      value={formData.total_amount}
                      onChange={(e) => setFormData({ ...formData, total_amount: e.target.value })}
                      placeholder="e.g. 150000"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Advance Received (₹)</label>
                    <input
                      type="number"
                      value={formData.advance_paid}
                      onChange={(e) => setFormData({ ...formData, advance_paid: e.target.value })}
                      placeholder="e.g. 50000"
                    />
                  </div>
                </div>

                <div className="admin-form-group" style={{ marginTop: '12px' }}>
                  <label>Sound, Truss & DJ Setup Notes</label>
                  <textarea
                    rows={3}
                    value={formData.setup_notes}
                    onChange={(e) => setFormData({ ...formData, setup_notes: e.target.value })}
                    placeholder="Specify equipment: e.g. 4x JBL Line Array tops, 2x dual 18' subs, 8x Sharpie moving beams, 2x Cold Pyro machines, Pioneer CDJ-3000 console."
                  ></textarea>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary-add-btn">
                  {editingBooking ? 'Save Changes' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default BookingsTab;
