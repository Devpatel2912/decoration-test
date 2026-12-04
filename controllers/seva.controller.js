import * as Seva from '../models/seva.model.js';
import * as NotificationModel from '../models/notification.model.js';
import { getUserFcmToken } from '../models/user.model.js';
import { sendFcmPush } from '../utils/fcm.js';
import pool from '../config/db.js';


export const getEventSevas = async (req, res, next) => {
  try {
    const { event_id } = req.body;
    if (!event_id || isNaN(event_id)) {
      return res.status(400).json({ success: false, message: 'Valid event_id is required' });
    }

    const sevas = await Seva.getEventSevas(parseInt(event_id));
    return res.json({
      success: true,
      message: 'Seva items retrieved successfully',
      data: {
        event_id: parseInt(event_id),
        sevas: sevas
      }
    });
  } catch (err) {
    next(err);
  }
};

export const createSevas = async (req, res, next) => {
  try {
    const { event_id, person_name, seva_name, seva_names, user_id } = req.body;

    if (!event_id || isNaN(event_id)) {
      return res.status(400).json({ success: false, message: 'Valid event_id is required' });
    }
    if (!person_name || !person_name.trim()) {
      return res.status(400).json({ success: false, message: 'person_name is required' });
    }

    const parsedEventId = parseInt(event_id);
    const parsedUserId = user_id ? parseInt(user_id) : null;
    // Resolve targetUserId from person_name if not directly provided
    let targetUserId = parsedUserId;
    if (!targetUserId && person_name) {
      try {
        const userLookup = await pool.query(
          'SELECT id, role, username FROM users WHERE LOWER(TRIM(username)) = LOWER(TRIM($1)) LIMIT 1',
          [person_name.trim()]
        );
        if (userLookup.rows.length > 0) {
          targetUserId = userLookup.rows[0].id;
        }
      } catch (_) {}
    }

    let createdItems = [];
    if (Array.isArray(seva_names) && seva_names.length > 0) {
      createdItems = await Seva.createBatchSevas(parsedEventId, person_name, seva_names, targetUserId);
    } else if (seva_name && seva_name.trim()) {
      const item = await Seva.createSevaItem({
        eventId: parsedEventId,
        personName: person_name,
        sevaName: seva_name,
        userId: targetUserId
      });
      createdItems = [item];
    } else {
      return res.status(400).json({ success: false, message: 'At least one seva_name is required' });
    }

    // Trigger Notification ONLY to the assigned user (never to the admin creating it)
    if (targetUserId) {
      try {
        const actorId = req.user?.id;
        
        // Fetch target user info to verify role and identity
        const targetRes = await pool.query('SELECT id, role FROM users WHERE id = $1', [targetUserId]);
        const targetUser = targetRes.rows[0];

        // Send notification only if target is not the admin performing the action
        if (targetUser && targetUser.id !== actorId) {
          const eventRes = await pool.query(
            `SELECT COALESCE(et.name, e.description, 'Event #' || e.id) AS title 
             FROM events e 
             LEFT JOIN event_templates et ON e.template_id = et.id 
             WHERE e.id = $1`,
            [parsedEventId]
          );
          const eventTitle = eventRes.rows[0]?.title || 'Event #' + parsedEventId;
          const taskSummary = createdItems.map(i => i.seva_name).join(', ');

          const notification = await NotificationModel.createNotification({
            userId: targetUser.id,
            title: 'New Seva Assigned: ' + eventTitle,
            message: 'You have been assigned ' + createdItems.length + ' seva(s): ' + taskSummary,
            type: 'seva_assigned',
            data: {
              event_id: parsedEventId,
              sevas_count: createdItems.length
            }
          });

          // ── Fire FCM push so viewer gets it even when app is closed ──
          const fcmToken = await getUserFcmToken(targetUser.id);
          if (fcmToken) {
            await sendFcmPush(
              fcmToken,
              'New Seva Assigned: ' + eventTitle,
              'You have been assigned ' + createdItems.length + ' seva(s): ' + taskSummary,
              {
                type: 'seva_assigned',
                event_id: String(parsedEventId),
                id: String(notification?.id ?? ''),
              }
            );
          }
        }
      } catch (notifErr) {
        console.error('Error dispatching assignment notification:', notifErr);
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Seva assigned successfully',
      data: createdItems
    });
  } catch (err) {
    next(err);
  }
};

