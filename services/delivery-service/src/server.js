require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { connectRabbitMQ, setReconnectHook } = require('./rabbitmq/connection');
const startConsumer = require('./rabbitmq/consumer');

const connectDB = require('./config/db');

const deliveryRoutes = require('./routes/deliveryRoutes');
const partnerRoutes = require('./routes/partnerRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
    res.json({
        service: 'delivery-service',
        status: 'OK'
    });
});

app.use('/api/deliveries/partners', partnerRoutes);
app.use('/api/deliveries', deliveryRoutes);

const PORT = process.env.PORT || 5003;

const startServer = async () => {
    try {
        await connectDB();
        await connectRabbitMQ();
        startConsumer();
        setReconnectHook(startConsumer);
        app.listen(PORT, () => {
            console.log(`Delivery Service running on port ${PORT}`);
        });
    } catch (err) {
        console.error('Failed to connect to the database', err);
        process.exit(1);
    }
}

startServer();