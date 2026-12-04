import pool from '../config/db.js';

// Helper function to update stock with smart logic
const updateStockWithSmartLogic = async (client, item_id, newTotalStock) => {
  // Get current stock information
  const currentStockResult = await client.query(
    'SELECT quantity_available, total_stock FROM inventory_stock WHERE item_id = $1',
    [item_id]
  );
  
  if (currentStockResult.rows.length > 0) {
    const currentStock = currentStockResult.rows[0];
    const currentAvailable = parseFloat(currentStock.quantity_available) || 0;
    const currentTotal = parseFloat(currentStock.total_stock) || 0;
    const newTotalStockNum = parseFloat(newTotalStock);
    
    let newAvailable, newTotal;
    
    if (currentAvailable > newTotalStockNum) {
      // Current available quantity is greater than new total stock
      // Reduce both total and available by the difference
      const reduction = currentTotal - newTotalStockNum;
      newTotal = newTotalStockNum;
      newAvailable = currentAvailable - reduction;
    } else if (newTotalStockNum > currentTotal) {
      // Adding new stock: new quantity becomes the new total stock
      // Available = current available + (new total - old total)
      newTotal = newTotalStockNum;
      newAvailable = currentAvailable + (newTotalStockNum - currentTotal);
    } else {
      // newTotalStockNum equals currentTotal (no change)
      newTotal = currentTotal;
      newAvailable = currentAvailable;
    }
    
    await client.query(
      'UPDATE inventory_stock SET quantity_available = $1, total_stock = $2 WHERE item_id = $3',
      [newAvailable, newTotal, item_id]
    );
    
    return { newAvailable, newTotal };
  }
  
  return null;
};

// Categories
export const createCategory = async ({ name }) => {
  const result = await pool.query(
    'INSERT INTO categories (name) VALUES ($1) RETURNING *',
    [name]
  );
  return result.rows[0];
};

export const getAllCategories = async () => {
  const result = await pool.query('SELECT * FROM categories ORDER BY name');
  return result.rows;
};

export const getCategoryById = async (id) => {
  const result = await pool.query('SELECT * FROM categories WHERE id = $1', [id]);
  return result.rows[0];
};

export const updateCategory = async ({ id, name }) => {
  const result = await pool.query(
    'UPDATE categories SET name = $1 WHERE id = $2 RETURNING *',
    [name, id]
  );
  return result.rows[0];
};

export const deleteCategory = async (id) => {
  const result = await pool.query('DELETE FROM categories WHERE id = $1 RETURNING *', [id]);
  return result.rows[0];
};

// Inventory Items
export const createInventoryItem = async ({ name, category_id, storage_location, notes, item_image }) => {
  const result = await pool.query(
    'INSERT INTO inventory_items (name, category_id, storage_location, notes, item_image) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [name, category_id, storage_location, notes, item_image]
  );
  return result.rows[0];
};

export const getAllInventoryItems = async () => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      COALESCE(stock.quantity_available, 0) as available_quantity,
      COALESCE(stock.total_stock, 0) as total_stock,
      -- Furniture details
      f.material as furniture_material,
      f.dimensions as furniture_dimensions,
      -- Fabric details
      fab.fabric_type,
      fab.size as fabric_size,
      -- Frame Structure details
      fs.frame_type,
      fs.dimensions as frame_dimensions,
      -- Carpet details
      car.size as carpet_size,
      -- Thermocol Material details
      tm.thermocol_type,
      tm.density,
      tm.dimensions as thermocol_dimensions,
      tm.thickness as thermocol_thickness,
      -- Stationery details
      s.specifications as stationery_specifications,
      -- Murti Set details
      ms.set_number,
      ms.material as murti_material,
      ms.dimensions as murti_dimensions,
      -- Truss details
      t.truss_type,
      t.length as truss_length,
      t.material as truss_material,
      t.load_capacity as truss_load_capacity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    LEFT JOIN furniture f ON ii.id = f.item_id
    LEFT JOIN fabric fab ON ii.id = fab.item_id
    LEFT JOIN frame_structures fs ON ii.id = fs.item_id
    LEFT JOIN carpets car ON ii.id = car.item_id
    LEFT JOIN thermocol_materials tm ON ii.id = tm.item_id
    LEFT JOIN stationery s ON ii.id = s.item_id
    LEFT JOIN murti_sets ms ON ii.id = ms.item_id
    LEFT JOIN truss t ON ii.id = t.item_id
    ORDER BY ii.name
  `);
  return result.rows;
};

export const getInventoryItemList = async () => {
  const result = await pool.query('SELECT id, name FROM inventory_items ORDER BY name ASC');
  return result.rows;
};

export const getInventoryItemById = async (id) => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    WHERE ii.id = $1
  `, [id]);
  return result.rows[0];
};

export const updateInventoryItem = async ({ id, name, category_id, storage_location, notes, item_image }) => {
  const result = await pool.query(
    'UPDATE inventory_items SET name = $1, category_id = $2, storage_location = $3, notes = $4, item_image = $5 WHERE id = $6 RETURNING *',
    [name, category_id, storage_location, notes, item_image, id]
  );
  return result.rows[0];
};

