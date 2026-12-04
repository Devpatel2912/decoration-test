import express from 'express';
import * as NotificationController from '../controllers/notification.controller.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(authenticate);

router.post('/getAll', NotificationController.getUserNotifications);
router.post('/unreadCount', NotificationController.getUnreadCount);
router.post('/markAsRead', NotificationController.markAsRead);
router.post('/markAllAsRead', NotificationController.markAllAsRead);

export default router;
