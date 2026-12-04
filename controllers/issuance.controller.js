import * as Issuance from '../models/issuance.model.js';
import * as InventoryService from '../services/inventory.service.js';

// Material Issuances
export const createIssuance = async (req, res, next) => {
  try {
    const { event_id, item_id, quantity_issued, notes } = req.body;
    
    // Validate required fields
    if (!event_id || !item_id || !quantity_issued) {
      return res.status(400).json({ 
        message: 'event_id, item_id, and quantity_issued are required' 
      });
    }
    
    // Check if there's already an issuance for this item and event
    const existingIssuances = await Issuance.getIssuancesByEvent(event_id);
    const existingIssuance = existingIssuances.find(issuance => issuance.item_id == item_id);
    
    // First deduct the material from inventory
    await InventoryService.deductMaterialStock(item_id, quantity_issued);
    
    // Then create or update the issuance record
    const issuance = await Issuance.issueMaterial({
      event_id,
      item_id,
      quantity_issued,
      notes
    });
    
    // Determine if this was a new issuance or an update
    const isUpdate = existingIssuance ? true : false;
    
    res.status(201).json({
      ...issuance,
      action: isUpdate ? 'updated' : 'created',
      message: isUpdate 
        ? `Issuance updated. Total quantity issued: ${issuance.quantity_issued}` 
        : `New issuance created. Quantity issued: ${issuance.quantity_issued}`
    });
  } catch (err) {
    next(err);
  }
};

export const getIssuancesByEvent = async (req, res, next) => {
  try {
    const { event_id } = req.params;
    const issuances = await Issuance.getIssuancesByEvent(event_id);
    res.json(issuances);
  } catch (err) {
    next(err);
  }
};

export const getAllIssuances = async (req, res, next) => {
  try {
    const issuances = await Issuance.getAllIssuances();
    res.json(issuances);
  } catch (err) {
    next(err);
  }
};

// Tool Issuances
export const createToolIssuance = async (req, res, next) => {
  try {
    const { event_id, tool_id, quantity_issued, condition, notes } = req.body;
    
    // Validate required fields
    if (!event_id || !tool_id || !quantity_issued) {
      return res.status(400).json({ 
        message: 'event_id, tool_id, and quantity_issued are required' 
      });
    }
    
    // Check if there's already an issuance for this tool and event
    const existingIssuances = await Issuance.getToolIssuancesByEvent(event_id);
    const existingIssuance = existingIssuances.find(issuance => issuance.tool_id == tool_id);
    
    // First deduct the tool from inventory
    await InventoryService.deductToolStock(tool_id, quantity_issued);
    
    // Then create or update the issuance record
    const issuance = await Issuance.issueTool({
      event_id,
      tool_id,
      quantity_issued,
      condition: condition || 'Good',
      notes
    });
    
    // Determine if this was a new issuance or an update
    const isUpdate = existingIssuance ? true : false;
    
    res.status(201).json({
      ...issuance,
      action: isUpdate ? 'updated' : 'created',
      message: isUpdate 
        ? `Tool issuance updated. Total quantity issued: ${issuance.quantity_issued}` 
        : `New tool issuance created. Quantity issued: ${issuance.quantity_issued}`
    });
  } catch (err) {
    next(err);
  }
};

export const getToolIssuancesByEvent = async (req, res, next) => {
  try {
    const { event_id } = req.params;
    const issuances = await Issuance.getToolIssuancesByEvent(event_id);
    res.json(issuances);
  } catch (err) {
    next(err);
  }
};

export const getAllToolIssuances = async (req, res, next) => {
  try {
    const issuances = await Issuance.getAllToolIssuances();
    res.json(issuances);
  } catch (err) {
    next(err);
  }
}; 