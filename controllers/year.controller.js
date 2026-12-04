import * as Year from '../models/year.model.js';
import * as Event from '../models/event.model.js';
import * as EventTemplate from '../models/eventTemplate.model.js';
import {
  getOrCreateEventYearFolder,
  findOrCreateFolder,
  uploadFileToDrive,
  deleteFileFromDrive,
} from '../services/googleDrive.service.js';
import fs from 'fs';
import path from 'path';

const parseBooleanFlag = (value, fieldName) => {
  if (value === undefined) {
    return false;
  }

  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();

    if (['yes', 'true', '1'].includes(normalized)) {
      return true;
    }

    if (['no', 'false', '0', ''].includes(normalized)) {
      return false;
    }
  }

  if (typeof value === 'number') {
    if (value === 1) return true;
    if (value === 0) return false;
  }

  throw new Error(`${fieldName} must be a boolean or yes/no value`);
};

export const getYears = async (req, res, next) => {
  try {
    const years = await Year.getAllYears();
    res.json(years);
  } catch (err) {
    next(err);
  }
};

export const getYearsByTemplate = async (req, res, next) => {
  try {
    const { event_template_id } = req.body;

    // Validate required fields
    if (!event_template_id) {
      return res.status(400).json({
        message: 'event_template_id is required'
      });
    }

    const years = await Year.getYearsByTemplate(event_template_id);
    res.json(years);
  } catch (err) {
    next(err);
  }
};

export const getYearById = async (req, res, next) => {
  try {
    const { id } = req.body;

    // Validate required fields
    if (!id) {
      return res.status(400).json({
        message: 'id is required'
      });
    }

    const year = await Year.getYearById(id);

    if (!year) {
      return res.status(404).json({
        message: 'Year not found'
      });
    }

    res.json(year);
  } catch (err) {
    next(err);
  }
};

export const createYear = async (req, res, next) => {
  try {
    const { year_name, event_template_id, has_design, has_inventory, has_costs } = req.body;

    // Validate required fields
    if (!year_name) {
      return res.status(400).json({
        message: 'year_name is required'
      });
    }

    if (!event_template_id) {
      return res.status(400).json({
        message: 'event_template_id is required'
      });
    }

    // Check for duplicates within the same template
    const isDuplicate = await Year.checkDuplicateYear(year_name, event_template_id);
    if (isDuplicate) {
      return res.status(400).json({
        message: 'Year name already exists for this template'
      });
    }

    let parsedFlags;
    try {
      parsedFlags = {
        has_design: parseBooleanFlag(has_design, 'has_design'),
        has_inventory: parseBooleanFlag(has_inventory, 'has_inventory'),
        has_costs: parseBooleanFlag(has_costs, 'has_costs')
      };
    } catch (validationError) {
      return res.status(400).json({
        message: validationError.message
      });
    }

    const year = await Year.createYear(year_name, event_template_id, parsedFlags);
    res.status(201).json(year);
  } catch (err) {
    next(err);
  }
};

