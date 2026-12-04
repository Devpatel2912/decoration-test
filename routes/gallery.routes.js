import express from 'express';
import * as Gallery from '../controllers/gallery.controller.js';
import * as Event from '../models/event.model.js';
import * as EventTemplate from '../models/eventTemplate.model.js';
import * as Year from '../models/year.model.js';
import { getOrCreateEventYearFolder, findOrCreateFolder, uploadFileToDrive } from '../services/googleDrive.service.js';
import upload from '../middlewares/upload.js';
import fs from 'fs';
import path from 'path';

const router = express.Router();

/**
 * Resolves Google Drive target folder: [Event Name] -> [Year] -> [subfolderName]
 */
const resolveDriveFolderForGallery = async (eventId, subfolderName) => {
  let eventName = 'Event';
  let yearName = 'General';

  if (eventId) {
    try {
      const event = await Event.getEventById(eventId);
      if (event) {
        if (event.template_id) {
          const template = await EventTemplate.getTemplateById(event.template_id);
          if (template && template.name) eventName = template.name;
        }
        if (event.year_id) {
          const year = await Year.getYearById(event.year_id);
          if (year && year.year_name) yearName = year.year_name;
        }
      }
    } catch (err) {
      console.warn('⚠️ Could not resolve event/year details:', err.message);
    }
  }

  const { yearFolderId } = await getOrCreateEventYearFolder(eventName, yearName);
  if (subfolderName) {
    return await findOrCreateFolder(subfolderName, yearFolderId);
  }
  return yearFolderId;
};

// Simple test route to verify router is working
router.post('/test', (req, res) => {
  res.json({ message: 'Gallery router is working!' });
});





// Upload routes (must come before parameterized routes)
router.post('/design', upload.array('images', 10), async (req, res, next) => {
  try {
    console.log('🎯 POST /design route called');
    console.log('📋 Request body:', req.body);
    console.log('📁 Files uploaded:', req.files ? req.files.length : 0);
    
    const { event_id, notes, image_url } = req.body;
    let uploadedImages = [];

    if (req.files && req.files.length > 0) {
      console.log(`🖼️ Processing ${req.files.length} design images for event ${event_id}`);
      
      let driveSuccess = false;
      try {
        const targetFolderId = await resolveDriveFolderForGallery(event_id, 'design_images');
        console.log(`☁️ Uploading ${req.files.length} design image(s) to Google Drive folder: ${targetFolderId}`);

        for (const file of req.files) {
          const buffer =
            file.buffer ||
            (file.path && fs.existsSync(file.path)
              ? fs.readFileSync(file.path)
              : null);
          if (!buffer) continue;

          const driveResult = await uploadFileToDrive({
            buffer,
            originalname: file.originalname,
            mimetype: file.mimetype,
            folderId: targetFolderId,
            isPublic: true,
          });

          // Clean up local temp file immediately so nothing is stored in uploads/
          if (file.path && fs.existsSync(file.path)) {
            try {
              fs.unlinkSync(file.path);
            } catch (cleanErr) {
              // ignore
            }
          }

          uploadedImages.push(`/api/uploads/${driveResult.fileId}`);
        }
        driveSuccess = true;
        console.log(`✅ Uploaded ${uploadedImages.length} design image(s) to Google Drive.`);
      } catch (driveError) {
        console.warn('⚠️ Google Drive design upload failed, falling back to local storage:', driveError.message);
      }

      if (!driveSuccess) {
        try {
          // Create local folder structure for design images
          const eventDir = path.join('uploads', 'events', event_id.toString());
          const designImagesDir = path.join(eventDir, 'design_images');
          
          if (!fs.existsSync(eventDir)) {
            fs.mkdirSync(eventDir, { recursive: true });
          }
          if (!fs.existsSync(designImagesDir)) {
            fs.mkdirSync(designImagesDir, { recursive: true });
          }
          
          const existingFiles = fs.existsSync(designImagesDir) ? fs.readdirSync(designImagesDir) : [];
          const existingDesignImages = existingFiles.filter(file => file.startsWith('design_images_'));
          const nextFileNumber = existingDesignImages.length + 1;
          
          for (let i = 0; i < req.files.length; i++) {
            const file = req.files[i];
            const filePath = file.path;
            const ext = path.extname(file.originalname);
            const newFileName = `design_images_${nextFileNumber + i}${ext}`;
            const newPath = path.join(designImagesDir, newFileName);
            
            fs.renameSync(filePath, newPath);
            const localImageUrl = `/uploads/events/${event_id}/design_images/${newFileName}`;
            uploadedImages.push(localImageUrl);
          }
        } catch (error) {
          console.error('❌ Local storage error:', error);
          for (const file of req.files) {
            if (fs.existsSync(file.path)) {
              fs.unlinkSync(file.path);
            }
          }
          return res.status(500).json({ 
            message: 'Failed to store images locally', 
            error: error.message 
          });
        }
      }
    } else if (image_url) {
      console.log(`🖼️ Processing image URL for event ${event_id}`);
      uploadedImages.push(image_url);
    } else {
      console.log('❌ No file uploaded and no image_url provided');
    }

    const imagesToSave = uploadedImages.length > 0 ? uploadedImages : (image_url ? [image_url] : []);
    
    if (imagesToSave.length === 0) {
      return res.status(400).json({ message: 'Image files or image_url is required' });
    }

    console.log(`💾 Saving ${imagesToSave.length} images to database`);
    const savedImages = [];
    
    for (const imageUrl of imagesToSave) {
      const saved = await Gallery.uploadDesign({
        event_id,
        image_url: imageUrl,
        notes
      });
      savedImages.push(saved);
    }

    console.log('✅ Database save successful:', savedImages);
    res.status(201).json({
      success: true,
      message: `Successfully uploaded ${savedImages.length} design images`,
      data: savedImages,
      count: savedImages.length
    });
  } catch (err) {
    console.error('❌ Gallery route error:', err);
    next(err);
  }
});