export const toggleSevaStatus = async (req, res, next) => {
  try {
    const { id, is_completed } = req.body;
    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Valid id is required' });
    }
    if (typeof is_completed !== 'boolean') {
      return res.status(400).json({ success: false, message: 'is_completed boolean is required' });
    }

    const updated = await Seva.toggleSeva(parseInt(id), is_completed);

    // If marked as completed, send notifications:
    // 1) All Admins
    // 2) Other users assigned in that same event
    if (is_completed && updated) {
      try {
        const sevaDetails = await pool.query(
          `SELECT es.*, COALESCE(et.name, e.description, 'Event #' || e.id) AS event_title 
           FROM event_sevas es 
           JOIN events e ON e.id = es.event_id 
           LEFT JOIN event_templates et ON e.template_id = et.id
           WHERE es.id = $1`,
          [parseInt(id)]
        );

        const currentSeva = sevaDetails.rows[0];
        if (currentSeva) {
          const eventTitle = currentSeva.event_title || 'Event #' + currentSeva.event_id;
          const currentActorId = req.user?.id || null;

          // 1. Get all Admins
          const adminRows = await pool.query("SELECT id FROM users WHERE role = 'admin'");
          const adminIds = adminRows.rows.map(r => r.id);

          // 2. Get other users who have sevas assigned in this event
          const peerRows = await pool.query(
            `SELECT DISTINCT user_id FROM event_sevas 
             WHERE event_id = $1 AND user_id IS NOT NULL`,
            [currentSeva.event_id]
          );
          const peerIds = peerRows.rows.map(r => r.user_id);

          // Combine recipients, excluding the user who triggered the completion if known
          const recipientSet = new Set([...adminIds, ...peerIds]);
          if (currentActorId) {
            recipientSet.delete(currentActorId);
          }

          const notificationItems = Array.from(recipientSet).map(targetUserId => ({
            userId: targetUserId,
            title: 'Seva Completed: ' + eventTitle,
            message: currentSeva.person_name + ' marked "' + currentSeva.seva_name + '" as completed.',
            type: 'seva_completed',
            data: {
              event_id: currentSeva.event_id,
              seva_id: currentSeva.id
            }
          }));

          if (notificationItems.length > 0) {
            await NotificationModel.createBulkNotifications(notificationItems);

            // ── Fire FCM push so recipients get it even when app is closed ──
            for (const targetUserId of recipientSet) {
              try {
                const fcmToken = await getUserFcmToken(targetUserId);
                if (fcmToken) {
                  await sendFcmPush(
                    fcmToken,
                    'Seva Completed: ' + eventTitle,
                    currentSeva.person_name + ' marked "' + currentSeva.seva_name + '" as completed.',
                    {
                      type: 'seva_completed',
                      event_id: String(currentSeva.event_id),
                      seva_id: String(currentSeva.id),
                    }
                  );
                }
              } catch (pushErr) {
                console.error(`FCM push error for user ${targetUserId}:`, pushErr.message);
              }
            }
          }
        }
      } catch (notifErr) {
        console.error('Error dispatching completion notification:', notifErr);
      }
    }

    return res.json({
      success: true,
      message: 'Seva status updated successfully',
      data: updated
    });
  } catch (err) {
    next(err);
  }
};

export const updateSeva = async (req, res, next) => {
  try {
    const { id, person_name, seva_name, is_completed, user_id } = req.body;
    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Valid id is required' });
    }

    const updated = await Seva.updateSeva(parseInt(id), {
      personName: person_name,
      sevaName: seva_name,
      isCompleted: is_completed,
      userId: user_id ? parseInt(user_id) : undefined
    });

    return res.json({
      success: true,
      message: 'Seva updated successfully',
      data: updated
    });
  } catch (err) {
    next(err);
  }
};

export const deleteSeva = async (req, res, next) => {
  try {
    const { id } = req.body;
    if (!id || isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Valid id is required' });
    }

    await Seva.deleteSeva(parseInt(id));
    return res.json({
      success: true,
      message: 'Seva deleted successfully'
    });
  } catch (err) {
    next(err);
  }
};

export const deletePersonSevas = async (req, res, next) => {
  try {
    const { event_id, person_name } = req.body;
    if (!event_id || !person_name) {
      return res.status(400).json({ success: false, message: 'event_id and person_name are required' });
    }

    await Seva.deletePersonSevas(parseInt(event_id), person_name);
    return res.json({
      success: true,
      message: 'All sevas for ' + person_name + ' deleted successfully'
    });
  } catch (err) {
    next(err);
  }
};
