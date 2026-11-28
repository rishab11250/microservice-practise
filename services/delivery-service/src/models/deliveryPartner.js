const mongoose = require('mongoose')

const deliveryPartnerSchema = new mongoose.Schema({
    userId:{
        type: mongoose.Schema.Types.Number,
        required: true,
        unique: true
    },
    isAvailable:{
        type: mongoose.Schema.Types.Boolean,
        default: true
    },
    currentDeliveryId:{
        type: mongoose.Schema.Types.ObjectId,
        default: null
    }
},{
    timestamps: true
})

const DeliveryPartner = mongoose.model('DeliveryPartner', deliveryPartnerSchema)

module.exports = DeliveryPartner