export const deleteInventoryItem = async (id) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // First get the item details to determine the category
    const itemResult = await client.query(
      'SELECT id, category_id, name FROM inventory_items WHERE id = $1',
      [id]
    );
    
    if (itemResult.rows.length === 0) {
      throw new Error('Inventory item not found');
    }
    
    const item = itemResult.rows[0];
    const categoryId = item.category_id;
    
    // Delete from category-specific table based on category_id
    switch (categoryId) {
      case 1: // Stationery
        await client.query('DELETE FROM stationery WHERE item_id = $1', [id]);
        break;
      case 2: // Furniture
        await client.query('DELETE FROM furniture WHERE item_id = $1', [id]);
        break;
      case 3: // Fabric
        await client.query('DELETE FROM fabric WHERE item_id = $1', [id]);
        break;
      case 4: // Frame Structures
        await client.query('DELETE FROM frame_structures WHERE item_id = $1', [id]);
        break;
      case 5: // Carpets
        await client.query('DELETE FROM carpets WHERE item_id = $1', [id]);
        break;
      case 6: // Thermocol Materials
        await client.query('DELETE FROM thermocol_materials WHERE item_id = $1', [id]);
        break;
      case 7: // Murti Sets
        await client.query('DELETE FROM murti_sets WHERE item_id = $1', [id]);
        break;
      case 8: // Truss
        await client.query('DELETE FROM truss WHERE item_id = $1', [id]);
        break;
      default:
        throw new Error('Invalid category ID');
    }
    
    // Delete from inventory_stock table
    await client.query('DELETE FROM inventory_stock WHERE item_id = $1', [id]);
    
    // Delete from inventory_items table (this will cascade delete any other references)
    const deleteResult = await client.query('DELETE FROM inventory_items WHERE id = $1 RETURNING *', [id]);
    
    await client.query('COMMIT');
    return deleteResult.rows[0];
    
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Stock
export const createStock = async ({ item_id, quantity_available, total_stock = null }) => {
  // If total_stock is not provided, set it equal to quantity_available
  const calculatedTotalStock = total_stock !== null ? total_stock : quantity_available;
  
  const result = await pool.query(
    'INSERT INTO inventory_stock (item_id, quantity_available, total_stock) VALUES ($1, $2, $3) RETURNING *',
    [item_id, quantity_available, calculatedTotalStock]
  );
  return result.rows[0];
};

export const getStockByItemId = async (item_id) => {
  const result = await pool.query(
    'SELECT * FROM inventory_stock WHERE item_id = $1',
    [item_id]
  );
  return result.rows[0];
};

export const updateStock = async ({ item_id, quantity_available, total_stock = null }) => {
  let query, params;
  
  if (total_stock !== null) {
    // Update both quantity_available and total_stock
    query = 'UPDATE inventory_stock SET quantity_available = $1, total_stock = $2 WHERE item_id = $3 RETURNING *';
    params = [quantity_available, total_stock, item_id];
  } else {
    // Update only quantity_available, keep total_stock unchanged
    query = 'UPDATE inventory_stock SET quantity_available = $1 WHERE item_id = $2 RETURNING *';
    params = [quantity_available, item_id];
  }
  
  const result = await pool.query(query, params);
  return result.rows[0];
};

export const getAllStock = async () => {
  const result = await pool.query(`
    SELECT 
      is.*,
      ii.name as item_name,
      c.name as category_name,
      (is.total_stock - is.quantity_available) as quantity_used
    FROM inventory_stock is
    LEFT JOIN inventory_items ii ON is.item_id = ii.id
    LEFT JOIN categories c ON ii.category_id = c.id
    ORDER BY ii.name
  `);
  return result.rows;
};

// Update total stock for an item
export const updateTotalStock = async ({ item_id, total_stock }) => {
  const result = await pool.query(
    'UPDATE inventory_stock SET total_stock = $1 WHERE item_id = $2 RETURNING *',
    [total_stock, item_id]
  );
  return result.rows[0];
};

// Get stock summary with total stock information
export const getStockSummary = async () => {
  const result = await pool.query(`
    SELECT 
      is.item_id,
      ii.name as item_name,
      c.name as category_name,
      is.quantity_available,
      is.total_stock,
      (is.total_stock - is.quantity_available) as quantity_used,
      CASE 
        WHEN is.total_stock > 0 THEN 
          ROUND((is.quantity_available / is.total_stock) * 100, 2)
        ELSE 0 
      END as stock_percentage
    FROM inventory_stock is
    LEFT JOIN inventory_items ii ON is.item_id = ii.id
    LEFT JOIN categories c ON ii.category_id = c.id
    ORDER BY ii.name
  `);
  return result.rows;
};

// Get low stock items based on total stock percentage
export const getLowStockItems = async (threshold = 20) => {
  const result = await pool.query(`
    SELECT 
      is.item_id,
      ii.name as item_name,
      c.name as category_name,
      is.quantity_available,
      is.total_stock,
      (is.total_stock - is.quantity_available) as quantity_used,
      ROUND((is.quantity_available / is.total_stock) * 100, 2) as stock_percentage
    FROM inventory_stock is
    LEFT JOIN inventory_items ii ON is.item_id = ii.id
    LEFT JOIN categories c ON ii.category_id = c.id
    WHERE is.total_stock > 0 
      AND (is.quantity_available / is.total_stock) * 100 <= $1
    ORDER BY stock_percentage ASC
  `, [threshold]);
  return result.rows;
};

// Material Issuances
export const createMaterialIssuance = async ({ item_id, transaction_type, quantity, event_id, notes }) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    let result;
    
    // Check if there's already an issuance for this item and event (only for OUT transactions)
    if (transaction_type === 'OUT' && event_id) {
      const existingIssuance = await client.query(
        `SELECT * FROM material_issuances 
         WHERE event_id = $1 AND item_id = $2 AND transaction_type = 'OUT'`,
        [event_id, item_id]
      );
      
      if (existingIssuance.rows.length > 0) {
        // Update existing issuance by adding the new quantity
        const currentQuantity = parseFloat(existingIssuance.rows[0].quantity_issued);
        const newQuantity = currentQuantity + parseFloat(quantity);
        
        result = await client.query(
          `UPDATE material_issuances 
           SET quantity_issued = $1, notes = $2, issued_at = CURRENT_TIMESTAMP
           WHERE event_id = $3 AND item_id = $4 AND transaction_type = 'OUT'
           RETURNING *`,
          [newQuantity, notes, event_id, item_id]
        );
      } else {
        // Create new issuance record
        result = await client.query(
          'INSERT INTO material_issuances (item_id, transaction_type, quantity_issued, event_id, notes) VALUES ($1, $2, $3, $4, $5) RETURNING *',
          [item_id, transaction_type, quantity, event_id, notes]
        );
      }
    } else {
      // For IN transactions or when no event_id, always create new record
      result = await client.query(
        'INSERT INTO material_issuances (item_id, transaction_type, quantity_issued, event_id, notes) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [item_id, transaction_type, quantity, event_id, notes]
      );
    }
    
    // Update stock based on transaction type
    await updateStockForTransaction(client, item_id, transaction_type, quantity);
    
    await client.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Helper function to update stock for transactions
