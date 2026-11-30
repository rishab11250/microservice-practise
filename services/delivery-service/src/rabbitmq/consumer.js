const { getChannel, QUEUE } = require('./connection')

const Delivery = require('../models/delivery')
const Partner = require('../models/deliveryPartner')

const startConsumer = () => {
    const channel = getChannel();
    if (!channel) {
        throw new Error('RabbitMQ channel is not ready');
    }
    channel.prefetch(1);
    channel.consume(QUEUE, async (message) => {
        if (!message) return;
        try {
            const event = JSON.parse(
                message.content.toString()
            )
            console.log('RabbitMQ Event: ', event.type)
            if (event.type === 'order.created') {
                const { orderId, userId, restaurantId } = event;
                if (orderId == null || userId == null || !restaurantId) {
                    throw new Error('Invalid order.created event');
                }
                const delivery = await Delivery.findOneAndUpdate(
                    { orderId: Number(orderId) },
                    {
                        $setOnInsert: {
                            orderId: Number(orderId),
                            userId: Number(userId),
                            restaurantId: String(restaurantId)
                        }
                    },
                    {
                        new: true,
                        upsert: true,
                        setDefaultsOnInsert: true
                    }
                )
                console.log('Delivery created/found:', delivery._id);
            }
            else if (event.type === 'order.cancelled') {
                const delivery = await Delivery.findOne({
                    orderId: Number(event.orderId)
                });
                if (delivery) {
                    if (delivery.status === 'ASSIGNING' || delivery.status === 'ASSIGNED') {
                        const partnerId = delivery.deliveryPartnerId;
                        delivery.status = 'CANCELLED';
                        await delivery.save();
                        if (partnerId) {
                            await Partner.findOneAndUpdate(
                                {
                                    _id: partnerId,
                                    currentDeliveryId: delivery._id
                                },
                                {
                                    isAvailable: true,
                                    currentDeliveryId: null
                                }
                            );
                        }
                        console.log('Delivery cancelled:', delivery._id);
                    }
                    else {
                        console.log(
                            'Cancellation ignored: delivery already picked up or completed'
                        );
                    }
                }
            }
            channel.ack(message);
        } catch (error) {
            console.error('Event processing failed:', error.message);
            channel.nack(message, false, true);
        }
    })
    console.log('Delivery Service listening for order events');
}

module.exports = startConsumer;