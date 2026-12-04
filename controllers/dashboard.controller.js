import * as DashboardModel from '../models/dashboard.model.js';

export const getDashboardStats = async (req, res) => {
  try {
    const dashboardStats = await DashboardModel.getDashboardStats();
    
    res.json({
      success: true,
      message: 'Dashboard statistics retrieved successfully',
      data: dashboardStats
    });
  } catch (error) {
    console.error('Error fetching dashboard statistics:', error);
    res.status(500).json({ 
      success: false,
      error: 'Internal server error while fetching dashboard statistics' 
    });
  }
};

export const getTotalCounts = async (req, res) => {
  try {
    const [
      totalTemplates,
      totalYears,
      totalEvents,
      totalMaterials
    ] = await Promise.all([
      DashboardModel.getTotalTemplates(),
      DashboardModel.getTotalYears(),
      DashboardModel.getTotalEvents(),
      DashboardModel.getTotalMaterials()
    ]);

    res.json({
      success: true,
      message: 'Total counts retrieved successfully',
      data: {
        templates: totalTemplates,
        years: totalYears,
        events: totalEvents,
        materials: totalMaterials
      }
    });
  } catch (error) {
    console.error('Error fetching total counts:', error);
    res.status(500).json({ 
      success: false,
      error: 'Internal server error while fetching total counts' 
    });
  }
};

export const getCostByYear = async (req, res) => {
  try {
    const costByYear = await DashboardModel.getTotalCostByYear();
    
    res.json({
      success: true,
      message: 'Cost by year retrieved successfully',
      data: {
        cost_by_year: costByYear,
        count: costByYear.length
      }
    });
  } catch (error) {
    console.error('Error fetching cost by year:', error);
    res.status(500).json({ 
      success: false,
      error: 'Internal server error while fetching cost by year' 
    });
  }
};

export const getRecentEvents = async (req, res) => {
  try {
    const recentEvents = await DashboardModel.getRecentEvents();
    
    res.json({
      success: true,
      message: 'Recent events retrieved successfully',
      data: {
        recent_events: recentEvents,
        count: recentEvents.length
      }
    });
  } catch (error) {
    console.error('Error fetching recent events:', error);
    res.status(500).json({ 
      success: false,
      error: 'Internal server error while fetching recent events' 
    });
  }
};

export const getTopCategories = async (req, res) => {
  try {
    const topCategories = await DashboardModel.getTopCategories();
    
    res.json({
      success: true,
      message: 'Top categories retrieved successfully',
      data: {
        top_categories: topCategories,
        count: topCategories.length
      }
    });
  } catch (error) {
    console.error('Error fetching top categories:', error);
    res.status(500).json({ 
      success: false,
      error: 'Internal server error while fetching top categories' 
    });
  }
};