export const updateStockForTransaction = async (client, item_id, transaction_type, quantity) => {
  // Get current stock including total_stock
  const stockResult = await client.query(
    'SELECT quantity_available, total_stock FROM inventory_stock WHERE item_id = $1',
    [item_id]
  );
  
  if (stockResult.rows.length === 0) {
    throw new Error('Stock record not found for this item');
  }
  
  const currentStock = parseFloat(stockResult.rows[0].quantity_available) || 0;
  const currentTotalStock = parseFloat(stockResult.rows[0].total_stock) || 0;
  const quantityNum = parseFloat(quantity) || 0;
  let newQuantity, newTotalStock;
  
  // Update stock based on transaction type
  if (transaction_type === 'OUT') {
    // Items are being taken out - deduct from stock (debit)
    newQuantity = currentStock - quantityNum;
    newTotalStock = currentTotalStock; // Total stock remains the same
    if (newQuantity < 0) {
      throw new Error('Cannot deduct more than available stock');
    }
  } else if (transaction_type === 'IN') {
    // Items are being returned - add to stock (credit)
    newQuantity = currentStock + quantityNum;
    // If returning items, we might need to update total stock if it's less than current available
    newTotalStock = Math.max(currentTotalStock, newQuantity);
  } else {
    throw new Error('Invalid transaction type');
  }
  
  // Ensure newQuantity is a valid number
  if (isNaN(newQuantity)) {
    throw new Error('Invalid quantity calculation');
  }
  
  // Update both quantity_available and total_stock
  await client.query(
    'UPDATE inventory_stock SET quantity_available = $1, total_stock = $2 WHERE item_id = $3',
    [newQuantity, newTotalStock, item_id]
  );
  
  return { newQuantity, newTotalStock };
};

export const getAllMaterialIssuances = async () => {
  const result = await pool.query(`
    SELECT 
      mi.*,
      ii.name as item_name,
      c.name as category_name
    FROM material_issuances mi
    LEFT JOIN inventory_items ii ON mi.item_id = ii.id
    LEFT JOIN categories c ON ii.category_id = c.id
    ORDER BY mi.issued_at DESC
  `);
  return result.rows;
};

export const getMaterialIssuanceHistoryByItemId = async (itemId) => {
  const result = await pool.query(`
    SELECT 
      mi.id,
      mi.item_id,
      mi.quantity_issued,
      mi.notes,
      mi.issued_at,
      mi.transaction_type,
      mi.event_id,
      ii.name as item_name,
      c.name as category_name,
      ii.storage_location
    FROM material_issuances mi
    LEFT JOIN inventory_items ii ON mi.item_id = ii.id
    LEFT JOIN categories c ON ii.category_id = c.id
    WHERE mi.item_id = $1
    ORDER BY mi.issued_at DESC
  `, [itemId]);
  return result.rows;
};

export const getMaterialIssuanceHistoryByEventId = async (eventId) => {
  const result = await pool.query(`
    SELECT 
      mi.id,
      mi.item_id,
      mi.quantity_issued,
      mi.notes,
      mi.issued_at,
      mi.transaction_type,
      mi.event_id,
      ii.name as item_name,
      c.name as category_name,
      ii.storage_location,
      ii.item_image
    FROM material_issuances mi
    LEFT JOIN inventory_items ii ON mi.item_id = ii.id
    LEFT JOIN categories c ON ii.category_id = c.id
    WHERE mi.event_id = $1
    ORDER BY mi.issued_at DESC
  `, [eventId]);
  return result.rows;
};

export const getMaterialIssuanceById = async (id) => {
  const result = await pool.query(`
    SELECT 
      mi.*,
      ii.name as item_name,
      c.name as category_name
    FROM material_issuances mi
    LEFT JOIN inventory_items ii ON mi.item_id = ii.id
    LEFT JOIN categories c ON ii.category_id = c.id
    WHERE mi.id = $1
  `, [id]);
  return result.rows[0];
};

