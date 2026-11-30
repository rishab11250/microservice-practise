const mongoose = require('mongoose');
const Delivery = require('../models/delivery');
const Partner = require('../models/deliveryPartner.js');

// POST /api/deliveries

const createDelivery = async (req, res) => {
    try {
        const { orderId, userId, restaurantId } = req.body;
        if (!orderId || !userId || !restaurantId) {
            return res.status(400).json({ message: 'orderId, userId, and restaurantId are required' });
        }
        const delivery = await Delivery.create({ orderId, userId, restaurantId });
        res.status(201).json({ message: 'Delivery created', delivery });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
}

// GET /api/deliveries/:id

const getDeliveryById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'Invalid delivery ID' });
        }
        const delivery = await Delivery.findById(id);
        if (!delivery) {
            return res.status(404).json({ message: 'Delivery not found' });
        }
        res.status(200).json({ delivery });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
}

// GET /api/deliveries

const getAllDeliveries = async (req, res) => {
    try {
        const deliveries = await Delivery.find();
        res.status(200).json({ deliveries });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
}

// GET /api/deliveries/order/:orderId

const getDeliveryByOrderId = async (req, res) => {
    try {
        const { orderId } = req.params;
        const delivery = await Delivery.findOne({ orderId });
        if (!delivery) {
            return res.status(404).json({ message: 'Delivery not found' });
        }
        res.status(200).json({ delivery });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
}

// PATCH /api/deliveries/:id/assign

const assignDeliveryPartner = async (req, res) => {
    try {
        const { id } = req.params;
        const { partnerId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'Invalid delivery ID' });
        }

        if (!partnerId) {
            return res.status(400).json({
                message: 'partnerId is required'
            });
        }

        if (!mongoose.Types.ObjectId.isValid(partnerId)) {
            return res.status(400).json({
                message: 'Invalid partner ID'
            });
        }

        // Find delivery
        const delivery = await Delivery.findById(id);

        if (!delivery) {
            return res.status(404).json({
                message: 'Delivery not found'
            });
        }

        if (delivery.status !== 'ASSIGNING') {
            return res.status(400).json({
                message: 'Delivery cannot be assigned'
            });
        }

        // Find and reserve available partner atomically
        const partner = await Partner.findOneAndUpdate(
            {
                _id: partnerId,
                isAvailable: true
            },
            {
                isAvailable: false,
                currentDeliveryId: delivery._id
            },
            {
                new: true
            }
        );
        if (!partner) {
            return res.status(409).json({
                message: 'Partner not found or unavailable'
            });
        }
        // Assign partner to delivery
        delivery.deliveryPartnerId = partner._id;
        delivery.status = 'ASSIGNED';
        await delivery.save();
        res.status(200).json({
            message: 'Delivery partner assigned successfully',
            delivery
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

// PATCH /api/deliveries/:id/status

const updateDeliveryStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'Invalid delivery ID' });
        }
        if (!status) {
            return res.status(400).json({
                message: 'Status is required'
            });
        }
        const allowedStatuses = [
            'PICKED_UP',
            'DELIVERED',
            'CANCELLED'
        ];
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: 'Invalid delivery status'
            });
        }
        // Find delivery
        const delivery = await Delivery.findById(id);
        if (!delivery) {
            return res.status(404).json({
                message: 'Delivery not found'
            });
        }
        // Check valid status transition
        const allowedTransitions = {
            ASSIGNING: ['CANCELLED'],
            ASSIGNED: ['PICKED_UP', 'CANCELLED'],
            PICKED_UP: ['DELIVERED'],
            DELIVERED: [],
            CANCELLED: []
        };
        if (!allowedTransitions[delivery.status]?.includes(status)) {
            return res.status(400).json({
                message: 'Invalid status transition'
            });
        }
        // Update delivery status
        delivery.status = status;
        await delivery.save();
        // Release the rider once the delivery is finished
        if (
            (status === 'DELIVERED' || status === 'CANCELLED') &&
            delivery.deliveryPartnerId
        ) {
            await Partner.findByIdAndUpdate(
                delivery.deliveryPartnerId,
                {
                    isAvailable: true,
                    currentDeliveryId: null
                }
            );
        }
        res.status(200).json({
            message: 'Delivery status updated successfully',
            delivery
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: 'Internal server error'
        });
    }
};

module.exports = {
    createDelivery,
    getDeliveryById,
    getAllDeliveries,
    getDeliveryByOrderId,
    assignDeliveryPartner,
    updateDeliveryStatus
};