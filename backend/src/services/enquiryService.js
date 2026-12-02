import { query } from '../config/db.js';

export const createEnquiry = async ({ name, email, phone, subject, message }) => {
  const sql = `
    INSERT INTO enquiries (name, email, phone, subject, message, status, created_at, updated_at)
    VALUES ($1, $2, $3, $4, $5, 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING id, name, email, phone, subject, message, status, created_at;
  `;
  const values = [name, email, phone, subject, message];
  const { rows } = await query(sql, values);
  return rows[0];
};

export const getAllEnquiries = async ({ limit = 20, offset = 0, status } = {}) => {
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
  const safeOffset = Math.max(parseInt(offset, 10) || 0, 0);

  let sql = 'SELECT * FROM enquiries';
  const values = [];

  if (status) {
    values.push(status);
    sql += ` WHERE status = $${values.length}`;
  }

  values.push(safeLimit);
  sql += ` ORDER BY created_at DESC LIMIT $${values.length}`;

  values.push(safeOffset);
  sql += ` OFFSET $${values.length}`;

  const { rows } = await query(sql, values);
  
  const countSql = status 
    ? 'SELECT COUNT(*) FROM enquiries WHERE status = $1' 
    : 'SELECT COUNT(*) FROM enquiries';
  const countResult = await query(countSql, status ? [status] : []);
  const total = parseInt(countResult.rows[0].count, 10);

  return {
    data: rows,
    pagination: {
      total,
      limit: safeLimit,
      offset: safeOffset,
      hasMore: safeOffset + rows.length < total,
    },
  };
};

export const getEnquiryById = async (id) => {
  const sql = 'SELECT * FROM enquiries WHERE id = $1';
  const { rows } = await query(sql, [id]);
  return rows[0] || null;
};