export const returnMaterialIssuance = async ({ id, return_quantity, notes, original_issuance }) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const currentIssuedQuantity = parseFloat(original_issuance.quantity_issued);
    const returnQuantityNum = parseFloat(return_quantity);
    const remainingQuantity = currentIssuedQuantity - returnQuantityNum;
    const isFullyReturned = remainingQuantity === 0;
    
    // Add returned quantity back to stock
    await updateStockForTransaction(client, original_issuance.item_id, 'IN', returnQuantityNum);
    
    let result;
    
    if (isFullyReturned) {
      // Fully returned - change transaction type to IN and set quantity to original issued quantity
      result = await client.query(
        `UPDATE material_issuances 
         SET transaction_type = 'IN', 
             quantity_issued = $1, 
             notes = $2, 
             issued_at = CURRENT_TIMESTAMP
         WHERE id = $3 
         RETURNING *`,
        [currentIssuedQuantity, notes || 'Fully returned to inventory', id]
      );
    } else {
      // Partially returned - reduce the issued quantity
      result = await client.query(
        `UPDATE material_issuances 
         SET quantity_issued = $1, 
             notes = $2, 
             issued_at = CURRENT_TIMESTAMP
         WHERE id = $3 
         RETURNING *`,
        [remainingQuantity, notes || `Partially returned: ${returnQuantityNum} items`, id]
      );
    }
    
    await client.query('COMMIT');
    
    return {
      issuance: result.rows[0],
      remainingQuantity: remainingQuantity,
      isFullyReturned: isFullyReturned
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const updateMaterialIssuance = async ({ id, item_id, transaction_type, quantity, event_id, notes }) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Get the original issuance to calculate stock adjustment
    const originalResult = await client.query(
      'SELECT item_id, transaction_type, quantity_issued FROM material_issuances WHERE id = $1',
      [id]
    );
    
    if (originalResult.rows.length === 0) {
      throw new Error('Material issuance not found');
    }
    
    const original = originalResult.rows[0];
    
    // Check if we're updating from OUT to IN with the same quantity
    const isSameQuantity = parseFloat(original.quantity_issued) === parseFloat(quantity);
    const isOutToIn = original.transaction_type === 'OUT' && transaction_type === 'IN';
    
    if (isOutToIn && isSameQuantity) {
      // Special case: OUT to IN with same quantity - just reverse the OUT
      await updateStockForTransaction(client, original.item_id, 'IN', original.quantity_issued);
    } else {
      // General case: reverse original and apply new
      // First, reverse the original transaction effect on stock
      if (original.transaction_type === 'OUT') {
        // Original was OUT (deducted from stock), so reverse by adding back
        await updateStockForTransaction(client, original.item_id, 'IN', original.quantity_issued);
      } else if (original.transaction_type === 'IN') {
        // Original was IN (added to stock), so reverse by deducting
        await updateStockForTransaction(client, original.item_id, 'OUT', original.quantity_issued);
      }
      
      // Then, apply the new transaction effect on stock
      await updateStockForTransaction(client, item_id, transaction_type, quantity);
    }
    
    // Update the material issuance record
    const result = await client.query(
      'UPDATE material_issuances SET item_id = $1, transaction_type = $2, quantity_issued = $3, event_id = $4, notes = $5 WHERE id = $6 RETURNING *',
      [item_id, transaction_type, quantity, event_id, notes, id]
    );
    
    await client.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const deleteMaterialIssuance = async (id) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Get the issuance details before deleting
    const issuanceResult = await client.query(
      'SELECT item_id, transaction_type, quantity_issued FROM material_issuances WHERE id = $1',
      [id]
    );
    
    if (issuanceResult.rows.length === 0) {
      throw new Error('Material issuance not found');
    }
    
    const issuance = issuanceResult.rows[0];
    
    // Reverse the stock effect
    if (issuance.transaction_type === 'OUT') {
      // Original was OUT (deducted from stock), so reverse by adding back
      await updateStockForTransaction(client, issuance.item_id, 'IN', issuance.quantity_issued);
    } else if (issuance.transaction_type === 'IN') {
      // Original was IN (added to stock), so reverse by deducting
      await updateStockForTransaction(client, issuance.item_id, 'OUT', issuance.quantity_issued);
    }
    
    // Delete the material issuance record
    const result = await client.query('DELETE FROM material_issuances WHERE id = $1 RETURNING *', [id]);
    
    await client.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Category-specific detail tables
// Furniture
export const createFurniture = async ({ item_id, material, dimensions }) => {
  const result = await pool.query(
    'INSERT INTO furniture (id, item_id, material, dimensions) VALUES (DEFAULT, $1, $2, $3) RETURNING *',
    [item_id, material || null, dimensions || null]
  );
  return result.rows[0];
};

export const getFurnitureByItemId = async (item_id) => {
  const result = await pool.query('SELECT * FROM furniture WHERE item_id = $1', [item_id]);
  return result.rows[0];
};

export const updateFurniture = async ({ item_id, material, dimensions }) => {
  const result = await pool.query(
    'UPDATE furniture SET material = $1, dimensions = $2 WHERE item_id = $3 RETURNING *',
    [material, dimensions, item_id]
  );
  return result.rows[0];
};

// Fabric
export const createFabric = async ({ item_id, fabric_type, size }) => {
  const result = await pool.query(
    'INSERT INTO fabric (id, item_id, fabric_type, size) VALUES (DEFAULT, $1, $2, $3) RETURNING *',
    [item_id, fabric_type, size]
  );
  return result.rows[0];
};

export const getFabricByItemId = async (item_id) => {
  const result = await pool.query('SELECT * FROM fabric WHERE item_id = $1', [item_id]);
  return result.rows[0];
};

export const updateFabric = async ({ item_id, fabric_type, size }) => {
  const result = await pool.query(
    'UPDATE fabric SET fabric_type = $1, size = $2 WHERE item_id = $3 RETURNING *',
    [fabric_type, size, item_id]
  );
  return result.rows[0];
};

// Frame Structures
export const createFrameStructure = async ({ item_id, frame_type, dimensions }) => {
  const result = await pool.query(
    'INSERT INTO frame_structures (id, item_id, frame_type, dimensions) VALUES (DEFAULT, $1, $2, $3) RETURNING *',
    [item_id, frame_type, dimensions]
  );
  return result.rows[0];
};

export const getFrameStructureByItemId = async (item_id) => {
  const result = await pool.query('SELECT * FROM frame_structures WHERE item_id = $1', [item_id]);
  return result.rows[0];
};

export const updateFrameStructure = async ({ item_id, frame_type, dimensions }) => {
  const result = await pool.query(
    'UPDATE frame_structures SET frame_type = $1, dimensions = $2 WHERE item_id = $3 RETURNING *',
    [frame_type, dimensions, item_id]
  );
  return result.rows[0];
};

// Carpets
export const createCarpet = async ({ item_id, size }) => {
  const result = await pool.query(
    'INSERT INTO carpets (id, item_id, size) VALUES (DEFAULT, $1, $2) RETURNING *',
    [item_id, size]
  );
  return result.rows[0];
};

export const getCarpetByItemId = async (item_id) => {
  const result = await pool.query('SELECT * FROM carpets WHERE item_id = $1', [item_id]);
  return result.rows[0];
};

export const updateCarpet = async ({ item_id, size }) => {
  const result = await pool.query(
    'UPDATE carpets SET size = $1 WHERE item_id = $2 RETURNING *',
    [size, item_id]
  );
  return result.rows[0];
};

// Thermocol Materials
export const createThermocolMaterial = async ({ item_id, thermocol_type, dimensions, density, thickness }) => {
  const result = await pool.query(
    'INSERT INTO thermocol_materials (id, item_id, thermocol_type, dimensions, density, thickness) VALUES (DEFAULT, $1, $2, $3, $4, $5) RETURNING *',
    [item_id, thermocol_type || null, dimensions || null, density || null, thickness || null]
  );
  return result.rows[0];
};

export const getThermocolMaterialByItemId = async (item_id) => {
  const result = await pool.query('SELECT * FROM thermocol_materials WHERE item_id = $1', [item_id]);
  return result.rows[0];
};

export const updateThermocolMaterial = async ({ item_id, thermocol_type, dimensions, density, thickness }) => {
  const result = await pool.query(
    'UPDATE thermocol_materials SET thermocol_type = $1, dimensions = $2, density = $3, thickness = $4 WHERE item_id = $5 RETURNING *',
    [thermocol_type, dimensions, density, thickness, item_id]
  );
  return result.rows[0];
};

// Stationery
export const createStationery = async ({ item_id, specifications }) => {
  const result = await pool.query(
    'INSERT INTO stationery (id, item_id, specifications) VALUES (DEFAULT, $1, $2) RETURNING *',
    [item_id, specifications]
  );
  return result.rows[0];
};

export const getStationeryByItemId = async (item_id) => {
  const result = await pool.query('SELECT * FROM stationery WHERE item_id = $1', [item_id]);
  return result.rows[0];
};

export const updateStationery = async ({ item_id, specifications }) => {
  const result = await pool.query(
    'UPDATE stationery SET specifications = $1 WHERE item_id = $2 RETURNING *',
    [specifications, item_id]
  );
  return result.rows[0];
};

// Murti Sets
export const createMurtiSet = async ({ item_id, set_number, material, dimensions }) => {
  const result = await pool.query(
    'INSERT INTO murti_sets (id, item_id, set_number, material, dimensions) VALUES (DEFAULT, $1, $2, $3, $4) RETURNING *',
    [item_id, set_number, material, dimensions]
  );
  return result.rows[0];
};

export const getMurtiSetByItemId = async (item_id) => {
  const result = await pool.query('SELECT * FROM murti_sets WHERE item_id = $1', [item_id]);
  return result.rows[0];
};

export const updateMurtiSet = async ({ item_id, set_number, material, dimensions }) => {
  const result = await pool.query(
    'UPDATE murti_sets SET set_number = $1, material = $2, dimensions = $3 WHERE item_id = $4 RETURNING *',
    [set_number, material, dimensions, item_id]
  );
  return result.rows[0];
};

// Truss
export const createTruss = async ({ item_id, truss_type, length, material, load_capacity }) => {
  const result = await pool.query(
    'INSERT INTO truss (id, item_id, truss_type, length, material, load_capacity) VALUES (DEFAULT, $1, $2, $3, $4, $5) RETURNING *',
    [item_id, truss_type || null, length || null, material || null, load_capacity || null]
  );
  return result.rows[0];
};

export const getTrussByItemId = async (item_id) => {
  const result = await pool.query('SELECT * FROM truss WHERE item_id = $1', [item_id]);
  return result.rows[0];
};

export const updateTruss = async ({ item_id, truss_type, length, material, load_capacity }) => {
  const result = await pool.query(
    'UPDATE truss SET truss_type = $1, length = $2, material = $3, load_capacity = $4 WHERE item_id = $5 RETURNING *',
    [truss_type, length, material, load_capacity, item_id]
  );
  return result.rows[0];
};

// Helper function to get inventory item with category-specific details
export const getInventoryItemWithDetails = async (id) => {
  const item = await getInventoryItemById(id);
  if (!item) return null;

  const category = await getCategoryById(item.category_id);
  if (!category) return item;

  let details = null;
  switch (category.name.toLowerCase()) {
    case 'furniture':
      details = await getFurnitureByItemId(id);
      break;
    case 'fabric':
      details = await getFabricByItemId(id);
      break;
    case 'frame_structures':
    case 'frame structures':
      details = await getFrameStructureByItemId(id);
      break;
    case 'carpets':
      details = await getCarpetByItemId(id);
      break;
    case 'thermocol_materials':
    case 'thermocol materials':
      details = await getThermocolMaterialByItemId(id);
      break;
    case 'stationery':
      details = await getStationeryByItemId(id);
      break;
    case 'murti_sets':
    case 'murti sets':
      details = await getMurtiSetByItemId(id);
      break;
    case 'truss':
      details = await getTrussByItemId(id);
      break;
  }

  return {
    ...item,
    category_details: details
  };
};

// Helper function to create inventory item with category-specific details
export const createInventoryItemWithDetails = async (itemData, categoryDetails) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Create the inventory item
    const item = await createInventoryItem(itemData);
    
    // If category details are provided, create them
    if (categoryDetails) {
      const category = await getCategoryById(itemData.category_id);
      if (category) {
        switch (category.name.toLowerCase()) {
          case 'furniture':
            await createFurniture({ item_id: item.id, ...categoryDetails });
            break;
          case 'fabric':
            await createFabric({ item_id: item.id, ...categoryDetails });
            break;
          case 'frame structures':
            await createFrameStructure({ item_id: item.id, ...categoryDetails });
            break;
          case 'carpets':
            await createCarpet({ item_id: item.id, ...categoryDetails });
            break;
          case 'thermocol materials':
            await createThermocolMaterial({ item_id: item.id, ...categoryDetails });
            break;
          case 'stationery':
            await createStationery({ item_id: item.id, ...categoryDetails });
            break;
          case 'murti sets':
            await createMurtiSet({ item_id: item.id, ...categoryDetails });
            break;
          case 'truss':
            await createTruss({ item_id: item.id, ...categoryDetails });
            break;
          default:
            console.log('No matching category found for:', category.name.toLowerCase());
            break;
        }
      }
    }
    
    // Initialize stock with provided quantity or 0
    const initialQuantity = itemData.quantity_available || 0;
    const initialTotalStock = itemData.total_stock !== undefined ? itemData.total_stock : initialQuantity;
    await createStock({ 
      item_id: item.id, 
      quantity_available: initialQuantity,
      total_stock: initialTotalStock
    });
    
    await client.query('COMMIT');
    return item;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Category-specific API functions
// Furniture
export const getAllFurnitureItems = async () => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      f.material,
      f.dimensions,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN furniture f ON ii.id = f.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE c.name = 'Furniture'
    ORDER BY ii.name
  `);
  return result.rows;
};

export const getFurnitureItemById = async (id) => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      f.material,
      f.dimensions,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN furniture f ON ii.id = f.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE ii.id = $1 AND c.name = 'Furniture'
  `, [id]);
  return result.rows[0];
};

