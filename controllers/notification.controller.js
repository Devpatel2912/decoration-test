import * as NotificationModel from '../models/notification.model.js';

export const getUserNotifications = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    const limit = parseInt(req.body?.limit) || 50;
    const notifications = await NotificationModel.getUserNotifications(userId, limit);
    const unreadCount = await NotificationModel.getUnreadCount(userId);

    return res.json({
      success: true,
      message: 'Notifications retrieved successfully',
      data: {
        notifications,
        unread_count: unreadCount,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getUnreadCount = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    const count = await NotificationModel.getUnreadCount(userId);
    return res.json({
      success: true,
      data: { unread_count: count },
    });
  } catch (err) {
    next(err);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const { id } = req.body;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    if (!id) {
      return res.status(400).json({ success: false, message: 'Notification id is required' });
    }
    const updated = await NotificationModel.markAsRead(parseInt(id), userId);
    return res.json({
      success: true,
      message: 'Notification marked as read',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

export const markAllAsRead = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    await NotificationModel.markAllAsRead(userId);
    return res.json({
      success: true,
      message: 'All notifications marked as read',
    });
  } catch (err) {
    next(err);
  }
};
