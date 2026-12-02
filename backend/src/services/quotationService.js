import { query } from '../config/db.js';

export const generateQuotationNumber = async () => {
  const year = new Date().getFullYear();
  const prefix = `7S-${year}-`;
  const sql = `
    SELECT quotation_number 
    FROM quotations 
    WHERE quotation_number LIKE $1 
    ORDER BY id DESC 
    LIMIT 1;
  `;
  const { rows } = await query(sql, [`${prefix}%`]);
  let nextSeq = 1;
  if (rows.length > 0) {
    const lastNum = rows[0].quotation_number.replace(prefix, '');
    const parsed = parseInt(lastNum, 10);
    if (!isNaN(parsed)) {
      nextSeq = parsed + 1;
    }
  }
  return `${prefix}${String(nextSeq).padStart(3, '0')}`;
};

export const getQuotations = async ({ status, search } = {}) => {
  let sql = 'SELECT * FROM quotations';
  const conditions = [];
  const params = [];

  if (status && status !== 'ALL') {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }

  if (search && search.trim()) {
    params.push(`%${search.trim().toLowerCase()}%`);
    const p = `$${params.length}`;
    conditions.push(`(LOWER(quotation_number) LIKE ${p} OR LOWER(client_name) LIKE ${p} OR LOWER(client_phone) LIKE ${p})`);
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  sql += ' ORDER BY created_at DESC';
  const { rows } = await query(sql, params);
  return rows;
};

export const getQuotationById = async (id) => {
  const { rows } = await query('SELECT * FROM quotations WHERE id = $1', [id]);
  return rows[0] || null;
};

export const createQuotation = async (data) => {
  const quotation_number = data.quotation_number || (await generateQuotationNumber());
  const items = Array.isArray(data.items) ? data.items : [];

  // Calculate items subtotal if not supplied
  const subtotal = items.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  const discount = parseFloat(data.discount) || 0;
  const tax_percent = parseFloat(data.tax_percent) || 0;
  const taxable = Math.max(0, subtotal - discount);
  const tax_amount = (taxable * tax_percent) / 100;
  const total_amount = taxable + tax_amount;
  const advance_amount = parseFloat(data.advance_amount) || 0;
  const balance_amount = Math.max(0, total_amount - advance_amount);

  const defaultTerms = `1. 50% advance to confirm booking; remaining balance on setup day.
2. Continuous power supply (generator/main supply) to be arranged by the client/venue.
3. Setup time requires minimum 3-4 hours prior to event start.`;

  const sql = `
    INSERT INTO quotations (
      quotation_number, booking_id, enquiry_id, client_name, client_phone, client_email,
      event_type, event_date, items, subtotal, discount, tax_percent, tax_amount,
      total_amount, advance_amount, balance_amount, terms_conditions, status,
      created_at, updated_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING *;
  `;

  const values = [
    quotation_number,
    data.booking_id || null,
    data.enquiry_id || null,
    data.client_name.trim(),
    data.client_phone ? data.client_phone.trim() : null,
    data.client_email ? data.client_email.trim() : null,
    data.event_type || 'Wedding / Event',
    data.event_date || null,
    JSON.stringify(items),
    subtotal,
    discount,
    tax_percent,
    tax_amount,
    total_amount,
    advance_amount,
    balance_amount,
    data.terms_conditions || defaultTerms,
    data.status || 'DRAFT',
  ];

  const { rows } = await query(sql, values);
  return rows[0];
};

export const updateQuotation = async (id, fields = {}) => {
  const validKeys = [
    'client_name', 'client_phone', 'client_email', 'event_type', 'event_date',
    'items', 'subtotal', 'discount', 'tax_percent', 'tax_amount', 'total_amount',
    'advance_amount', 'balance_amount', 'terms_conditions', 'status'
  ];

  const updates = [];
  const params = [];

  for (const key of validKeys) {
    if (fields[key] !== undefined) {
      if (key === 'items') {
        params.push(JSON.stringify(fields[key]));
      } else {
        params.push(fields[key]);
      }
      updates.push(`${key} = $${params.length}`);
    }
  }

  if (updates.length === 0) return null;

  updates.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);
  const sql = `UPDATE quotations SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *;`;
  const { rows } = await query(sql, params);
  return rows[0] || null;
};

export const deleteQuotation = async (id) => {
  const { rows } = await query('DELETE FROM quotations WHERE id = $1 RETURNING id;', [id]);
  return rows[0] || null;
};