// Fabric
export const getAllFabricItems = async () => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      f.fabric_type,
      f.size,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN fabric f ON ii.id = f.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE c.name = 'Fabric'
    ORDER BY ii.name
  `);
  return result.rows;
};

export const getFabricItemById = async (id) => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      f.fabric_type,
      f.size,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN fabric f ON ii.id = f.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE ii.id = $1 AND c.name = 'Fabric'
  `, [id]);
  return result.rows[0];
};

// Frame Structures
export const getAllFrameStructureItems = async () => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      fs.frame_type,
      fs.dimensions,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN frame_structures fs ON ii.id = fs.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE c.name = 'Frame Structures'
    ORDER BY ii.name
  `);
  return result.rows;
};

export const getFrameStructureItemById = async (id) => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      fs.frame_type,
      fs.dimensions,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN frame_structures fs ON ii.id = fs.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE ii.id = $1 AND c.name = 'Frame Structures'
  `, [id]);
  return result.rows[0];
};

// Carpets
export const getAllCarpetItems = async () => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      car.size,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN carpets car ON ii.id = car.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE c.name = 'Carpets'
    ORDER BY ii.name
  `);
  return result.rows;
};

export const getCarpetItemById = async (id) => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      car.size,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN carpets car ON ii.id = car.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE ii.id = $1 AND c.name = 'Carpets'
  `, [id]);
  return result.rows[0];
};

