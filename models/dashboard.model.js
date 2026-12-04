import pool from '../config/db.js';

// Get total count of templates
export const getTotalTemplates = async () => {
  try {
    const result = await pool.query('SELECT COUNT(*) as count FROM event_templates');
    return parseInt(result.rows[0].count);
  } catch (error) {
    console.error('Error in getTotalTemplates:', error);
    return 0;
  }
};

// Get total count of years
export const getTotalYears = async () => {
  try {
    const result = await pool.query('SELECT COUNT(*) as count FROM years');
    return parseInt(result.rows[0].count);
  } catch (error) {
    console.error('Error in getTotalYears:', error);
    return 0;
  }
};

// Get total count of events
export const getTotalEvents = async () => {
  try {
    const result = await pool.query('SELECT COUNT(*) as count FROM events');
    return parseInt(result.rows[0].count);
  } catch (error) {
    console.error('Error in getTotalEvents:', error);
    return 0;
  }
};

// Get total count of materials (inventory items)
export const getTotalMaterials = async () => {
  try {
    const result = await pool.query('SELECT COUNT(*) as count FROM inventory_items');
    return parseInt(result.rows[0].count);
  } catch (error) {
    console.error('Error in getTotalMaterials:', error);
    return 0;
  }
};

// Get total cost by year (sum of all events cost for each year)
export const getTotalCostByYear = async () => {
  try {
    const result = await pool.query(`
      SELECT 
        y.id as year_id,
        y.year_name as year,
        COALESCE(SUM(ci.amount), 0) as total_cost,
        COUNT(e.id) as event_count
      FROM years y
      LEFT JOIN events e ON y.id = e.year_id
      LEFT JOIN event_cost_items ci ON e.id = ci.event_id
      GROUP BY y.id, y.year_name
      ORDER BY y.year_name ASC
    `);
    return result.rows;
  } catch (error) {
    console.error('Error in getTotalCostByYear:', error);
    return [];
  }
};

// Get total cost by year with event details
export const getDetailedCostByYear = async () => {
  const result = await pool.query(`
    SELECT 
      y.id as year_id,
      y.year_name as year,
      COALESCE(SUM(ci.amount), 0) as total_cost,
      COUNT(e.id) as event_count,
      COUNT(CASE WHEN ci.amount > 0 THEN 1 END) as events_with_cost
    FROM years y
    LEFT JOIN events e ON y.id = e.year_id
    LEFT JOIN event_cost_items ci ON e.id = ci.event_id
    GROUP BY y.id, y.year_name
    ORDER BY y.year_name ASC
  `);
  return result.rows;
};

// Get recent events (last 5)
export const getRecentEvents = async () => {
  try {
    const result = await pool.query(`
      SELECT 
        e.id,
        e.description as name,
        e.date,
        e.location,
        y.year_name as year,
        et.name as template_name,
        COALESCE(SUM(ci.amount), 0) as total_cost
      FROM events e
      LEFT JOIN years y ON e.year_id = y.id
      LEFT JOIN event_templates et ON e.template_id = et.id
      LEFT JOIN event_cost_items ci ON e.id = ci.event_id
      GROUP BY e.id, e.description, e.date, e.location, y.year_name, et.name
      ORDER BY e.date DESC
      LIMIT 5
    `);
    return result.rows;
  } catch (error) {
    console.error('Error in getRecentEvents:', error);
    return [];
  }
};

// Get top categories by item count
export const getTopCategories = async () => {
  try {
    const result = await pool.query(`
      SELECT 
        c.id,
        c.name as category_name,
        COUNT(ii.id) as item_count,
        COALESCE(SUM(st.quantity_available), 0) as available_stock,
        COALESCE(SUM(st.total_stock), 0) as total_stock,
        COALESCE(SUM(st.total_stock - st.quantity_available), 0) as used_stock
      FROM categories c
      LEFT JOIN inventory_items ii ON c.id = ii.category_id
      LEFT JOIN inventory_stock st ON ii.id = st.item_id
      GROUP BY c.id, c.name
      ORDER BY item_count DESC
      LIMIT 5
    `);
    return result.rows;
  } catch (error) {
    console.error('Error in getTopCategories:', error);
    return [];
  }
};

// Get total dashboard statistics with better error handling
export const getDashboardStats = async () => {
  try {
    // Execute queries with individual error handling
    const results = await Promise.allSettled([
      getTotalTemplates(),
      getTotalYears(),
      getTotalEvents(),
      getTotalMaterials(),
      getTotalCostByYear(),
      getRecentEvents(),
      getTopCategories()
    ]);

    // Extract successful results and handle failures
    const [
      totalTemplatesResult,
      totalYearsResult,
      totalEventsResult,
      totalMaterialsResult,
      costByYearResult,
      recentEventsResult,
      topCategoriesResult
    ] = results;

    // Helper function to extract value or default
    const getValue = (result, defaultValue = 0) => {
      return result.status === 'fulfilled' ? result.value : defaultValue;
    };

    return {
      totals: {
        templates: getValue(totalTemplatesResult),
        years: getValue(totalYearsResult),
        events: getValue(totalEventsResult),
        materials: getValue(totalMaterialsResult)
      },
      cost_by_year: getValue(costByYearResult, []),
      recent_events: getValue(recentEventsResult, []),
      top_categories: getValue(topCategoriesResult, [])
    };
  } catch (error) {
    console.error('Error in getDashboardStats:', error);
    throw error;
  }
};
