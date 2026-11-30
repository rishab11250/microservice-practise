
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

const {
    registerRider,
    getAllDeliveryPartners,
    getDeliveryPartnerById,
    getCurrentDeliveryPartner,
    updateDeliveryPartnerAvailability
} = require('../controllers/partnerController');

router.post('/', auth, registerRider);
router.get('/me', auth, getCurrentDeliveryPartner);
router.patch('/availability', auth, updateDeliveryPartnerAvailability);
router.get('/', getAllDeliveryPartners);
router.get('/:id', getDeliveryPartnerById);

module.exports = router;
