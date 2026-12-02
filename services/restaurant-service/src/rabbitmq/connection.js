const amqp = require("amqplib");

let connection;
let channel;
let reconnectTimer = null;
let reconnectDelay = 1000;
let reconnectHook = null;

const EXCHANGE = "order_events_exchange";
const QUEUE = "restaurant_order_events";

const setup = async () => {
  connection = await amqp.connect(
    process.env.RABBITMQ_URL
  );

  connection.on(
    "error",
    handleConnectionError
  );

  channel =
    await connection.createChannel();

  channel.on(
    "error",
    handleConnectionError
  );

  await channel.assertExchange(
    EXCHANGE,
    "fanout",
    { durable: true }
  );

  await channel.assertQueue(
    QUEUE,
    { durable: true }
  );

  await channel.bindQueue(
    QUEUE,
    EXCHANGE,
    ""
  );

  reconnectDelay = 1000;
};

const scheduleReconnect =
  () => {

    if (reconnectTimer) {
      return;
    }


    reconnectTimer =
      setTimeout(
        async () => {

          reconnectTimer = null;

          try {
            await setup();

            console.log(
              "Restaurant Service reconnected to RabbitMQ"
            );

            if (reconnectHook) {
              reconnectHook();
            }
          } catch (error) {
            console.error(
              "RabbitMQ reconnect failed:",
              error.message
            );

            scheduleReconnect();
          }
        },
        reconnectDelay
      );


    reconnectDelay =
      Math.min(
        reconnectDelay * 2,
        30000
      );
  };


const handleConnectionError =
  (error) => {

    console.error(
      "RabbitMQ connection error:",
      error.message
    );

    scheduleReconnect();
  };


const connectRabbitMQ =
  async () => {

    try {
      await setup();

      console.log(
        "Restaurant Service connected to RabbitMQ"
      );
    } catch (error) {
      console.error(
        "RabbitMQ connection failed:",
        error.message
      );

      throw error;
    }
  };


const setReconnectHook =
  (hook) => {

    reconnectHook = hook;
  };


const getChannel = () => channel;


module.exports = {
  connectRabbitMQ,
  getChannel,
  setReconnectHook,
  QUEUE
};
