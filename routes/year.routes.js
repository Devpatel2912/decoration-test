import express from 'express';
import * as Year from '../controllers/year.controller.js';
import upload from '../middlewares/upload.js';

const router = express.Router();

// Year entity routes
router.post('/getAll', Year.getYears);
router.post('/getByTemplate', Year.getYearsByTemplate);
router.post('/getById', Year.getYearById);
router.post('/create', Year.createYear);
router.post('/update', Year.updateYear);
router.post('/delete', Year.deleteYear);

// Year document routes (Multi-use feature)
router.post('/documents/getAll', Year.getYearDocuments);
router.post('/documents/upload', upload.single('file'), Year.uploadYearDocument);
router.post('/documents/update', Year.updateYearDocumentDescription);
router.post('/documents/delete', Year.deleteYearDocument);

export default router;
