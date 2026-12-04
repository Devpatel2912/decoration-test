import pool from '../config/db.js';

// Material Issuances
export const issueMaterial = async ({ event_id, item_id, quantity_issued, notes }) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Check if there's already an issuance for this item and event
    const existingIssuance = await client.query(
      `SELECT * FROM material_issuances 
       WHERE event_id = $1 AND item_id = $2`,
      [event_id, item_id]
    );
    
    let result;
    
    if (existingIssuance.rows.length > 0) {
      // Update existing issuance by adding the new quantity
      const currentQuantity = parseFloat(existingIssuance.rows[0].quantity_issued);
      const newQuantity = currentQuantity + parseFloat(quantity_issued);
      
      result = await client.query(
        `UPDATE material_issuances 
         SET quantity_issued = $1, notes = $2, issued_at = CURRENT_TIMESTAMP
         WHERE event_id = $3 AND item_id = $4 
         RETURNING *`,
        [newQuantity, notes, event_id, item_id]
      );
    } else {
      // Create new issuance record
      result = await client.query(
        `INSERT INTO material_issuances (event_id, item_id, quantity_issued, notes)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [event_id, item_id, quantity_issued, notes]
      );
    }
    
    await client.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const getIssuancesByEvent = async (event_id) => {
  const result = await pool.query(
    `SELECT mi.*, ii.name as material_name, c.name as category_name
     FROM material_issuances mi
     JOIN inventory_items ii ON mi.item_id = ii.id
     LEFT JOIN categories c ON ii.category_id = c.id
     WHERE mi.event_id = $1`,
    [event_id]
  );
  return result.rows;
};

export const getAllIssuances = async () => {
  const result = await pool.query(
    `SELECT mi.*, ii.name as material_name, c.name as category_name,
            e.description as event_description, e.location as event_location, e.date as event_date
     FROM material_issuances mi
     JOIN inventory_items ii ON mi.item_id = ii.id
     LEFT JOIN categories c ON ii.category_id = c.id
     JOIN events e ON mi.event_id = e.id
     ORDER BY mi.issued_at DESC`
  );
  return result.rows;
};

// Tool Issuances  
export const issueTool = async ({ event_id, tool_id, quantity_issued, condition, notes }) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Check if there's already an issuance for this tool and event
    const existingIssuance = await client.query(
      `SELECT * FROM tool_issuances 
       WHERE event_id = $1 AND tool_id = $2`,
      [event_id, tool_id]
    );
    
    let result;
    
    if (existingIssuance.rows.length > 0) {
      // Update existing issuance by adding the new quantity
      const currentQuantity = parseFloat(existingIssuance.rows[0].quantity_issued);
      const newQuantity = currentQuantity + parseFloat(quantity_issued);
      
      result = await client.query(
        `UPDATE tool_issuances 
         SET quantity_issued = $1, condition = $2, notes = $3, issued_at = CURRENT_TIMESTAMP
         WHERE event_id = $4 AND tool_id = $5 
         RETURNING *`,
        [newQuantity, condition, notes, event_id, tool_id]
      );
    } else {
      // Create new issuance record
      result = await client.query(
        `INSERT INTO tool_issuances (event_id, tool_id, quantity_issued, condition, notes)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [event_id, tool_id, quantity_issued, condition, notes]
      );
    }
    
    await client.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const getToolIssuancesByEvent = async (event_id) => {
  const result = await pool.query(
    `SELECT ti.*, t.name as tool_name
     FROM tool_issuances ti
     JOIN tools t ON ti.tool_id = t.id
     WHERE ti.event_id = $1`,
    [event_id]
  );
  return result.rows;
};

export const getAllToolIssuances = async () => {
  const result = await pool.query(
    `SELECT ti.*, t.name as tool_name,
            e.description as event_description, e.location as event_location, e.date as event_date
     FROM tool_issuances ti
     JOIN tools t ON ti.tool_id = t.id
     JOIN events e ON ti.event_id = e.id
     ORDER BY ti.issued_at DESC`
  );
  return result.rows;
};
