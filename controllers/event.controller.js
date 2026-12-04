import * as Event from '../models/event.model.js';
import * as EventTemplate from '../models/eventTemplate.model.js';
import * as Year from '../models/year.model.js';
import * as Gallery from '../models/gallery.model.js';
import * as Cost from '../models/cost.model.js';
import * as Issuance from '../models/issuance.model.js';
import { getOrCreateEventYearFolder, uploadFileToDrive } from '../services/googleDrive.service.js';
import fs from 'fs';
import path from 'path';

export const getEvents = async (req, res, next) => {
  try {
    const data = await Event.getAllEvents();
    res.json({
      success: true,
      message: 'Events retrieved successfully',
      data: data,
      count: data.length
    });
  } catch (err) {
    next(err);
  }
};

export const getEventList = async (req, res, next) => {
  try {
    const data = await Event.getEventList();
    res.json({
      success: true,
      message: 'Event list retrieved successfully',
      data: data,
      count: data.length
    });
  } catch (err) {
    next(err);
  }
};

export const getEvent = async (req, res, next) => {
  try {
    const { id } = req.body;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Event ID is required',
        details: [{ field: 'id', message: 'Event ID is required in request body' }]
      });
    }
    
    const data = await Event.getEventById(id);
    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
        details: [{ field: 'id', message: `Event with ID ${id} does not exist` }]
      });
    }
    
    res.json({
      success: true,
      message: 'Event retrieved successfully',
      data: data
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Helper to upload event cover image into Google Drive hierarchy: [Event Name] -> [Year]
 */
const resolveDriveUploadForEvent = async (req) => {
  if (!req.file) return null;

  const buffer =
    req.file.buffer ||
    (req.file.path && fs.existsSync(req.file.path)
      ? fs.readFileSync(req.file.path)
      : null);

  if (!buffer) return null;

  // Resolve Event Template Name
  let eventName = req.body.template_name || req.body.name || req.body.description || 'Event';
  if (req.body.template_id) {
    try {
      const template = await EventTemplate.getTemplateById(req.body.template_id);
      if (template && template.name) {
        eventName = template.name;
      }
    } catch (err) {
      console.warn('Could not fetch template by id:', err.message);
    }
  }

  // Resolve Year Name
  let yearName = req.body.year_name || 'General';
  if (req.body.year_id) {
    try {
      const year = await Year.getYearById(req.body.year_id);
      if (year && year.year_name) {
        yearName = year.year_name;
      }
    } catch (err) {
      console.warn('Could not fetch year by id:', err.message);
    }
  }

  try {
    console.log(`📁 Resolving Drive folder hierarchy: "${eventName}" -> "${yearName}"`);
    const { yearFolderId } = await getOrCreateEventYearFolder(eventName, yearName);

    console.log(`☁️ Uploading cover image to Google Drive folder "${yearName}" (${yearFolderId})...`);
    const driveResult = await uploadFileToDrive({
      buffer,
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      folderId: yearFolderId,
      isPublic: true,
    });

    // Clean up local temp file if it exists
    if (req.file.path && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (cleanErr) {
        // ignore
      }
    }

    const driveUrl = `/api/uploads/${driveResult.fileId}`;
    console.log(`✅ Uploaded to Google Drive successfully: ${driveUrl}`);
    return driveUrl;
  } catch (driveError) {
    console.warn(`⚠️ Google Drive upload failed (${driveError.message}). Falling back to local storage.`);
    return null;
  }
};

export const createEvent = async (req, res, next) => {
  try {
    console.log('🎯 Creating new event...');
    console.log('📋 Request body:', req.body);
    console.log('📁 File uploaded:', req.file ? 'Yes' : 'No');
    
    let coverImageUrl = req.body.cover_image;
    
    // Handle file upload if present
    if (req.file) {
      // Step 1: Attempt Google Drive upload to [Event Name] -> [Year] folder
      const driveImageUrl = await resolveDriveUploadForEvent(req);
      if (driveImageUrl) {
        const eventData = {
          ...req.body,
          cover_image: driveImageUrl
        };
        const event = await Event.createEvent(eventData);
        console.log(`✅ Event created successfully with Drive cover image: ${driveImageUrl}`);
        return res.status(201).json(event);
      }

      // Step 2: Fallback to local storage if Drive is unavailable
      console.log(`🖼️ Processing cover image upload to local storage fallback...`);
      const eventData = {
        ...req.body,
        cover_image: null
      };
      
      const event = await Event.createEvent(eventData);
      console.log(`✅ Event created with ID: ${event.id}`);
      
      const eventDir = path.join('uploads', 'events', event.id.toString());
      if (!fs.existsSync(eventDir)) {
        fs.mkdirSync(eventDir, { recursive: true });
      }
      
      const oldPath = req.file.path;
      const ext = path.extname(req.file.originalname);
      const newFileName = `cover_image_${event.id}${ext}`;
      const newPath = path.join(eventDir, newFileName);
      
      fs.renameSync(oldPath, newPath);
      console.log(`✅ File moved from ${oldPath} to ${newPath}`);
      
      const localImageUrl = `/uploads/events/${event.id}/${newFileName}`;
      const updatedEvent = await Event.updateEvent(event.id, {
        template_id: event.template_id,
        year_id: event.year_id,
        date: event.date,
        location: event.location,
        description: event.description,
        cover_image: localImageUrl
      });
      
      console.log('✅ Event created successfully with local cover image');
      return res.status(201).json(updatedEvent);
      
    } else if (coverImageUrl) {
      const event = await Event.createEvent(req.body);
      return res.status(201).json(event);
    } else {
      const event = await Event.createEvent(req.body);
      return res.status(201).json(event);
    }
  } catch (err) {
    console.error('❌ Error in createEvent:', err);
    next(err);
  }
};

export const updateEvent = async (req, res, next) => {
  try {
    console.log('🎯 Updating event...');
    console.log('📋 Request body:', req.body);
    console.log('📁 File uploaded:', req.file ? 'Yes' : 'No');
    
    const { id } = req.body;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Event ID is required',
        details: [{ field: 'id', message: 'Event ID is required in request body' }]
      });
    }
    
    if (req.file) {
      // Step 1: Attempt Google Drive upload to [Event Name] -> [Year] folder
      const driveImageUrl = await resolveDriveUploadForEvent(req);
      if (driveImageUrl) {
        const updatedEvent = await Event.updateEvent(id, {
          ...req.body,
          cover_image: driveImageUrl
        });
        console.log(`✅ Event updated successfully with Drive cover image: ${driveImageUrl}`);
        return res.json(updatedEvent);
      }

      // Step 2: Fallback to local storage
      console.log(`🖼️ Processing cover image update to local storage fallback...`);
      const existingEvent = await Event.getEventById(id);
      
      if (existingEvent && existingEvent.cover_image && existingEvent.cover_image.startsWith('/uploads/events/')) {
        const oldImagePath = path.join(process.cwd(), existingEvent.cover_image);
        if (fs.existsSync(oldImagePath)) {
          try {
            fs.unlinkSync(oldImagePath);
            console.log(`✅ Deleted old cover image: ${existingEvent.cover_image}`);
          } catch (deleteError) {
            console.log(`⚠️ Could not delete old image: ${deleteError.message}`);
          }
        }
      }
      
      const eventDir = path.join('uploads', 'events', id.toString());
      if (!fs.existsSync(eventDir)) {
        fs.mkdirSync(eventDir, { recursive: true });
      }
      
      const oldPath = req.file.path;
      const ext = path.extname(req.file.originalname);
      const newFileName = `cover_image_${id}${ext}`;
      const newPath = path.join(eventDir, newFileName);
      
      fs.renameSync(oldPath, newPath);
      console.log(`✅ File moved from ${oldPath} to ${newPath}`);
      
      const localImageUrl = `/uploads/events/${id}/${newFileName}`;
      console.log(`✅ New image stored locally at: ${localImageUrl}`);
      
      const updatedEvent = await Event.updateEvent(id, {
        ...req.body,
        cover_image: localImageUrl
      });
      
      console.log('✅ Event updated successfully with new local cover image');
      return res.json(updatedEvent);
      
    } else {
      const event = await Event.updateEvent(id, req.body);
      return res.json(event);
    }
  } catch (err) {
    console.error('❌ Error in updateEvent:', err);
    next(err);
  }
};

