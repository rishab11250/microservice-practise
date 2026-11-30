
const express = require('express');
const router = express.Router();

const {
    createDelivery,
    getDeliveryById,
    getAllDeliveries,
    getDeliveryByOrderId,
    assignDeliveryPartner,
    updateDeliveryStatus
} = require('../controllers/deliverController');

router.get('/', getAllDeliveries);
router.get('/order/:orderId', getDeliveryByOrderId);
router.get('/:id', getDeliveryById);
router.post('/', createDelivery);
router.patch('/:id/assign', assignDeliveryPartner);
router.patch('/:id/status', updateDeliveryStatus);

module.exports = router;
