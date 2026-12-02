import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';

export const loginAdmin = async ({ username, password }) => {
  const sql = `
    SELECT id, username, email, password_hash
    FROM admin_users
    WHERE username = $1 OR email = $1;
  `;
  const { rows } = await query(sql, [username.trim()]);
  const admin = rows[0];

  if (!admin) {
    const error = new Error('Invalid username or password');
    error.status = 401;
    throw error;
  }

  const isMatch = await bcrypt.compare(password, admin.password_hash);
  if (!isMatch) {
    const error = new Error('Invalid username or password');
    error.status = 401;
    throw error;
  }

  const token = jwt.sign(
    { id: admin.id, username: admin.username, email: admin.email },
    process.env.JWT_SECRET || 'default_secret_key',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  return {
    token,
    admin: {
      id: admin.id,
      username: admin.username,
      email: admin.email,
    },
  };
};

export const getAdminProfile = async (id) => {
  const sql = 'SELECT id, username, email, created_at FROM admin_users WHERE id = $1';
  const { rows } = await query(sql, [id]);
  return rows[0] || null;
};

export const getEnquiryStats = async () => {
  const sql = `
    SELECT
      COUNT(*)::INT AS total,
      COUNT(*) FILTER (WHERE status = 'PENDING')::INT AS pending,
      COUNT(*) FILTER (WHERE status = 'CONTACTED')::INT AS contacted,
      COUNT(*) FILTER (WHERE status = 'BOOKED')::INT AS booked,
      COUNT(*) FILTER (WHERE status = 'ARCHIVED')::INT AS archived
    FROM enquiries;
  `;
  const { rows } = await query(sql);
  return rows[0] || { total: 0, pending: 0, contacted: 0, booked: 0, archived: 0 };
};

export const updateEnquiryStatus = async (id, status) => {
  const validStatuses = ['PENDING', 'CONTACTED', 'BOOKED', 'ARCHIVED'];
  const upperStatus = String(status).toUpperCase();

  if (!validStatuses.includes(upperStatus)) {
    const error = new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    error.status = 400;
    throw error;
  }

  const sql = `
    UPDATE enquiries
    SET status = $1, updated_at = CURRENT_TIMESTAMP
    WHERE id = $2
    RETURNING id, name, email, phone, subject, message, status, created_at, updated_at;
  `;
  const { rows } = await query(sql, [upperStatus, id]);
  return rows[0] || null;
};

export const deleteEnquiryById = async (id) => {
  const sql = 'DELETE FROM enquiries WHERE id = $1 RETURNING id;';
  const { rows } = await query(sql, [id]);
  return rows[0] || null;
};
