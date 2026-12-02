import { query } from '../config/db.js';

export const checkDateConflicts = async (eventDate, excludeId = null) => {
  let sql = `
    SELECT id, client_name, event_title, event_type, status, start_time, end_time, venue_name
    FROM bookings
    WHERE event_date = $1 AND status IN ('CONFIRMED', 'TENTATIVE')
  `;
  const params = [eventDate];

  if (excludeId) {
    params.push(excludeId);
    sql += ` AND id != $2`;
  }

  const { rows } = await query(sql, params);
  return {
    hasConflict: rows.length > 0,
    conflictCount: rows.length,
    conflicts: rows,
  };
};

export const getBookings = async ({ startDate, endDate, status, search } = {}) => {
  let sql = 'SELECT * FROM bookings';
  const conditions = [];
  const params = [];

  if (startDate) {
    params.push(startDate);
    conditions.push(`event_date >= $${params.length}`);
  }

  if (endDate) {
    params.push(endDate);
    conditions.push(`event_date <= $${params.length}`);
  }

  if (status && status !== 'ALL') {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }

  if (search && search.trim()) {
    params.push(`%${search.trim().toLowerCase()}%`);
    const p = `$${params.length}`;
    conditions.push(`(LOWER(client_name) LIKE ${p} OR LOWER(client_phone) LIKE ${p} OR LOWER(event_title) LIKE ${p} OR LOWER(venue_name) LIKE ${p})`);
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  sql += ' ORDER BY event_date ASC, start_time ASC';
  const { rows } = await query(sql, params);
  return rows;
};

export const getBookingById = async (id) => {
  const { rows } = await query('SELECT * FROM bookings WHERE id = $1', [id]);
  return rows[0] || null;
};

export const createBooking = async ({
  enquiry_id,
  client_name,
  client_phone,
  client_email,
  event_title,
  event_type,
  event_date,
  start_time,
  end_time,
  venue_name,
  venue_address,
  status = 'CONFIRMED',
  total_amount = 0,
  advance_paid = 0,
  setup_notes,
}) => {
  const total = parseFloat(total_amount) || 0;
  const advance = parseFloat(advance_paid) || 0;
  const balance = Math.max(0, total - advance);

  const sql = `
    INSERT INTO bookings (
      enquiry_id, client_name, client_phone, client_email,
      event_title, event_type, event_date, start_time, end_time,
      venue_name, venue_address, status, total_amount, advance_paid, balance_due,
      setup_notes, created_at, updated_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING *;
  `;

  const values = [
    enquiry_id || null,
    client_name.trim(),
    client_phone.trim(),
    client_email ? client_email.trim() : null,
    event_title.trim(),
    event_type.trim(),
    event_date,
    start_time || null,
    end_time || null,
    venue_name ? venue_name.trim() : null,
    venue_address ? venue_address.trim() : null,
    status,
    total,
    advance,
    balance,
    setup_notes ? setup_notes.trim() : null,
  ];

  const { rows } = await query(sql, values);

  // If created from an enquiry, auto-update enquiry status to BOOKED
  if (enquiry_id) {
    await query("UPDATE enquiries SET status = 'BOOKED', updated_at = CURRENT_TIMESTAMP WHERE id = $1", [enquiry_id]);
  }

  return rows[0];
};

export const updateBooking = async (id, fields = {}) => {
  const validKeys = [
    'client_name', 'client_phone', 'client_email', 'event_title',
    'event_type', 'event_date', 'start_time', 'end_time', 'venue_name',
    'venue_address', 'status', 'total_amount', 'advance_paid', 'balance_due', 'setup_notes'
  ];

  const updates = [];
  const params = [];

  // Calculate balance if amounts are updated
  if (fields.total_amount !== undefined || fields.advance_paid !== undefined) {
    const existing = await getBookingById(id);
    if (existing) {
      const total = fields.total_amount !== undefined ? parseFloat(fields.total_amount) : parseFloat(existing.total_amount);
      const advance = fields.advance_paid !== undefined ? parseFloat(fields.advance_paid) : parseFloat(existing.advance_paid);
      fields.balance_due = Math.max(0, total - advance);
    }
  }

  for (const key of validKeys) {
    if (fields[key] !== undefined) {
      params.push(fields[key]);
      updates.push(`${key} = $${params.length}`);
    }
  }

  if (updates.length === 0) return null;

  updates.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);
  const sql = `UPDATE bookings SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *;`;
  const { rows } = await query(sql, params);
  return rows[0] || null;
};

export const deleteBooking = async (id) => {
  const { rows } = await query('DELETE FROM bookings WHERE id = $1 RETURNING id;', [id]);
  return rows[0] || null;
};
