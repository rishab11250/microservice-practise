const {
    getChannel,
    EXCHANGE
} = require('./connection');

const publishOrderEvent = (event) => {
    const channel = getChannel();

    if (!channel) {
        throw new Error('RabbitMQ channel is not ready');
    }

    channel.publish(
        EXCHANGE,
        '',
        Buffer.from(JSON.stringify(event)),
        {
            persistent: true,
            contentType: 'application/json'
        }
    );

    console.log('RabbitMQ event published:', event.type);
};

module.exports = publishOrderEvent;