router.post('/final', upload.array('images', 10), async (req, res, next) => {
  try {
    console.log('🎯 POST /final route called');
    console.log('📋 Request body:', req.body);
    console.log('📁 Files uploaded:', req.files ? req.files.length : 0);
    
    const { event_id, description, image_url } = req.body;
    let uploadedImages = [];

    if (req.files && req.files.length > 0) {
      console.log(`🖼️ Processing ${req.files.length} final images for event ${event_id}`);

      let driveSuccess = false;
      try {
        const targetFolderId = await resolveDriveFolderForGallery(event_id, 'final_images');
        console.log(`☁️ Uploading ${req.files.length} final image(s) to Google Drive folder: ${targetFolderId}`);

        for (const file of req.files) {
          const buffer =
            file.buffer ||
            (file.path && fs.existsSync(file.path)
              ? fs.readFileSync(file.path)
              : null);
          if (!buffer) continue;

          const driveResult = await uploadFileToDrive({
            buffer,
            originalname: file.originalname,
            mimetype: file.mimetype,
            folderId: targetFolderId,
            isPublic: true,
          });

          // Clean up local temp file immediately so nothing is stored in uploads/
          if (file.path && fs.existsSync(file.path)) {
            try {
              fs.unlinkSync(file.path);
            } catch (cleanErr) {
              // ignore
            }
          }

          uploadedImages.push(`/api/uploads/${driveResult.fileId}`);
        }
        driveSuccess = true;
        console.log(`✅ Uploaded ${uploadedImages.length} final image(s) to Google Drive.`);
      } catch (driveError) {
        console.warn('⚠️ Google Drive final upload failed, falling back to local storage:', driveError.message);
      }

      if (!driveSuccess) {
        try {
          const eventDir = path.join('uploads', 'events', event_id.toString());
          const finalImagesDir = path.join(eventDir, 'final_images');
          
          if (!fs.existsSync(eventDir)) {
            fs.mkdirSync(eventDir, { recursive: true });
          }
          if (!fs.existsSync(finalImagesDir)) {
            fs.mkdirSync(finalImagesDir, { recursive: true });
          }
          
          const existingFiles = fs.existsSync(finalImagesDir) ? fs.readdirSync(finalImagesDir) : [];
          const existingFinalImages = existingFiles.filter(file => file.startsWith('final_images_'));
          const nextFileNumber = existingFinalImages.length + 1;
          
          for (let i = 0; i < req.files.length; i++) {
            const file = req.files[i];
            const filePath = file.path;
            const ext = path.extname(file.originalname);
            const newFileName = `final_images_${nextFileNumber + i}${ext}`;
            const newPath = path.join(finalImagesDir, newFileName);
            
            fs.renameSync(filePath, newPath);
            const localImageUrl = `/uploads/events/${event_id}/final_images/${newFileName}`;
            uploadedImages.push(localImageUrl);
          }
        } catch (error) {
          console.error('❌ Local storage error:', error);
          for (const file of req.files) {
            if (fs.existsSync(file.path)) {
              fs.unlinkSync(file.path);
            }
          }
          return res.status(500).json({ 
            message: 'Failed to store images locally', 
            error: error.message 
          });
        }
      }
    } else if (image_url) {
      console.log(`🖼️ Processing image URL for event ${event_id}`);
      uploadedImages.push(image_url);
    } else {
      console.log('❌ No file uploaded and no image_url provided');
    }

    const imagesToSave = uploadedImages.length > 0 ? uploadedImages : (image_url ? [image_url] : []);
    
    if (imagesToSave.length === 0) {
      return res.status(400).json({ message: 'Image files or image_url is required' });
    }

    console.log(`💾 Saving ${imagesToSave.length} images to database`);
    const savedImages = [];
    
    for (const imageUrl of imagesToSave) {
      const saved = await Gallery.uploadFinal({
        event_id,
        image_url: imageUrl,
        description
      });
      savedImages.push(saved);
    }

    console.log('✅ Database save successful:', savedImages);
    res.status(201).json({
      success: true,
      message: `Successfully uploaded ${savedImages.length} final images`,
      data: savedImages,
      count: savedImages.length
    });
  } catch (err) {
    console.error('❌ Gallery route error:', err);
    next(err);
  }
});





// Delete routes
router.post('/design/delete', Gallery.deleteDesignImage);
router.post('/final/delete', Gallery.deleteFinalImage);

// Get event images route (must come last)
router.post('/event/images', Gallery.getEventImages);

export default router;
