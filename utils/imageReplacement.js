import fs from 'fs';
import path from 'path';
import { deleteImageFile } from './imageUtils.js';
import { findOrCreateFolder, uploadFileToDrive } from '../services/googleDrive.service.js';

/**
 * Uploads an inventory file to Google Drive (Inventory -> items) without compression,
 * falling back to local storage if Drive is unavailable.
 * @param {string|number} itemId
 * @param {Object} reqFile
 * @returns {Promise<string>} Final image URL (/api/uploads/<fileId> or /uploads/...)
 */
export const uploadInventoryFile = async (itemId, reqFile) => {
  try {
    const buffer =
      reqFile.buffer ||
      (reqFile.path && fs.existsSync(reqFile.path)
        ? fs.readFileSync(reqFile.path)
        : null);

    if (buffer) {
      const inventoryFolderId = await findOrCreateFolder('Inventory');
      const itemsFolderId = await findOrCreateFolder('items', inventoryFolderId);

      const driveResult = await uploadFileToDrive({
        buffer,
        originalname: reqFile.originalname,
        mimetype: reqFile.mimetype,
        folderId: itemsFolderId,
        isPublic: true,
      });

      if (reqFile.path && fs.existsSync(reqFile.path)) {
        try {
          fs.unlinkSync(reqFile.path);
        } catch (cleanErr) {
          // ignore
        }
      }

      const driveUrl = `/api/uploads/${driveResult.fileId}`;
      console.log(`✅ Uploaded inventory file to Google Drive: ${driveUrl}`);
      return driveUrl;
    }
  } catch (driveErr) {
    console.warn(`⚠️ Google Drive inventory upload failed (${driveErr.message}). Falling back to local storage.`);
  }

  const tempPath = reqFile.path;
  const finalDir = path.join('uploads', 'inventory', 'items', itemId.toString());
  const finalPath = path.join(finalDir, reqFile.filename);

  if (!fs.existsSync(finalDir)) {
    fs.mkdirSync(finalDir, { recursive: true });
  }

  fs.renameSync(tempPath, finalPath);
  return `/uploads/inventory/items/${itemId}/${reqFile.filename}`;
};

/**
 * Handle image replacement for inventory items
 * @param {Object} params - Parameters for image replacement
 * @param {string} params.itemId - The item ID
 * @param {string} params.oldImagePath - The old image path from database
 * @param {Object} params.reqFile - The uploaded file from request
 * @param {Function} params.updateItemFunction - Function to update the item in database
 * @param {Object} params.updateData - Data to update the item with
 * @returns {Promise<boolean>} - Returns true if image replacement was successful
 */
export const handleImageReplacement = async ({ itemId, oldImagePath, reqFile, updateItemFunction, updateData }) => {
  try {
    if (!reqFile) {
      return true; // No new image, nothing to do
    }

    const finalImagePath = await uploadInventoryFile(itemId, reqFile);

    // Delete the old image if it exists (Drive or local)
    if (oldImagePath) {
      await deleteImageFile(oldImagePath);
    }

    // Update the item with the correct image path
    await updateItemFunction({
      ...updateData,
      item_image: finalImagePath
    });

    return true;
  } catch (error) {
    console.error('Error in handleImageReplacement:', error);
    return false;
  }
};

/**
 * Get old image path for an item
 * @param {number} itemId - The item ID
 * @returns {Promise<string|null>} - Returns the old image path or null
 */
export const getOldImagePath = async (itemId) => {
  try {
    const InventoryModel = await import('../models/inventory.model.js');
    const item = await InventoryModel.getInventoryItemById(itemId);
    return item ? item.item_image : null;
  } catch (error) {
    console.error('Error getting old image path:', error);
    return null;
  }
};
