import pool from '../config/db.js';

export const createNotification = async ({ userId, title, message, type = 'seva', data = {} }) => {
  const result = await pool.query(
    `INSERT INTO notifications (user_id, title, message, type, data, is_read)
     VALUES ($1, $2, $3, $4, $5, false) RETURNING *`,
    [userId, title, message, type, JSON.stringify(data)]
  );
  return result.rows[0];
};

export const createBulkNotifications = async (items) => {
  if (!Array.isArray(items) || items.length === 0) return [];
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const created = [];
    for (const item of items) {
      const res = await client.query(
        `INSERT INTO notifications (user_id, title, message, type, data, is_read)
         VALUES ($1, $2, $3, $4, $5, false) RETURNING *`,
        [item.userId, item.title, item.message, item.type || 'seva', JSON.stringify(item.data || {})]
      );
      created.push(res.rows[0]);
    }
    await client.query('COMMIT');
    return created;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
};

export const getUserNotifications = async (userId, limit = 50) => {
  const result = await pool.query(
    `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
};

export const getUnreadCount = async (userId) => {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = $1 AND is_read = false`,
    [userId]
  );
  return result.rows[0]?.count || 0;
};

export const markAsRead = async (id, userId) => {
  const result = await pool.query(
    `UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2 RETURNING *`,
    [id, userId]
  );
  return result.rows[0];
};

export const markAllAsRead = async (userId) => {
  await pool.query(
    `UPDATE notifications SET is_read = true WHERE user_id = $1 AND is_read = false`,
    [userId]
  );
  return true;
};