export const updateYear = async (req, res, next) => {
  try {
    const { id, year_name, event_template_id, has_design, has_inventory, has_costs } = req.body;

    // Validate required fields
    if (!id) {
      return res.status(400).json({
        message: 'id is required'
      });
    }

    if (!event_template_id) {
      return res.status(400).json({
        message: 'event_template_id is required'
      });
    }

    // Check if year exists
    const existingYear = await Year.getYearById(id);
    if (!existingYear) {
      return res.status(404).json({
        message: 'Year not found'
      });
    }

    const targetYearName = year_name !== undefined ? year_name : existingYear.year_name;

    // Check for duplicates within the same template (excluding current year)
    const isDuplicate = await Year.checkDuplicateYear(targetYearName, event_template_id, id);
    if (isDuplicate) {
      return res.status(400).json({
        message: 'Year name already exists for this template'
      });
    }

    let parsedFlags;
    try {
      parsedFlags = {
        has_design: has_design !== undefined ? parseBooleanFlag(has_design, 'has_design') : existingYear.has_design,
        has_inventory: has_inventory !== undefined ? parseBooleanFlag(has_inventory, 'has_inventory') : existingYear.has_inventory,
        has_costs: has_costs !== undefined ? parseBooleanFlag(has_costs, 'has_costs') : existingYear.has_costs
      };
    } catch (validationError) {
      return res.status(400).json({
        message: validationError.message
      });
    }

    const updated = await Year.updateYear(id, targetYearName, event_template_id, parsedFlags);
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

export const deleteYear = async (req, res, next) => {
  try {
    const { id } = req.body;

    // Validate required fields
    if (!id) {
      return res.status(400).json({
        message: 'id is required'
      });
    }

    // Check if year exists
    const existingYear = await Year.getYearById(id);
    if (!existingYear) {
      return res.status(404).json({
        message: 'Year not found'
      });
    }

    // Delete associated files/folder
    try {
      const yearDir = path.join('uploads', 'years', id.toString());
      if (fs.existsSync(yearDir)) {
        fs.rmSync(yearDir, { recursive: true, force: true });
        console.log(`Deleted folder: ${yearDir}`);
      }
    } catch (error) {
      console.error('Error deleting year folder:', error);
    }

    await Year.deleteYear(id);
    res.json({ message: 'Year deleted successfully' });
  } catch (err) {
    next(err);
  }
};

// --- New Document Management Controllers ---

export const getYearDocuments = async (req, res, next) => {
  try {
    const { event_id } = req.body;
    if (!event_id) {
      return res.status(400).json({ message: 'event_id is required' });
    }
    const documents = await Year.getYearDocuments(event_id);
    res.json(documents);
  } catch (err) {
    next(err);
  }
};

export const uploadYearDocument = async (req, res, next) => {
  try {
    const { event_id, description } = req.body;

    if (!event_id) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'event_id is required' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'file is required' });
    }

    // Verify event exists
    const event = await Event.getEventById(event_id);
    if (!event) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(404).json({ message: 'Event not found' });
    }

    // Resolve event template name and year name
    let eventName = 'Event';
    let yearName = 'General';
    if (event.template_id) {
      try {
        const template = await EventTemplate.getTemplateById(event.template_id);
        if (template && template.name) eventName = template.name;
      } catch (err) {
        console.warn('⚠️ Could not resolve template name:', err.message);
      }
    }
    if (event.year_id) {
      try {
        const yr = await Year.getYearById(event.year_id);
        if (yr && yr.year_name) yearName = yr.year_name;
      } catch (err) {
        console.warn('⚠️ Could not resolve year name:', err.message);
      }
    }

    let fileUrl = null;
    let driveSuccess = false;

    // Step 1: Attempt Google Drive upload to [Event Name] -> [Year] -> [documents]
    try {
      const { yearFolderId } = await getOrCreateEventYearFolder(eventName, yearName);
      const docFolderId = await findOrCreateFolder('documents', yearFolderId);

      const buffer =
        req.file.buffer ||
        (req.file.path && fs.existsSync(req.file.path)
          ? fs.readFileSync(req.file.path)
          : null);

      if (buffer) {
        const driveResult = await uploadFileToDrive({
          buffer,
          originalname: req.file.originalname,
          mimetype: req.file.mimetype,
          folderId: docFolderId,
          isPublic: true,
        });

        // Clean up temp file immediately so nothing is stored in uploads/
        if (req.file.path && fs.existsSync(req.file.path)) {
          try {
            fs.unlinkSync(req.file.path);
          } catch (cleanErr) {
            // ignore
          }
        }

        fileUrl = `/api/uploads/${driveResult.fileId}`;
        driveSuccess = true;
        console.log(`✅ Uploaded document to Google Drive: ${fileUrl}`);
      }
    } catch (driveErr) {
      console.warn('⚠️ Google Drive document upload failed, falling back to local storage:', driveErr.message);
    }

    // Step 2: Fallback to local storage if Drive upload failed
    if (!driveSuccess) {
      const eventDir = path.join('uploads', 'events', event_id.toString(), 'documents');
      if (!fs.existsSync(eventDir)) {
        fs.mkdirSync(eventDir, { recursive: true });
      }

      const timestamp = Date.now();
      const ext = path.extname(req.file.originalname);
      const fileName = `doc_${timestamp}${ext}`;
      const newPath = path.join(eventDir, fileName);

      fs.renameSync(req.file.path, newPath);
      fileUrl = `/uploads/events/${event_id}/documents/${fileName}`;
    }

    const newDoc = await Year.addYearDocument(event_id, description, fileUrl);
    res.status(201).json(newDoc);
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    next(err);
  }
};

export const updateYearDocumentDescription = async (req, res, next) => {
  try {
    const { id, description } = req.body;
    if (!id) {
      return res.status(400).json({ message: 'Document id is required' });
    }

    const doc = await Year.getDocumentById(id);
    if (!doc) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const updated = await Year.updateDocumentDescription(id, description || '');
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

export const deleteYearDocument = async (req, res, next) => {
  try {
    const { id } = req.body;
    if (!id) {
      return res.status(400).json({ message: 'Document id is required' });
    }

    const doc = await Year.getDocumentById(id);
    if (!doc) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // If stored in Google Drive, delete from Drive
    if (doc.file_url && doc.file_url.startsWith('/api/uploads/')) {
      const fileId = doc.file_url.replace('/api/uploads/', '').split('?')[0];
      try {
        await deleteFileFromDrive(fileId);
        console.log(`✅ Deleted Google Drive document file: ${fileId}`);
      } catch (driveErr) {
        console.warn(`⚠️ Could not delete Google Drive document: ${driveErr.message}`);
      }
    } else if (doc.file_url) {
      const filePath = path.join(process.cwd(), doc.file_url.substring(1));
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await Year.deleteDocument(id);
    res.json({ message: 'Document deleted successfully' });
  } catch (err) {
    next(err);
  }
};