export const deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.body;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Event ID is required',
        details: [{ field: 'id', message: 'Event ID is required in request body' }]
      });
    }
    
    // Get the existing event to check for cover image
    const existingEvent = await Event.getEventById(id);
    
    // Delete the event from database
    await Event.deleteEvent(id);
    
    // Clean up the event folder and all its contents
    if (existingEvent && existingEvent.cover_image && existingEvent.cover_image.startsWith('/uploads/events/')) {
      const eventDir = path.join(process.cwd(), 'uploads', 'events', id.toString());
      if (fs.existsSync(eventDir)) {
        try {
          // Remove the entire event directory and all its contents
          fs.rmSync(eventDir, { recursive: true, force: true });
          console.log(`✅ Deleted event folder: ${eventDir}`);
        } catch (deleteError) {
          console.log(`⚠️ Could not delete event folder: ${deleteError.message}`);
        }
      }
    }
    
    res.json({
      success: true,
      message: 'Event deleted successfully',
      data: { deletedEventId: id }
    });
  } catch (err) {
    next(err);
  }
};

export const getEventDetails = async (req, res, next) => {
  try {
    const { id, template_id, year_id } = req.body;
    
    let event;
    let event_id;
    
    // Check if we have template_id and year_id (new way)
    if (template_id && year_id) {
      event = await Event.getEventByTemplateAndYear(template_id, year_id);
      if (!event) {
        return res.status(404).json({
          success: false,
          message: 'Event not found',
          details: [{ field: 'template_id, year_id', message: `Event with template_id ${template_id} and year_id ${year_id} does not exist` }]
        });
      }
      event_id = event.id;
    }
    // Check if we have id (old way)
    else if (id) {
      event = await Event.getEventById(id);
      if (!event) {
        return res.status(404).json({
          success: false,
          message: 'Event not found',
          details: [{ field: 'id', message: `Event with ID ${id} does not exist` }]
        });
      }
      event_id = id;
    }
    // Neither way provided
    else {
      return res.status(400).json({
        success: false,
        message: 'Event identifier is required',
        details: [{ field: 'id or template_id, year_id', message: 'Either event ID or template_id and year_id are required in request body' }]
      });
    }
    
    // Fetch gallery (design and final images)
    const gallery = await Gallery.getImagesByEvent(event_id);
    // Fetch cost summary
    const cost = await Cost.getEventCost(event_id);
    // Fetch issuances
    const issuances = await Issuance.getIssuancesByEvent(event_id);

    res.json({
      success: true,
      message: 'Event details retrieved successfully',
      data: {
        event,
        gallery,
        cost,
        issuances
      }
    });
  } catch (err) {
    next(err);
  }
};


