import * as Cost from '../models/cost.model.js';
import * as Event from '../models/event.model.js';
import * as EventTemplate from '../models/eventTemplate.model.js';
import * as Year from '../models/year.model.js';
import {
  getOrCreateEventYearFolder,
  findOrCreateFolder,
  uploadFileToDrive,
  deleteFileFromDrive,
} from '../services/googleDrive.service.js';
import fs from 'fs';
import path from 'path';

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg', '.heic', '.heif']);
const DOCUMENT_EXTENSIONS = new Set(['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.csv', '.rtf', '.odt']);

/**
 * Deletes a cost document from Google Drive or local storage.
 */
const deleteCostDocumentFile = async (documentUrl) => {
  if (!documentUrl) return;
  if (documentUrl.startsWith('/api/uploads/')) {
    const fileId = documentUrl.replace('/api/uploads/', '').split('?')[0];
    try {
      await deleteFileFromDrive(fileId);
      console.log(`🗑️ Deleted Google Drive cost document: ${fileId}`);
    } catch (driveErr) {
      console.warn(`⚠️ Could not delete Google Drive cost document ${fileId}: ${driveErr.message}`);
    }
  } else if (documentUrl.startsWith('/uploads/')) {
    const filePath = path.join('.', documentUrl);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`🗑️ Deleted local cost document: ${filePath}`);
    }
  }
};

/**
 * Uploads a cost document (image, PDF, DOC, etc.) to Google Drive without compression,
 * falling back to local storage if Drive is unavailable.
 */
const uploadCostDocument = async (file, eventId) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isImage = IMAGE_EXTENSIONS.has(ext);
  const isPdf = ext === '.pdf';
  const isDoc = DOCUMENT_EXTENSIONS.has(ext);

  if (!isImage && !isPdf && !isDoc) {
    if (file.path && fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }
    const err = new Error('Only image, PDF, and document files (DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT, CSV, RTF, ODT) are allowed');
    err.status = 400;
    throw err;
  }

  const document_type = isImage ? 'image' : isPdf ? 'pdf' : 'document';

  // Step 1: Attempt Google Drive upload to [Event Name] -> [Year] -> cost
  try {
    let eventName = 'Event';
    let yearName = 'General';
    try {
      const ev = await Event.getEventById(eventId);
      if (ev) {
        if (ev.template_id) {
          const tpl = await EventTemplate.getTemplateById(ev.template_id);
          if (tpl && tpl.name) eventName = tpl.name;
        }
        if (ev.year_id) {
          const yr = await Year.getYearById(ev.year_id);
          if (yr && yr.year_name) yearName = yr.year_name;
        }
      }
    } catch (metaErr) {
      console.warn('⚠️ Could not resolve event/year name for cost Drive upload:', metaErr.message);
    }

    const buffer =
      file.buffer ||
      (file.path && fs.existsSync(file.path) ? fs.readFileSync(file.path) : null);

    if (buffer) {
      const { yearFolderId } = await getOrCreateEventYearFolder(eventName, yearName);
      const costFolderId = await findOrCreateFolder('cost', yearFolderId);

      const driveResult = await uploadFileToDrive({
        buffer,
        originalname: file.originalname,
        mimetype: file.mimetype,
        folderId: costFolderId,
        isPublic: true,
      });

      if (file.path && fs.existsSync(file.path)) {
        try {
          fs.unlinkSync(file.path);
        } catch (cleanErr) {
          // ignore
        }
      }

      const document_url = `/api/uploads/${driveResult.fileId}`;
      console.log(`✅ Uploaded cost document to Google Drive: ${document_url}`);
      return { document_url, document_type };
    }
  } catch (driveErr) {
    console.warn(`⚠️ Google Drive cost upload failed (${driveErr.message}). Falling back to local storage.`);
  }

  // Step 2: Fallback to local storage
  const eventDir = path.join('uploads', 'events', eventId.toString());
  const costDir = path.join(eventDir, 'cost');
  if (!fs.existsSync(costDir)) {
    fs.mkdirSync(costDir, { recursive: true });
  }

  const existingFiles = fs.readdirSync(costDir);
  const costFiles = existingFiles.filter((f) => f.startsWith('cost_'));
  const nextNumber = costFiles.length + 1;

  const fileType = isImage ? 'image' : 'document';
  const newFileName = `cost_${fileType}_${nextNumber}${ext}`;
  const newPath = path.join(costDir, newFileName);

  fs.renameSync(file.path, newPath);
  console.log(`✅ File moved from ${file.path} to ${newPath}`);

  return {
    document_url: `/uploads/events/${eventId}/cost/${newFileName}`,
    document_type,
  };
};

