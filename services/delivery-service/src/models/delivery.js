const mongoose = require('mongoose')

const deliverSchema = new mongoose.Schema({
    orderId: {
        type: mongoose.Schema.Types.Number,
        unique: true,
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.Number,
        required: true
    },
    restaurantId: {
        type: mongoose.Schema.Types.String,
        required: true
    },
    deliveryPartnerId: {
        type: mongoose.Schema.Types.ObjectId,
        default: null
    },
    status: {
        type: String,
        enum: ['ASSIGNING', 'ASSIGNED', 'PICKED_UP', 'DELIVERED', 'CANCELLED'],
        default: 'ASSIGNING'
    }
}, {
    timestamps: true
})

const Delivery = mongoose.model('Delivery', deliverSchema)

module.exports = Delivery