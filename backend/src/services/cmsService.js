import { query } from '../config/db.js';

// --- Gallery Operations ---
export const getGalleryItems = async ({ category, onlyActive = true } = {}) => {
  let sql = 'SELECT * FROM gallery_items';
  const conditions = [];
  const params = [];

  if (onlyActive) {
    conditions.push('is_active = TRUE');
  }

  if (category && category !== 'ALL') {
    params.push(category);
    conditions.push(`category = $${params.length}`);
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  sql += ' ORDER BY display_order ASC, created_at DESC';
  const { rows } = await query(sql, params);
  return rows;
};

export const createGalleryItem = async ({ title, category = 'Wedding', image_url, caption, display_order = 0 }) => {
  const sql = `
    INSERT INTO gallery_items (title, category, image_url, caption, display_order, is_active, created_at, updated_at)
    VALUES ($1, $2, $3, $4, $5, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING *;
  `;
  const { rows } = await query(sql, [title, category, image_url, caption, display_order]);
  return rows[0];
};

export const updateGalleryItem = async (id, fields = {}) => {
  const validKeys = ['title', 'category', 'image_url', 'caption', 'display_order', 'is_active'];
  const updates = [];
  const params = [];

  for (const key of validKeys) {
    if (fields[key] !== undefined) {
      params.push(fields[key]);
      updates.push(`${key} = $${params.length}`);
    }
  }

  if (updates.length === 0) return null;

  updates.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);
  const sql = `UPDATE gallery_items SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *;`;
  const { rows } = await query(sql, params);
  return rows[0] || null;
};

export const deleteGalleryItem = async (id) => {
  const sql = 'DELETE FROM gallery_items WHERE id = $1 RETURNING id;';
  const { rows } = await query(sql, [id]);
  return rows[0] || null;
};

// --- Video Operations ---
export const getVideoItems = async ({ category, onlyActive = true } = {}) => {
  let sql = 'SELECT * FROM video_items';
  const conditions = [];
  const params = [];

  if (onlyActive) {
    conditions.push('is_active = TRUE');
  }

  if (category && category !== 'ALL') {
    params.push(category);
    conditions.push(`category = $${params.length}`);
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  sql += ' ORDER BY display_order ASC, created_at DESC';
  const { rows } = await query(sql, params);
  return rows;
};

export const createVideoItem = async ({ title, category = 'Highlights', video_url, thumbnail_url, duration, display_order = 0 }) => {
  const sql = `
    INSERT INTO video_items (title, category, video_url, thumbnail_url, duration, display_order, is_active, created_at, updated_at)
    VALUES ($1, $2, $3, $4, $5, $6, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    RETURNING *;
  `;
  const { rows } = await query(sql, [title, category, video_url, thumbnail_url, duration, display_order]);
  return rows[0];
};

export const updateVideoItem = async (id, fields = {}) => {
  const validKeys = ['title', 'category', 'video_url', 'thumbnail_url', 'duration', 'display_order', 'is_active'];
  const updates = [];
  const params = [];

  for (const key of validKeys) {
    if (fields[key] !== undefined) {
      params.push(fields[key]);
      updates.push(`${key} = $${params.length}`);
    }
  }

  if (updates.length === 0) return null;

  updates.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);
  const sql = `UPDATE video_items SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *;`;
  const { rows } = await query(sql, params);
  return rows[0] || null;
};

export const deleteVideoItem = async (id) => {
  const sql = 'DELETE FROM video_items WHERE id = $1 RETURNING id;';
  const { rows } = await query(sql, [id]);
  return rows[0] || null;
};