// Thermocol Materials
export const getAllThermocolMaterialItems = async () => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      tm.thermocol_type,
      tm.dimensions,
      tm.density,
      tm.thickness,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN thermocol_materials tm ON ii.id = tm.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE c.name = 'Thermocol Materials'
    ORDER BY ii.name
  `);
  return result.rows;
};

export const getThermocolMaterialItemById = async (id) => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      tm.thermocol_type,
      tm.dimensions,
      tm.density,
      tm.thickness,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN thermocol_materials tm ON ii.id = tm.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE ii.id = $1 AND c.name = 'Thermocol Materials'
  `, [id]);
  return result.rows[0];
};

// Stationery
export const getAllStationeryItems = async () => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      s.specifications,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN stationery s ON ii.id = s.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE c.name = 'Stationery'
    ORDER BY ii.name
  `);
  return result.rows;
};

export const getStationeryItemById = async (id) => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      s.specifications,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN stationery s ON ii.id = s.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE ii.id = $1 AND c.name = 'Stationery'
  `, [id]);
  return result.rows[0];
};

// Murti Sets
export const getAllMurtiSetItems = async () => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      ms.set_number,
      ms.material,
      ms.dimensions,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN murti_sets ms ON ii.id = ms.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE c.name = 'Murti Sets'
    ORDER BY ii.name
  `);
  return result.rows;
};

export const getMurtiSetItemById = async (id) => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      ms.set_number,
      ms.material,
      ms.dimensions,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN murti_sets ms ON ii.id = ms.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE ii.id = $1 AND c.name = 'Murti Sets'
  `, [id]);
  return result.rows[0];
};

// Category-specific create functions
// Furniture
export const createFurnitureItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Create the inventory item
    const item = await createInventoryItem(itemData);
    
    // Create furniture-specific details
    const { material, dimensions } = itemData;
    await createFurniture({ item_id: item.id, material, dimensions });
    
    // Initialize stock
    const initialQuantity = itemData.quantity_available || 0;
    await createStock({ item_id: item.id, quantity_available: initialQuantity, total_stock: initialQuantity });
    
    await client.query('COMMIT');
    return item;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Fabric
export const createFabricItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Create the inventory item
    const item = await createInventoryItem(itemData);
    
    // Create fabric-specific details
    const { fabric_type, size } = itemData;
    await createFabric({ item_id: item.id, fabric_type, size });
    
    // Initialize stock
    const initialQuantity = itemData.quantity_available || 0;
    await createStock({ item_id: item.id, quantity_available: initialQuantity, total_stock: initialQuantity });
    
    await client.query('COMMIT');
    return item;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Frame Structures
export const createFrameStructureItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Create the inventory item
    const item = await createInventoryItem(itemData);
    
    // Create frame structure-specific details
    const { frame_type, dimensions } = itemData;
    await createFrameStructure({ item_id: item.id, frame_type, dimensions });
    
    // Initialize stock
    const initialQuantity = itemData.quantity_available || 0;
    await createStock({ item_id: item.id, quantity_available: initialQuantity , total_stock: initialQuantity });
    
    await client.query('COMMIT');
    return item;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Carpets
export const createCarpetItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Create the inventory item
    const item = await createInventoryItem(itemData);
    
    // Create carpet-specific details
    const { size } = itemData;
    await createCarpet({ item_id: item.id, size });
    
    // Initialize stock
    const initialQuantity = itemData.quantity_available || 0;
    await createStock({ item_id: item.id, quantity_available: initialQuantity, total_stock: initialQuantity });
    
    await client.query('COMMIT');
    return item;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Thermocol Materials
export const createThermocolMaterialItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Create the inventory item
    const item = await createInventoryItem(itemData);
    
    // Create thermocol material-specific details
    const { thermocol_type, dimensions, density, thickness } = itemData;
    await createThermocolMaterial({ item_id: item.id, thermocol_type, dimensions, density, thickness });
    
    // Initialize stock
    const initialQuantity = itemData.quantity_available || 0;
    await createStock({ item_id: item.id, quantity_available: initialQuantity , total_stock: initialQuantity });
    
    await client.query('COMMIT');
    return item;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Stationery
