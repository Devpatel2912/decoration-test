import express from 'express';
import * as InventoryController from '../controllers/inventory.controller.js';
import upload from '../middlewares/upload.js';
import { handleMulterError } from '../middlewares/multerErrorHandler.js';

const router = express.Router();

// Categories
router.post('/categories/create', InventoryController.createCategory);
router.post('/categories/getAll', InventoryController.getAllCategories);
router.post('/categories/getById', InventoryController.getCategoryById);
router.post('/categories/update', InventoryController.updateCategory);
router.post('/categories/delete', InventoryController.deleteCategory);

// Inventory Items
router.post('/items/create', upload.single('item_image'), InventoryController.createInventoryItem);
router.post('/items/getAll', InventoryController.getAllInventoryItems);
router.post('/items/getList', InventoryController.getInventoryItemList);
router.post('/items/getById', InventoryController.getInventoryItemById);
router.post('/items/update', upload.single('item_image'), InventoryController.updateInventoryItem);
router.post('/items/delete', InventoryController.deleteInventoryItem);

// Stock
router.post('/stock/create', InventoryController.createStock);
router.post('/stock/getByItemId', InventoryController.getStockByItemId);
router.post('/stock/update', InventoryController.updateStock);
router.post('/stock/getAll', InventoryController.getAllStock);

// Total Stock Management
router.post('/stock/updateTotalStock', InventoryController.updateTotalStock);
router.post('/stock/summary', InventoryController.getStockSummary);
router.post('/stock/lowStock', InventoryController.getLowStockItems);

// Material Issuances
router.post('/issuances/create', InventoryController.createMaterialIssuance);
router.post('/issuances/getAll', InventoryController.getAllMaterialIssuances);
router.post('/issuances/getHistoryByItemId', InventoryController.getMaterialIssuanceHistoryByItemId);
router.post('/issuances/getHistoryByEventId', InventoryController.getMaterialIssuanceHistoryByEventId);
router.post('/issuances/getById', InventoryController.getMaterialIssuanceById);
router.post('/issuances/update', InventoryController.updateMaterialIssuance);
router.post('/issuances/delete', InventoryController.deleteMaterialIssuance);

// Transactions (Stock Movements)
router.post('/transactions', InventoryController.recordTransaction);
router.post('/stock/balance', InventoryController.getStockBalance);

// Category-specific routes
// Furniture
router.post('/furniture', InventoryController.getAllFurnitureItems);
router.post('/furniture/create', upload.single('item_image'), InventoryController.createFurnitureItem);
router.post('/furniture/update', upload.single('item_image'), InventoryController.updateFurnitureItem);
router.post('/furniture/:id', InventoryController.getFurnitureItemById);

// Fabric
router.post('/fabric', InventoryController.getAllFabricItems);
router.post('/fabric/create', upload.single('item_image'), InventoryController.createFabricItem);
router.post('/fabric/update', upload.single('item_image'), InventoryController.updateFabricItem);
router.post('/fabric/:id', InventoryController.getFabricItemById);

// Frame Structures
router.post('/frame-structures', InventoryController.getAllFrameStructureItems);
router.post('/frame-structures/create', upload.single('item_image'), InventoryController.createFrameStructureItem);
router.post('/frame-structures/update', upload.single('item_image'), InventoryController.updateFrameStructureItem);
router.post('/frame-structures/:id', InventoryController.getFrameStructureItemById);

// Carpets
router.post('/carpets', InventoryController.getAllCarpetItems);
router.post('/carpets/create', upload.single('item_image'), InventoryController.createCarpetItem);
router.post('/carpets/update', upload.single('item_image'), InventoryController.updateCarpetItem);
router.post('/carpets/:id', InventoryController.getCarpetItemById);

// Thermocol Materials
router.post('/thermocol-materials', InventoryController.getAllThermocolMaterialItems);
router.post('/thermocol-materials/create', upload.single('item_image'), InventoryController.createThermocolMaterialItem);
router.post('/thermocol-materials/update', upload.single('item_image'), InventoryController.updateThermocolMaterialItem);
router.post('/thermocol-materials/:id', InventoryController.getThermocolMaterialItemById);

// Stationery
router.post('/stationery', InventoryController.getAllStationeryItems);
router.post('/stationery/create', upload.single('item_image'), InventoryController.createStationeryItem);
router.post('/stationery/update', upload.single('item_image'), InventoryController.updateStationeryItem);
router.post('/stationery/:id', InventoryController.getStationeryItemById);

// Murti Sets
router.post('/murti-sets', InventoryController.getAllMurtiSetItems);
router.post('/murti-sets/create', upload.single('item_image'), InventoryController.createMurtiSetItem);
router.post('/murti-sets/update', upload.single('item_image'), InventoryController.updateMurtiSetItem);
router.post('/murti-sets/:id', InventoryController.getMurtiSetItemById);

// Truss
router.post('/truss', InventoryController.getAllTrussItems);
router.post('/truss/create', upload.single('item_image'), InventoryController.createTrussItem);
router.post('/truss/update', upload.single('item_image'), InventoryController.updateTrussItem);
router.post('/truss/:id', InventoryController.getTrussItemById);

// Multer error handler for all routes
router.use(handleMulterError);

export default router;
