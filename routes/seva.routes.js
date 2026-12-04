import express from 'express';
import * as SevaController from '../controllers/seva.controller.js';

const router = express.Router();

router.post('/getByEvent', SevaController.getEventSevas);
router.post('/create', SevaController.createSevas);
router.post('/toggle', SevaController.toggleSevaStatus);
router.post('/update', SevaController.updateSeva);
router.post('/delete', SevaController.deleteSeva);
router.post('/deletePerson', SevaController.deletePersonSevas);

export default router;
