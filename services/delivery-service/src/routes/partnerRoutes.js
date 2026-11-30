
const express = require('express');
const router = express.Router();

const {
    registerRider,
    getAllDeliveryPartners,
    getDeliveryPartnerById,
    getCurrentDeliveryPartner,
    updateDeliveryPartnerAvailability
} = require('../controllers/partnerController');

router.post('/', registerRider);
router.get('/me', getCurrentDeliveryPartner);
router.patch('/availability', updateDeliveryPartnerAvailability);
router.get('/', getAllDeliveryPartners);
router.get('/:id', getDeliveryPartnerById);

module.exports = router;
