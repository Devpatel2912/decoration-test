import express from 'express';
import * as DashboardController from '../controllers/dashboard.controller.js';

const router = express.Router();

// Get complete dashboard statistics
router.post('/stats', DashboardController.getDashboardStats);

// Get total counts only
router.post('/counts', DashboardController.getTotalCounts);

// Get cost by year for graphs
router.post('/cost-by-year', DashboardController.getCostByYear);

// Get recent events
router.post('/recent-events', DashboardController.getRecentEvents);

// Get top categories
router.post('/top-categories', DashboardController.getTopCategories);

export default router;
