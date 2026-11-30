const {
    getChannel,
    EXCHANGE
} = require('./connection');

const publishOrderEvent = (event) => {
    const channel = getChannel();

    if (!channel) {
        throw new Error('RabbitMQ channel is not ready');
    }

    const message = Buffer.from(JSON.stringify({
        ...event,
        timestamp: new Date().toISOString()
    }));

    const published = channel.publish(
        EXCHANGE,
        '',
        message,
        {
            persistent: true,
            contentType: 'application/json'
        }
    );

    if (!published) {
        console.warn('RabbitMQ write buffer is full');
    }

    console.log(`RabbitMQ event published: ${event.type}`);
};

module.exports = publishOrderEvent;