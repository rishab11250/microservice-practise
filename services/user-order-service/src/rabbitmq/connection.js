const amqp = require('amqplib');

let channel;

const EXCHANGE = 'order_events_exchange';

const connectRabbitMQ = async () => {
    try {
        const connection = await amqp.connect(
            process.env.RABBITMQ_URL
        );

        channel = await connection.createChannel();

        await channel.assertExchange(
            EXCHANGE,
            'fanout',
            { durable: true }
        );

        console.log('User Order Service connected to RabbitMQ');

    } catch (error) {
        console.error('RabbitMQ connection failed:', error.message);
        process.exit(1);
    }
};

const getChannel = () => channel;

module.exports = {
    connectRabbitMQ,
    getChannel,
    EXCHANGE
};