export const createStationeryItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Create the inventory item
    const item = await createInventoryItem(itemData);
    
    // Create stationery-specific details
    const { specifications } = itemData;
    await createStationery({ item_id: item.id, specifications });
    
    // Initialize stock
    const initialQuantity = itemData.quantity_available || 0;
    await createStock({ item_id: item.id, quantity_available: initialQuantity, total_stock: initialQuantity });
    
    await client.query('COMMIT');
    return item;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Murti Sets
export const createMurtiSetItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Create the inventory item
    const item = await createInventoryItem(itemData);
    
    // Create murti set-specific details
    const { set_number, material, dimensions } = itemData;
    await createMurtiSet({ item_id: item.id, set_number, material, dimensions });
    
    // Initialize stock
    const initialQuantity = itemData.quantity_available || 0;
    await createStock({ item_id: item.id, quantity_available: initialQuantity , total_stock: initialQuantity });
    
    await client.query('COMMIT');
    return item;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Category-specific update functions
// Furniture
export const updateFurnitureItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // First get the old image path before updating
    const { id, name, storage_location, notes, item_image, material, dimensions, quantity_available } = itemData;
    const oldItemResult = await client.query(
      'SELECT item_image FROM inventory_items WHERE id = $1',
      [id]
    );
    
    if (oldItemResult.rows.length === 0) {
      throw new Error('Inventory item not found');
    }
    
    const oldImagePath = oldItemResult.rows[0].item_image;
    
    // Update the inventory item (without image first)
    const itemResult = await client.query(
      'UPDATE inventory_items SET name = $1, category_id = $2, storage_location = $3, notes = $4 WHERE id = $5 RETURNING *',
      [name, 1, storage_location, notes, id]
    );
    
    // Update furniture-specific details
    const furnitureResult = await client.query(
      'UPDATE furniture SET material = $1, dimensions = $2 WHERE item_id = $3 RETURNING *',
      [material, dimensions, id]
    );
    
    // Update stock quantity if provided
    if (quantity_available !== undefined && quantity_available !== null) {
      await updateStockWithSmartLogic(client, id, quantity_available);
    }

    await client.query('COMMIT');
    return { updatedItem: itemResult.rows[0], oldImagePath };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Fabric
export const updateFabricItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // First get the old image path before updating
    const { id, name, storage_location, notes, item_image, fabric_type, size, quantity_available } = itemData;
    const oldItemResult = await client.query(
      'SELECT item_image FROM inventory_items WHERE id = $1',
      [id]
    );
    
    if (oldItemResult.rows.length === 0) {
      throw new Error('Inventory item not found');
    }
    
    const oldImagePath = oldItemResult.rows[0].item_image;
    
    // Update the inventory item (without image first)
    const itemResult = await client.query(
      'UPDATE inventory_items SET name = $1, category_id = $2, storage_location = $3, notes = $4 WHERE id = $5 RETURNING *',
      [name, 3, storage_location, notes, id]
    );
    
    // Update fabric-specific details
    const fabricResult = await client.query(
      'UPDATE fabric SET fabric_type = $1, size = $2 WHERE item_id = $3 RETURNING *',
      [fabric_type, size, id]
    );
    
    // Update stock quantity if provided
    if (quantity_available !== undefined && quantity_available !== null) {
      await updateStockWithSmartLogic(client, id, quantity_available);
    }
    
    await client.query('COMMIT');
    return { updatedItem: itemResult.rows[0], oldImagePath };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Frame Structures
export const updateFrameStructureItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // First get the old image path before updating
    const { id, name, storage_location, notes, item_image, frame_type, dimensions, quantity_available } = itemData;
    const oldItemResult = await client.query(
      'SELECT item_image FROM inventory_items WHERE id = $1',
      [id]
    );
    
    if (oldItemResult.rows.length === 0) {
      throw new Error('Inventory item not found');
    }
    
    const oldImagePath = oldItemResult.rows[0].item_image;
    
    // Update the inventory item (without image first)
    const itemResult = await client.query(
      'UPDATE inventory_items SET name = $1, category_id = $2, storage_location = $3, notes = $4 WHERE id = $5 RETURNING *',
      [name, 4, storage_location, notes, id]
    );
    
    // Update frame structure-specific details
    const frameResult = await client.query(
      'UPDATE frame_structures SET frame_type = $1, dimensions = $2 WHERE item_id = $3 RETURNING *',
      [frame_type, dimensions, id]
    );
    
    // Update stock quantity if provided
    if (quantity_available !== undefined && quantity_available !== null) {
      await updateStockWithSmartLogic(client, id, quantity_available);
    }

    await client.query('COMMIT');
    return { updatedItem: itemResult.rows[0], oldImagePath };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Carpets
export const updateCarpetItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // First get the old image path before updating
    const { id, name, storage_location, notes, item_image, size, quantity_available } = itemData;
    const oldItemResult = await client.query(
      'SELECT item_image FROM inventory_items WHERE id = $1',
      [id]
    );
    
    if (oldItemResult.rows.length === 0) {
      throw new Error('Inventory item not found');
    }
    
    const oldImagePath = oldItemResult.rows[0].item_image;
    
    // Update the inventory item (without image first)
    const itemResult = await client.query(
      'UPDATE inventory_items SET name = $1, category_id = $2, storage_location = $3, notes = $4 WHERE id = $5 RETURNING *',
      [name, 2, storage_location, notes, id]
    );
    
    // Update carpet-specific details
    const carpetResult = await client.query(
      'UPDATE carpets SET size = $1 WHERE item_id = $2 RETURNING *',
      [size, id]
    );
    
    // Update stock quantity if provided
    if (quantity_available !== undefined && quantity_available !== null) {
      await updateStockWithSmartLogic(client, id, quantity_available);
    }

    await client.query('COMMIT');
    return { updatedItem: itemResult.rows[0], oldImagePath };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Thermocol Materials
