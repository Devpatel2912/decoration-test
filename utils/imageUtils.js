import fs from 'fs';
import path from 'path';
import { deleteFileFromDrive } from '../services/googleDrive.service.js';

/**
 * Delete an image file from Google Drive or the local filesystem
 * @param {string} imagePath - The path or Drive URL (/api/uploads/<fileId>) to delete
 * @returns {Promise<boolean>} - Returns true if file was deleted, false if file didn't exist or couldn't be deleted
 */
export const deleteImageFile = async (imagePath) => {
  try {
    if (!imagePath || imagePath === null) {
      return false; // No image to delete
    }

    if (imagePath.startsWith('/api/uploads/')) {
      const fileId = imagePath.replace('/api/uploads/', '').split('?')[0];
      await deleteFileFromDrive(fileId);
      console.log(`✅ Deleted old Google Drive image: ${fileId}`);
      return true;
    }

    // Remove leading slash if present to make it relative to project root
    const cleanPath = imagePath.startsWith('/') ? imagePath.slice(1) : imagePath;
    const fullPath = path.resolve(cleanPath);

    // Check if file exists
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      console.log(`✅ Deleted old image: ${fullPath}`);
      return true;
    } else {
      console.log(`⚠️ Image file not found: ${fullPath}`);
      return false;
    }
  } catch (error) {
    console.error(`❌ Error deleting image file ${imagePath}:`, error);
    return false;
  }
};

/**
 * Delete multiple image files
 * @param {string[]} imagePaths - Array of image paths to delete
 * @returns {Promise<boolean[]>} - Returns array of boolean results for each deletion
 */
export const deleteMultipleImageFiles = async (imagePaths) => {
  if (!Array.isArray(imagePaths)) {
    return [];
  }

  const results = await Promise.all(
    imagePaths.map(imagePath => deleteImageFile(imagePath))
  );

  return results;
};

/**
 * Clean up empty directories after image deletion
 * @param {string} directoryPath - The directory path to check and clean up
 */
export const cleanupEmptyDirectory = (directoryPath) => {
  try {
    if (!directoryPath) return;

    const cleanPath = directoryPath.startsWith('/') ? directoryPath.slice(1) : directoryPath;
    const fullPath = path.resolve(cleanPath);

    if (fs.existsSync(fullPath)) {
      const files = fs.readdirSync(fullPath);
      if (files.length === 0) {
        fs.rmdirSync(fullPath);
        console.log(`✅ Removed empty directory: ${fullPath}`);
      }
    }
  } catch (error) {
    console.error(`❌ Error cleaning up directory ${directoryPath}:`, error);
  }
};
