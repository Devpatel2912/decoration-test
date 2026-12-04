import * as Gallery from '../models/gallery.model.js';
import { deleteFileFromDrive } from '../services/googleDrive.service.js';

export const uploadDesign = async ({ event_id, image_url, notes }) => {
  return await Gallery.uploadDesignImage({ event_id, image_url, notes });
};

export const uploadFinal = async ({ event_id, image_url, description }) => {
  return await Gallery.uploadFinalImage({ event_id, image_url, description });
};

export const getEventImages = async (req, res, next) => {
  try {
    const { event_id } = req.body;
    
    if (!event_id) {
      return res.status(400).json({
        success: false,
        error: 'Event ID is required in request body'
      });
    }

    const data = await Gallery.getImagesByEvent(event_id);
    
    res.json({
      success: true,
      message: 'Event images retrieved successfully',
      data: {
        event_id: parseInt(event_id),
        design_images: data.design,
        final_images: data.final,
        design_count: data.design.length,
        final_count: data.final.length,
        total_images: data.design.length + data.final.length
      }
    });
  } catch (err) {
    console.error('Error fetching event images:', err);
    res.status(500).json({
      success: false,
      error: 'Error fetching event images'
    });
  }
};

export const deleteDesignImage = async (req, res, next) => {
  try {
    const { id } = req.body;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Design image ID is required',
        details: [{ field: 'id', message: 'Design image ID is required in request body' }]
      });
    }

    // Check if the design image exists
    const existingImage = await Gallery.getDesignImageById(id);
    if (!existingImage) {
      return res.status(404).json({
        success: false,
        message: 'Design image not found',
        details: [{ field: 'id', message: `Design image with ID ${id} does not exist` }]
      });
    }

    // Delete the image from database
    const deletedImage = await Gallery.deleteDesignImage(id);
    
    // If stored in Google Drive, delete from Drive
    if (deletedImage.image_url && deletedImage.image_url.startsWith('/api/uploads/')) {
      const fileId = deletedImage.image_url.replace('/api/uploads/', '').split('?')[0];
      try {
        await deleteFileFromDrive(fileId);
        console.log(`✅ Deleted Google Drive design image file: ${fileId}`);
      } catch (driveErr) {
        console.warn(`⚠️ Could not delete Google Drive file: ${driveErr.message}`);
      }
    } else if (deletedImage.image_url && deletedImage.image_url.startsWith('/uploads/events/')) {
      const fs = await import('fs');
      const path = await import('path');
      const imagePath = path.join(process.cwd(), deletedImage.image_url);
      
      if (fs.existsSync(imagePath)) {
        try {
          fs.unlinkSync(imagePath);
          console.log(`✅ Deleted local design image file: ${deletedImage.image_url}`);
        } catch (deleteError) {
          console.log(`⚠️ Could not delete local design image file: ${deleteError.message}`);
        }
      }
    }
    
    res.json({
      success: true,
      message: 'Design image deleted successfully',
      data: { deletedImageId: id }
    });
  } catch (err) {
    console.error('Error deleting design image:', err);
    next(err);
  }
};

export const deleteFinalImage = async (req, res, next) => {
  try {
    const { id } = req.body;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Final image ID is required',
        details: [{ field: 'id', message: 'Final image ID is required in request body' }]
      });
    }

    // Check if the final image exists
    const existingImage = await Gallery.getFinalImageById(id);
    if (!existingImage) {
      return res.status(404).json({
        success: false,
        message: 'Final image not found',
        details: [{ field: 'id', message: `Final image with ID ${id} does not exist` }]
      });
    }

    // Delete the image from database
    const deletedImage = await Gallery.deleteFinalImage(id);
    
    // If stored in Google Drive, delete from Drive
    if (deletedImage.image_url && deletedImage.image_url.startsWith('/api/uploads/')) {
      const fileId = deletedImage.image_url.replace('/api/uploads/', '').split('?')[0];
      try {
        await deleteFileFromDrive(fileId);
        console.log(`✅ Deleted Google Drive final image file: ${fileId}`);
      } catch (driveErr) {
        console.warn(`⚠️ Could not delete Google Drive file: ${driveErr.message}`);
      }
    } else if (deletedImage.image_url && deletedImage.image_url.startsWith('/uploads/events/')) {
      const fs = await import('fs');
      const path = await import('path');
      const imagePath = path.join(process.cwd(), deletedImage.image_url);
      
      if (fs.existsSync(imagePath)) {
        try {
          fs.unlinkSync(imagePath);
          console.log(`✅ Deleted local final image file: ${deletedImage.image_url}`);
        } catch (deleteError) {
          console.log(`⚠️ Could not delete local final image file: ${deleteError.message}`);
        }
      }
    }
    
    res.json({
      success: true,
      message: 'Final image deleted successfully',
      data: { deletedImageId: id }
    });
  } catch (err) {
    console.error('Error deleting final image:', err);
    next(err);
  }
};