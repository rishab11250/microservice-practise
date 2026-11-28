const DeliveryPartner = require('../models/deliveryPartner');
const mongoose = require('mongoose');

// POST /api/deliveries/partners

const registerRider = async (req, res) => {
    try {
        // Get rider ID from JWT
        const userId = req.user.id;
        // Check if user is already registered
        const existingPartner = await DeliveryPartner.findOne({ userId });
        if (existingPartner) {
            return res.status(409).json({
                message: 'Rider already registered'
            });
        }
        // Create delivery partner
        const partner = await DeliveryPartner.create({
            userId
        });
        res.status(201).json({
            message: 'Rider registered successfully',
            partner
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// GET /api/deliveries/partners

const getAllDeliveryPartners = async (req, res) => {
    try {
        const partners = await DeliveryPartner.find()
            .sort({ createdAt: -1 });
        res.status(200).json({
            count: partners.length,
            partners
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

const getDeliveryPartnerById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid delivery partner ID'
            });
        }
        const partner = await DeliveryPartner.findById(id);
        if (!partner) {
            return res.status(404).json({
                message: 'Delivery partner not found'
            });
        }
        res.status(200).json({
            partner
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// GET /api/deliveries/partners/me

const getCurrentDeliveryPartner = async (req, res) => {
    try {
        const userId = req.user.id;
        const partner = await DeliveryPartner.findOne({ userId });
        if (!partner) {
            return res.status(404).json({
                message: 'Delivery partner not found'
            });
        }
        res.status(200).json({
            partner
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({
            message: 'Internal server error'
        });
    }
}

// PATCH /api/deliveries/partners/availability

const updateDeliveryPartnerAvailability = async (req, res) => {
    try {
        const userId = req.user.id;
        const { isAvailable } = req.body;
        if (typeof isAvailable !== 'boolean') {
            return res.status(400).json({
                message: 'isAvailable must be a boolean'
            });
        }
        const partner = await DeliveryPartner.findOne({ userId });
        if (!partner) {
            return res.status(404).json({
                message: 'Delivery partner not found'
            });
        }
        if (isAvailable && partner.currentDeliveryId) {
            return res.status(400).json({
                message: 'Cannot become available while a delivery is active'
            });
        }
        partner.isAvailable = isAvailable;
        await partner.save();
        res.status(200).json({
            message: isAvailable
                ? 'Delivery partner is now available'
                : 'Delivery partner is now unavailable',
            partner
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

module.exports = {
    registerRider,
    getAllDeliveryPartners,
    getDeliveryPartnerById,
    getCurrentDeliveryPartner,
    updateDeliveryPartnerAvailability
};
