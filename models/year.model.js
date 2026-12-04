import pool from '../config/db.js';

export const getAllYears = async () => {
  const result = await pool.query(`
    SELECT y.*, et.name as template_name 
    FROM years y 
    LEFT JOIN event_templates et ON y.event_template_id = et.id 
    ORDER BY y.id DESC
  `);
  return result.rows;
};

export const getYearsByTemplate = async (eventTemplateId) => {
  const result = await pool.query(`
    SELECT y.*, et.name as template_name 
    FROM years y 
    LEFT JOIN event_templates et ON y.event_template_id = et.id 
    WHERE y.event_template_id = $1 
    ORDER BY y.year_name ASC
  `, [eventTemplateId]);
  return result.rows;
};

export const getYearById = async (id) => {
  const result = await pool.query(`
    SELECT y.*, et.name as template_name 
    FROM years y 
    LEFT JOIN event_templates et ON y.event_template_id = et.id 
    WHERE y.id = $1
  `, [id]);
  return result.rows[0];
};

export const createYear = async (yearName, eventTemplateId, options = {}) => {
  const {
    has_design = false,
    has_inventory = false,
    has_costs = false
  } = options;

  const result = await pool.query(`
    INSERT INTO years (year_name, event_template_id, has_design, has_inventory, has_costs) 
    VALUES ($1, $2, $3, $4, $5) 
    RETURNING *
  `, [yearName, eventTemplateId, has_design, has_inventory, has_costs]);
  return result.rows[0];
};

export const updateYear = async (id, yearName, eventTemplateId, options = {}) => {
  const {
    has_design = false,
    has_inventory = false,
    has_costs = false
  } = options;

  const result = await pool.query(`
    UPDATE years 
    SET year_name = $1, event_template_id = $2, has_design = $3, has_inventory = $4, has_costs = $5 
    WHERE id = $6 
    RETURNING *
  `, [yearName, eventTemplateId, has_design, has_inventory, has_costs, id]);
  return result.rows[0];
};

export const deleteYear = async (id) => {
  await pool.query('DELETE FROM years WHERE id = $1', [id]);
};

export const checkDuplicateYear = async (yearName, eventTemplateId, excludeId = null) => {
  let query = 'SELECT * FROM years WHERE year_name = $1 AND event_template_id = $2';
  let params = [yearName, eventTemplateId];

  if (excludeId) {
    query += ' AND id != $3';
    params.push(excludeId);
  }

  const result = await pool.query(query, params);
  return result.rows.length > 0;
};

// Document Management Functions
export const addYearDocument = async (eventId, description, fileUrl) => {
  const result = await pool.query(`
    INSERT INTO year_documents (event_id, description, file_url) 
    VALUES ($1, $2, $3) 
    RETURNING *
  `, [eventId, description, fileUrl]);
  return result.rows[0];
};

export const getYearDocuments = async (eventId) => {
  const result = await pool.query(`
    SELECT * FROM year_documents WHERE event_id = $1 ORDER BY uploaded_at DESC
  `, [eventId]);
  return result.rows;
};

export const getDocumentById = async (id) => {
  const result = await pool.query(`
    SELECT * FROM year_documents WHERE id = $1
  `, [id]);
  return result.rows[0];
};

export const updateDocumentDescription = async (id, description) => {
  const result = await pool.query(`
    UPDATE year_documents SET description = $1 WHERE id = $2 RETURNING *
  `, [description, id]);
  return result.rows[0];
};

export const deleteDocument = async (id) => {
  await pool.query('DELETE FROM year_documents WHERE id = $1', [id]);
};