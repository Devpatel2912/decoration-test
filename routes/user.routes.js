import express from 'express';
import * as User from '../controllers/user.controller.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Create new user
router.post('/create', User.createUser);

// Get all users
router.post('/getAll', User.getAllUsers);

// User login
router.post('/login', User.loginUser);

// Update user by ID
router.post('/update', User.updateUser);

// Delete user by ID
router.post('/delete', User.deleteUser);

// Save/update FCM device token (requires auth)
router.post('/saveFcmToken', authenticate, User.saveFcmToken);

export default router;