// Get all cost items for an event
export const getEventCostItems = async (req, res, next) => {
  try {
    const { event_id } = req.body;

    if (!event_id || isNaN(event_id)) {
      return res.status(400).json({ message: 'Valid event_id is required' });
    }

    const costItems = await Cost.getEventCostItems(event_id);
    const totalCost = await Cost.getEventCostTotal(event_id);

    res.json({
      success: true,
      message: 'Cost items retrieved successfully',
      data: {
        event_id: parseInt(event_id),
        cost_items: costItems,
        total_cost: totalCost
      }
    });
  } catch (err) {
    next(err);
  }
};

// Create a new cost item for an event
export const createCostItem = async (req, res, next) => {
  try {
    const { event_id, description, amount, document_url, document_type } = req.body;

    if (!event_id || !description || !amount) {
      return res.status(400).json({ 
        success: false,
        message: 'event_id, description, and amount are required' 
      });
    }

    let finalDocumentUrl = document_url;
    let finalDocumentType = document_type;

    // Handle file upload if present
    if (req.file) {
      try {
        const uploaded = await uploadCostDocument(req.file, event_id);
        finalDocumentUrl = uploaded.document_url;
        finalDocumentType = uploaded.document_type;
      } catch (error) {
        console.error('❌ Cost document upload error:', error);
        if (req.file.path && fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(error.status || 500).json({
          success: false,
          message: error.message || 'Failed to upload cost document',
        });
      }
    }

    const costItem = await Cost.createCostItem({
      event_id,
      description,
      amount,
      document_url: finalDocumentUrl,
      document_type: finalDocumentType
    });

    res.status(201).json({
      success: true,
      message: 'Cost item created successfully',
      data: costItem
    });
  } catch (err) {
    next(err);
  }
};

// Create a new cost item with file upload
export const createCostItemWithFile = async (req, res, next) => {
  try {
    const { event_id, description, amount } = req.body;

    if (!event_id || !description || !amount) {
      return res.status(400).json({ 
        success: false,
        message: 'event_id, description, and amount are required' 
      });
    }

    let document_url = null;
    let document_type = null;

    if (req.file) {
      try {
        const uploaded = await uploadCostDocument(req.file, event_id);
        document_url = uploaded.document_url;
        document_type = uploaded.document_type;
      } catch (error) {
        console.error('❌ Cost document upload error:', error);
        if (req.file.path && fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(error.status || 500).json({
          success: false,
          message: error.message || 'Failed to upload cost document',
        });
      }
    }

    const costItem = await Cost.createCostItem({
      event_id,
      description,
      amount,
      document_url,
      document_type
    });

    res.status(201).json({
      success: true,
      message: 'Cost item created successfully',
      data: costItem
    });
  } catch (err) {
    next(err);
  }
};

// Update a cost item
export const updateCostItem = async (req, res, next) => {
  try {
    const { id, description, amount, document_url, document_type } = req.body;

    if (!id || isNaN(id)) {
      return res.status(400).json({ 
        success: false,
        message: 'Valid cost item ID is required' 
      });
    }

    const updated = await Cost.updateCostItem(id, {
      description,
      amount,
      document_url,
      document_type
    });

    if (!updated) {
      return res.status(404).json({ 
        success: false,
        message: 'Cost item not found' 
      });
    }

    res.json({
      success: true,
      message: 'Cost item updated successfully',
      data: updated
    });
  } catch (err) {
    next(err);
  }
};

// Update a cost item with file upload
export const updateCostItemWithFile = async (req, res, next) => {
  try {
    const { id, description, amount } = req.body;

    if (!id || isNaN(id)) {
      return res.status(400).json({ 
        success: false,
        message: 'Valid cost item ID is required' 
      });
    }

    // Get existing cost item to find event_id and old document
    const existingItem = await Cost.getCostItemById(id);
    if (!existingItem) {
      return res.status(404).json({ 
        success: false,
        message: 'Cost item not found' 
      });
    }

    let document_url = existingItem.document_url;
    let document_type = existingItem.document_type;

    if (req.file) {
      try {
        // Delete old document if it exists (Drive or local)
        await deleteCostDocumentFile(existingItem.document_url);

        const uploaded = await uploadCostDocument(req.file, existingItem.event_id);
        document_url = uploaded.document_url;
        document_type = uploaded.document_type;
      } catch (error) {
        console.error('❌ Cost document upload error:', error);
        if (req.file.path && fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(error.status || 500).json({
          success: false,
          message: error.message || 'Failed to upload cost document',
        });
      }
    }

    const updated = await Cost.updateCostItem(id, {
      description,
      amount,
      document_url,
      document_type
    });

    res.json({
      success: true,
      message: 'Cost item updated successfully',
      data: updated
    });
  } catch (err) {
    next(err);
  }
};

// Delete a cost item
export const deleteCostItem = async (req, res, next) => {
  try {
    const { id } = req.body;

    if (!id || isNaN(id)) {
      return res.status(400).json({ 
        success: false,
        message: 'Valid cost item ID is required' 
      });
    }

    // Get the cost item to find the document path
    const costItem = await Cost.getCostItemById(id);
    if (costItem && costItem.document_url) {
      await deleteCostDocumentFile(costItem.document_url);
    }

    await Cost.deleteCostItem(id);
    res.json({ 
      success: true,
      message: 'Cost item deleted successfully' 
    });
  } catch (err) {
    next(err);
  }
};

// Legacy endpoints for backward compatibility
export const addEventCostSummary = async (req, res, next) => {
  try {
    const { event_id, material_cost, misc_cost } = req.body;

    if (isNaN(event_id)) {
      return res.status(400).json({ message: 'Invalid event ID' });
    }

    const result = await Cost.createOrUpdateCost(event_id, material_cost, misc_cost);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

export const getEventCostSummary = async (req, res, next) => {
  try {
    const { event_id } = req.params;

    if (isNaN(event_id)) {
      return res.status(400).json({ message: 'Invalid event ID' });
    }

    const summary = await Cost.getEventCost(event_id);
    res.json(summary);
  } catch (err) {
    next(err);
  }
};

export const updateEventCostSummary = async (req, res, next) => {
  try {
    const { event_id } = req.params;
    const { material_cost, misc_cost } = req.body;

    if (isNaN(event_id)) {
      return res.status(400).json({ message: 'Invalid event ID' });
    }

    const result = await Cost.createOrUpdateCost(event_id, material_cost, misc_cost);
    res.json(result);
  } catch (err) {
    next(err);
  }
};

export const deleteEventCostSummary = async (req, res, next) => {
  try {
    const { event_id } = req.params;

    if (isNaN(event_id)) {
      return res.status(400).json({ message: 'Invalid event ID' });
    }

    // Delete all cost items for the event
    const costItems = await Cost.getEventCostItems(event_id);
    for (const item of costItems) {
      if (item.document_url) {
        await deleteCostDocumentFile(item.document_url);
      }
      await Cost.deleteCostItem(item.id);
    }

    res.json({ message: 'Event cost deleted successfully' });
  } catch (err) {
    next(err);
  }
};
