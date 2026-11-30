const amqp = require('amqplib');

let connection;
let channel;

const EXCHANGE = 'order_events_exchange';
const QUEUE = 'delivery_order_events';

const connectRabbitMQ = async ()=>{
    try{
        connection = await amqp.connect(process.env.RABBITMQ_URL);
        channel = await connection.createChannel();
        await channel.assertExchange(EXCHANGE, 'fanout', {durable: true});
        await channel.assertQueue(QUEUE, {durable: true});
        await channel.bindQueue(QUEUE, EXCHANGE, '');
        console.log('Delivery Service connected to RabbitMQ')
    }catch(error){
        console.error('RabbitMQ connection failed:',error.message);
        throw error
    }
}

const getChannel = ()=>channel;

module.exports = {connectRabbitMQ,getChannel,QUEUE};