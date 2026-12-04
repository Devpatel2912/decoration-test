import pool from '../config/db.js';

export const getEventSevas = async (eventId) => {
  const result = await pool.query(
    'SELECT * FROM event_sevas WHERE event_id = $1 ORDER BY person_name ASC, created_at ASC',
    [eventId]
  );
  return result.rows;
};

export const createSevaItem = async ({ eventId, personName, sevaName, userId = null }) => {
  const result = await pool.query(
    'INSERT INTO event_sevas (event_id, person_name, seva_name, is_completed, user_id) VALUES ($1, $2, $3, false, $4) RETURNING *',
    [eventId, personName.trim(), sevaName.trim(), userId]
  );
  return result.rows[0];
};

export const createBatchSevas = async (eventId, personName, sevaNames, userId = null) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const createdItems = [];
    for (const name of sevaNames) {
      if (!name || !name.trim()) continue;
      const res = await client.query(
        'INSERT INTO event_sevas (event_id, person_name, seva_name, is_completed, user_id) VALUES ($1, $2, $3, false, $4) RETURNING *',
        [eventId, personName.trim(), name.trim(), userId]
      );
      createdItems.push(res.rows[0]);
    }
    await client.query('COMMIT');
    return createdItems;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

export const toggleSeva = async (id, isCompleted) => {
  const result = await pool.query(
    'UPDATE event_sevas SET is_completed = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
    [isCompleted, id]
  );
  return result.rows[0];
};

export const updateSeva = async (id, { personName, sevaName, isCompleted, userId }) => {
  const updates = [];
  const values = [];
  let index = 1;

  if (personName !== undefined) {
    updates.push(`person_name = $${index++}`);
    values.push(personName.trim());
  }
  if (sevaName !== undefined) {
    updates.push(`seva_name = $${index++}`);
    values.push(sevaName.trim());
  }
  if (isCompleted !== undefined) {
    updates.push(`is_completed = $${index++}`);
    values.push(isCompleted);
  }
  if (userId !== undefined) {
    updates.push(`user_id = $${index++}`);
    values.push(userId);
  }

  updates.push('updated_at = CURRENT_TIMESTAMP');
  values.push(id);

  const query = `UPDATE event_sevas SET ${updates.join(', ')} WHERE id = $${index} RETURNING *`;
  const result = await pool.query(query, values);
  return result.rows[0];
};

export const deleteSeva = async (id) => {
  await pool.query('DELETE FROM event_sevas WHERE id = $1', [id]);
};

export const deletePersonSevas = async (eventId, personName) => {
  await pool.query(
    'DELETE FROM event_sevas WHERE event_id = $1 AND person_name = $2',
    [eventId, personName]
  );
};