export const updateThermocolMaterialItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // First get the old image path before updating
    const { id, name, storage_location, notes, item_image, thermocol_type, density, dimensions, thickness, quantity_available } = itemData;
    const oldItemResult = await client.query(
      'SELECT item_image FROM inventory_items WHERE id = $1',
      [id]
    );
    
    if (oldItemResult.rows.length === 0) {
      throw new Error('Inventory item not found');
    }
    
    const oldImagePath = oldItemResult.rows[0].item_image;
    
    // Update the inventory item (without image first)
    const itemResult = await client.query(
      'UPDATE inventory_items SET name = $1, category_id = $2, storage_location = $3, notes = $4 WHERE id = $5 RETURNING *',
      [name, 6, storage_location, notes, id]
    );
    
    // Update thermocol material-specific details
    const thermocolResult = await client.query(
      'UPDATE thermocol_materials SET thermocol_type = $1, density = $2, dimensions = $3, thickness = $4 WHERE item_id = $5 RETURNING *',
      [thermocol_type, density, dimensions, thickness, id]
    );
    
    // Update stock quantity if provided
    if (quantity_available !== undefined && quantity_available !== null) {
      await updateStockWithSmartLogic(client, id, quantity_available);
    }

    await client.query('COMMIT');
    return { updatedItem: itemResult.rows[0], oldImagePath };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Stationery
export const updateStationeryItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // First get the old image path before updating
    const { id, name, storage_location, notes, item_image, specifications, quantity_available } = itemData;
    const oldItemResult = await client.query(
      'SELECT item_image FROM inventory_items WHERE id = $1',
      [id]
    );
    
    if (oldItemResult.rows.length === 0) {
      throw new Error('Inventory item not found');
    }
    
    const oldImagePath = oldItemResult.rows[0].item_image;
    
    // Update the inventory item (without image first)
    const itemResult = await client.query(
      'UPDATE inventory_items SET name = $1, category_id = $2, storage_location = $3, notes = $4 WHERE id = $5 RETURNING *',
      [name, 7, storage_location, notes, id]
    );
    
    // Update stationery-specific details
    const stationeryResult = await client.query(
      'UPDATE stationery SET specifications = $1 WHERE item_id = $2 RETURNING *',
      [specifications, id]
    );
    
    // Update stock quantity if provided
    if (quantity_available !== undefined && quantity_available !== null) {
      await updateStockWithSmartLogic(client, id, quantity_available);
    }
    
    await client.query('COMMIT');
    return { updatedItem: itemResult.rows[0], oldImagePath };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Murti Sets
export const updateMurtiSetItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // First get the old image path before updating
    const { id, name, storage_location, notes, item_image, set_number, material, dimensions, quantity_available } = itemData;
    const oldItemResult = await client.query(
      'SELECT item_image FROM inventory_items WHERE id = $1',
      [id]
    );
    
    if (oldItemResult.rows.length === 0) {
      throw new Error('Inventory item not found');
    }
    
    const oldImagePath = oldItemResult.rows[0].item_image;
    
    // Update the inventory item (without image first)
    const itemResult = await client.query(
      'UPDATE inventory_items SET name = $1, category_id = $2, storage_location = $3, notes = $4 WHERE id = $5 RETURNING *',
      [name, 5, storage_location, notes, id]
    );
    
    // Update murti set-specific details
    const murtiResult = await client.query(
      'UPDATE murti_sets SET set_number = $1, material = $2, dimensions = $3 WHERE item_id = $4 RETURNING *',
      [set_number, material, dimensions, id]
    );
    
    // Update stock quantity if provided
    if (quantity_available !== undefined && quantity_available !== null) {
      await updateStockWithSmartLogic(client, id, quantity_available);
    }
    
    await client.query('COMMIT');
    return { updatedItem: itemResult.rows[0], oldImagePath };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Truss
export const getAllTrussItems = async () => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      t.truss_type,
      t.length,
      t.material,
      t.load_capacity,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN truss t ON ii.id = t.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE c.name = 'Truss'
    ORDER BY ii.name
  `);
  return result.rows;
};

export const getTrussItemById = async (id) => {
  const result = await pool.query(`
    SELECT 
      ii.*,
      c.name as category_name,
      t.truss_type,
      t.length,
      t.material,
      t.load_capacity,
      COALESCE(stock.quantity_available, 0) as available_quantity
    FROM inventory_items ii
    LEFT JOIN categories c ON ii.category_id = c.id
    LEFT JOIN truss t ON ii.id = t.item_id
    LEFT JOIN inventory_stock stock ON ii.id = stock.item_id
    WHERE ii.id = $1 AND c.name = 'Truss'
  `, [id]);
  return result.rows[0];
};

export const createTrussItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // Create the inventory item
    const item = await createInventoryItem(itemData);
    
    // Create truss-specific details
    const { truss_type, length, material, load_capacity } = itemData;
    await createTruss({ item_id: item.id, truss_type, length, material, load_capacity });
    
    // Initialize stock
    const initialQuantity = itemData.quantity_available || 0;
    await createStock({ item_id: item.id, quantity_available: initialQuantity, total_stock: initialQuantity });
    
    await client.query('COMMIT');
    return item;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const updateTrussItem = async (itemData) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // First get the old image path before updating
    const { id, name, storage_location, notes, item_image, truss_type, length, material, load_capacity, quantity_available } = itemData;
    const oldItemResult = await client.query(
      'SELECT item_image FROM inventory_items WHERE id = $1',
      [id]
    );
    
    if (oldItemResult.rows.length === 0) {
      throw new Error('Inventory item not found');
    }
    
    const oldImagePath = oldItemResult.rows[0].item_image;
    
    // Update the inventory item
    const itemResult = await client.query(
      'UPDATE inventory_items SET name = $1, storage_location = $2, notes = $3 WHERE id = $4 RETURNING *',
      [name, storage_location, notes, id]
    );
    
    // Update truss-specific details
    await updateTruss({ item_id: id, truss_type, length, material, load_capacity });
    
    // Update stock quantity if provided
    if (quantity_available !== undefined && quantity_available !== null) {
      await updateStockWithSmartLogic(client, id, quantity_available);
    }
    
    await client.query('COMMIT');
    return { updatedItem: itemResult.rows[0], oldImagePath };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};
