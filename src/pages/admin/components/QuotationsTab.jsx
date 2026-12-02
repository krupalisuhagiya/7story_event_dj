import React, { useState, useEffect, useCallback } from 'react';

function QuotationsTab({ apiBase, token }) {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [previewQuote, setPreviewQuote] = useState(null);

  const [formData, setFormData] = useState({
    quotation_number: '',
    client_name: '',
    client_phone: '',
    client_email: '',
    event_type: 'Luxury Wedding',
    event_date: '',
    items: [
      { name: 'Dual JBL VTX Line Array Sound Setup', qty: 1, rate: 45000, amount: 45000 },
      { name: 'Truss Stage Lighting & Moving Beams (8x Sharpies)', qty: 1, rate: 25000, amount: 25000 },
      { name: 'Cold Pyro Guns & Heavy Dry-Ice Fog (Entry Setup)', qty: 2, rate: 6000, amount: 12000 },
      { name: 'DJ Gopal Live Performance & Sound Engineer', qty: 1, rate: 35000, amount: 35000 },
    ],
    discount: 5000,
    advance_amount: 50000,
    terms_conditions: `1. 50% advance required to confirm and block equipment/crew for the date.
2. Continuous power supply (generator or venue power) must be arranged by the client/venue.
3. Sound equipment setup requires access to the venue at least 4 hours prior to the event.
4. Remaining balance must be cleared on the event day before the performance begins.`,
    status: 'DRAFT',
  });

  const fetchQuotations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/quotations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setQuotations(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching quotations:', err);
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    fetchQuotations();
  }, [fetchQuotations]);

  const openNewModal = async () => {
    try {
      const res = await fetch(`${apiBase}/quotations/next-number`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const nextNum = data.quotation_number || `7S-${new Date().getFullYear()}-001`;

      setFormData({
        quotation_number: nextNum,
        client_name: '',
        client_phone: '',
        client_email: '',
        event_type: 'Luxury Wedding',
        event_date: new Date().toISOString().split('T')[0],
        items: [
          { name: 'Dual JBL VTX Line Array Sound Setup', qty: 1, rate: 45000, amount: 45000 },
          { name: 'Truss Stage Lighting & Moving Beams (8x Sharpies)', qty: 1, rate: 25000, amount: 25000 },
          { name: 'Cold Pyro Guns & Heavy Dry-Ice Fog (Entry Setup)', qty: 2, rate: 6000, amount: 12000 },
          { name: 'DJ Gopal Live Performance & Sound Engineer', qty: 1, rate: 35000, amount: 35000 },
        ],
        discount: 5000,
        advance_amount: 50000,
        terms_conditions: `1. 50% advance required to confirm and block equipment/crew for the date.
2. Continuous power supply (generator or venue power) must be arranged by the client/venue.
3. Sound equipment setup requires access to the venue at least 4 hours prior to the event.
4. Remaining balance must be cleared on the event day before the performance begins.`,
        status: 'DRAFT',
      });
      setShowCreateModal(true);
    } catch (err) {
      console.error('Error getting next number:', err);
    }
  };

  // Line item handlers
  const handleItemChange = (index, field, value) => {
    const updated = [...formData.items];
    updated[index][field] = value;
    if (field === 'qty' || field === 'rate') {
      const q = parseFloat(updated[index].qty) || 0;
      const r = parseFloat(updated[index].rate) || 0;
      updated[index].amount = q * r;
    }
    setFormData({ ...formData, items: updated });
  };

  const addItemRow = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { name: '', qty: 1, rate: 0, amount: 0 }],
    });
  };

  const removeItemRow = (index) => {
    if (formData.items.length === 1) return;
    const updated = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: updated });
  };

  const calculateSubtotal = () => {
    return formData.items.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  };

  const calculateTotal = () => {
    const sub = calculateSubtotal();
    const disc = parseFloat(formData.discount) || 0;
    return Math.max(0, sub - disc);
  };

  const calculateBalance = () => {
    const tot = calculateTotal();
    const adv = parseFloat(formData.advance_amount) || 0;
    return Math.max(0, tot - adv);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const subtotal = calculateSubtotal();
      const total = calculateTotal();
      const balance = calculateBalance();

      const payload = {
        ...formData,
        subtotal,
        total_amount: total,
        balance_amount: balance,
      };

      const res = await fetch(`${apiBase}/quotations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        setShowCreateModal(false);
        fetchQuotations();
      } else {
        alert(data.message || 'Failed to save quotation');
      }
    } catch (err) {
      alert('Error creating quotation: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this quotation?')) return;
    try {
      const res = await fetch(`${apiBase}/quotations/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) fetchQuotations();
    } catch (err) {
      alert('Error deleting quotation: ' + err.message);
    }
  };

  // WhatsApp share builder
  const shareWhatsApp = (quote) => {
    const cleanPhone = quote.client_phone ? quote.client_phone.replace(/\D/g, '') : '';
    const itemsText = Array.isArray(quote.items)
      ? quote.items.map((it, i) => `${i + 1}. ${it.name} - ₹${parseFloat(it.amount).toLocaleString('en-IN')}`).join('\n')
      : '';

    const text = `*7STORY EVENT DJ & SOUND*
*Event Proposal & Quotation*
Ref: ${quote.quotation_number}

Dear *${quote.client_name}*,
Thank you for reaching out to 7Story Event DJ. Here is the custom package breakdown for your *${quote.event_type}*:

*Services Included:*
${itemsText}

*Total Package:* ₹${parseFloat(quote.total_amount).toLocaleString('en-IN')}
*Advance Required:* ₹${parseFloat(quote.advance_amount).toLocaleString('en-IN')}
*Balance Payable:* ₹${parseFloat(quote.balance_amount).toLocaleString('en-IN')}

Office: A-5 Krishna Park, Punagam, Surat
Contact: +91 75728 83241`;

    const url = cleanPhone
      ? `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const filteredQuotes = quotations.filter((q) => {
    if (statusFilter !== 'ALL' && q.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const s = searchQuery.toLowerCase();
      return (
        (q.quotation_number && q.quotation_number.toLowerCase().includes(s)) ||
        (q.client_name && q.client_name.toLowerCase().includes(s)) ||
        (q.client_phone && q.client_phone.includes(s))
      );
    }
    return true;
  });

  return (
    <div className="tab-pane-content">
      {/* Header */}
      <div className="tab-header-row">
        <div>
          <h3>Quotations & Invoice Generator</h3>
          <p className="tab-subtitle">Build customized proposals, calculate DJ equipment packages, and share via WhatsApp.</p>
        </div>
        <div className="tab-header-actions">
          <button className="primary-add-btn" onClick={openNewModal}>
            <i className="fas fa-file-invoice"></i> Create New Quotation
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="table-filter-bar" style={{ marginBottom: '20px' }}>
        <div className="status-tabs">
          {['ALL', 'DRAFT', 'SENT', 'ACCEPTED', 'DECLINED'].map((st) => (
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
            placeholder="Search quote # or client name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Quotations Table */}
      <div className="table-card">
        {loading ? (
          <div className="table-loading"><i className="fas fa-spinner fa-spin"></i> Loading quotations...</div>
        ) : filteredQuotes.length === 0 ? (
          <div className="table-empty">
            <i className="fas fa-file-invoice-dollar"></i>
            <h4>No quotations found</h4>
            <p>Click "Create New Quotation" to build your first event proposal.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="enquiries-table">
              <thead>
                <tr>
                  <th>Quote #</th>
                  <th>Client</th>
                  <th>Event Date & Type</th>
                  <th>Financial Breakdown</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredQuotes.map((q) => (
                  <tr key={q.id}>
                    <td className="cell-date">
                      <strong>{q.quotation_number}</strong>
                      <span className="row-id">
                        {q.created_at ? new Date(q.created_at).toLocaleDateString('en-IN') : ''}
                      </span>
                    </td>
                    <td className="cell-name">
                      <strong>{q.client_name}</strong>
                      {q.client_phone && (
                        <div className="phone-link"><i className="fas fa-phone"></i> {q.client_phone}</div>
                      )}
                    </td>
                    <td>
                      <div><strong>{q.event_type}</strong></div>
                      <small style={{ color: '#64748b' }}>
                        {q.event_date ? new Date(q.event_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Date TBD'}
                      </small>
                    </td>
                    <td>
                      <div>Total: <strong>₹{parseFloat(q.total_amount).toLocaleString('en-IN')}</strong></div>
                      <small style={{ color: '#16a34a' }}>Adv: ₹{parseFloat(q.advance_amount || 0).toLocaleString('en-IN')}</small>
                      <small style={{ color: '#dc2626', display: 'block' }}>Due: ₹{parseFloat(q.balance_amount || 0).toLocaleString('en-IN')}</small>
                    </td>
                    <td>
                      <span className={`status-select status-${q.status.toLowerCase()}`}>
                        {q.status}
                      </span>
                    </td>
                    <td className="cell-actions">
                      <div className="action-btns">
                        <button
                          className="action-btn"
                          style={{ background: '#e0f2fe', color: '#0369a1' }}
                          onClick={() => setPreviewQuote(q)}
                          title="Preview & Print PDF Quotation"
                        >
                          <i className="fas fa-print"></i>
                        </button>
                        <button
                          className="action-btn wa-btn"
                          onClick={() => shareWhatsApp(q)}
                          title="Share Proposal on WhatsApp"
                        >
                          <i className="fab fa-whatsapp"></i>
                        </button>
                        <button
                          className="action-btn delete-btn"
                          onClick={() => handleDelete(q.id)}
                          title="Delete Quotation"
                        >
                          <i className="fas fa-trash-alt"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Quotation Modal */}
      {showCreateModal && (
        <div className="modal-backdrop" onClick={() => setShowCreateModal(false)}>
          <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Create Event Quotation #{formData.quotation_number}</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}><i className="fas fa-times"></i></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="modal-form-grid">
                  <div className="admin-form-group">
                    <label>Client Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Anand Patel"
                      value={formData.client_name}
                      onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
                    />
                  </div>
                  <div className="admin-form-group">
                    <label>Client Phone *</label>
                    <input
                      type="tel"
                      required
                      placeholder="10-digit phone number"
                      value={formData.client_phone}
                      onChange={(e) => setFormData({ ...formData, client_phone: e.target.value })}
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
                      <option>Corporate Gala</option>
                      <option>DJ Night</option>
                      <option>Engagement</option>
                      <option>Dayro</option>
                    </select>
                  </div>
                  <div className="admin-form-group">
                    <label>Event Date</label>
                    <input
                      type="date"
                      value={formData.event_date}
                      onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                    />
                  </div>
                </div>

                {/* Line Items Table */}
                <div style={{ marginTop: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label style={{ fontWeight: 600, color: '#1e293b' }}>Sound, Lighting & DJ Line Items</label>
                    <button type="button" onClick={addItemRow} className="btn-secondary" style={{ padding: '4px 10px', fontSize: '12px' }}>
                      <i className="fas fa-plus"></i> Add Item
                    </button>
                  </div>

                  <table className="quote-items-table">
                    <thead>
                      <tr>
                        <th>Service / Equipment</th>
                        <th style={{ width: '80px' }}>Qty</th>
                        <th style={{ width: '120px' }}>Rate (₹)</th>
                        <th style={{ width: '120px' }}>Amount (₹)</th>
                        <th style={{ width: '40px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {formData.items.map((item, idx) => (
                        <tr key={idx}>
                          <td>
                            <input
                              type="text"
                              required
                              placeholder="Service or Equipment name"
                              value={item.name}
                              onChange={(e) => handleItemChange(idx, 'name', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="1"
                              value={item.qty}
                              onChange={(e) => handleItemChange(idx, 'qty', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              value={item.rate}
                              onChange={(e) => handleItemChange(idx, 'rate', e.target.value)}
                            />
                          </td>
                          <td>
                            <strong>₹{(item.amount || 0).toLocaleString('en-IN')}</strong>
                          </td>
                          <td>
                            {formData.items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeItemRow(idx)}
                                style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                              >
                                <i className="fas fa-trash"></i>
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Summary calculation */}
                <div className="quote-summary-grid">
                  <div>
                    <div className="admin-form-group">
                      <label>Terms & Conditions</label>
                      <textarea
                        rows={4}
                        value={formData.terms_conditions}
                        onChange={(e) => setFormData({ ...formData, terms_conditions: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="quote-calc-box">
                    <div className="calc-row">
                      <span>Subtotal:</span>
                      <strong>₹{calculateSubtotal().toLocaleString('en-IN')}</strong>
                    </div>
                    <div className="calc-row">
                      <span>Special Discount (₹):</span>
                      <input
                        type="number"
                        min="0"
                        style={{ width: '100px', padding: '4px', textAlign: 'right' }}
                        value={formData.discount}
                        onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                      />
                    </div>
                    <div className="calc-row total-row">
                      <span>Grand Total:</span>
                      <strong style={{ color: '#cf2e2e', fontSize: '18px' }}>
                        ₹{calculateTotal().toLocaleString('en-IN')}
                      </strong>
                    </div>
                    <div className="calc-row">
                      <span>Advance Amount (₹):</span>
                      <input
                        type="number"
                        min="0"
                        style={{ width: '100px', padding: '4px', textAlign: 'right' }}
                        value={formData.advance_amount}
                        onChange={(e) => setFormData({ ...formData, advance_amount: e.target.value })}
                      />
                    </div>
                    <div className="calc-row" style={{ color: '#dc2626' }}>
                      <span>Balance Due:</span>
                      <strong>₹{calculateBalance().toLocaleString('en-IN')}</strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="primary-add-btn">Save Quotation</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Print-Ready PDF Preview Modal */}
      {previewQuote && (
        <div className="modal-backdrop" onClick={() => setPreviewQuote(null)}>
          <div className="modal-card print-preview-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header no-print">
              <h3>Quotation #{previewQuote.quotation_number}</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  className="primary-add-btn"
                  onClick={() => window.print()}
                  style={{ padding: '6px 14px', fontSize: '13px' }}
                >
                  <i className="fas fa-print"></i> Print / Save PDF
                </button>
                <button className="modal-close" onClick={() => setPreviewQuote(null)}>
                  <i className="fas fa-times"></i>
                </button>
              </div>
            </div>

            <div className="printable-quotation-doc" id="printable-quote">
              <div className="quote-doc-header">
                <div>
                  <h1 className="quote-brand">7STORY EVENT DJ</h1>
                  <p className="quote-tagline">Sound System | Stage Lighting | Truss Setup | Special FX</p>
                  <p className="quote-address">A-5 Krishna Park, Punagam, Surat - 395010 | Phone: +91 75728 83241</p>
                </div>
                <div className="quote-meta">
                  <h2>QUOTATION</h2>
                  <div><strong>Ref:</strong> {previewQuote.quotation_number}</div>
                  <div><strong>Date:</strong> {new Date(previewQuote.created_at).toLocaleDateString('en-IN')}</div>
                  <div><strong>Status:</strong> {previewQuote.status}</div>
                </div>
              </div>

              <div className="quote-client-card">
                <div>
                  <strong>Billed To:</strong>
                  <h4>{previewQuote.client_name}</h4>
                  <div>Phone: {previewQuote.client_phone || 'N/A'}</div>
                  {previewQuote.client_email && <div>Email: {previewQuote.client_email}</div>}
                </div>
                <div>
                  <strong>Event Information:</strong>
                  <div>Type: <strong>{previewQuote.event_type}</strong></div>
                  <div>
                    Date: <strong>{previewQuote.event_date ? new Date(previewQuote.event_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }) : 'TBD'}</strong>
                  </div>
                </div>
              </div>

              <table className="quote-doc-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Service & Sound Equipment Description</th>
                    <th>Qty</th>
                    <th>Rate</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {(Array.isArray(previewQuote.items) ? previewQuote.items : []).map((it, idx) => (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td><strong>{it.name}</strong></td>
                      <td>{it.qty}</td>
                      <td>₹{parseFloat(it.rate || 0).toLocaleString('en-IN')}</td>
                      <td>₹{parseFloat(it.amount || 0).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="quote-doc-totals">
                <div className="quote-terms-section">
                  <strong>Terms & Conditions:</strong>
                  <pre>{previewQuote.terms_conditions}</pre>
                </div>

                <div className="quote-totals-box">
                  <div className="tot-row"><span>Subtotal:</span> ₹{parseFloat(previewQuote.subtotal || 0).toLocaleString('en-IN')}</div>
                  {parseFloat(previewQuote.discount) > 0 && (
                    <div className="tot-row"><span>Discount:</span> -₹{parseFloat(previewQuote.discount).toLocaleString('en-IN')}</div>
                  )}
                  <div className="tot-row grand-total"><span>Grand Total:</span> ₹{parseFloat(previewQuote.total_amount || 0).toLocaleString('en-IN')}</div>
                  <div className="tot-row adv-row"><span>Advance Amount:</span> ₹{parseFloat(previewQuote.advance_amount || 0).toLocaleString('en-IN')}</div>
                  <div className="tot-row due-row"><span>Balance Due:</span> ₹{parseFloat(previewQuote.balance_amount || 0).toLocaleString('en-IN')}</div>
                </div>
              </div>

              <div className="quote-doc-footer">
                <div>
                  <p><strong>Bank / UPI Details:</strong></p>
                  <p>A/C Name: 7Story Event DJ | Google Pay / PhonePe: +91 75728 83241</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p>Authorized Signature</p>
                  <h4 style={{ margin: '20px 0 0 0', color: '#1e293b' }}>7Story Events Management</h4>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default QuotationsTab;
