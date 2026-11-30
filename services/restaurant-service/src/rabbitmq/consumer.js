const {
  getChannel,
  QUEUE
} = require("./connection");

const Order = require("../models/Order");


const startConsumer =
  () => {

    const channel =
      getChannel();

    if (!channel) {
      throw new Error(
        "RabbitMQ channel is not ready"
      );
    }


    channel.consume(
      QUEUE,

      async (message) => {

        if (!message) {
          return;
        }


        try {

          const event =
            JSON.parse(
              message.content.toString()
            );


          console.log(
            "\n========== RabbitMQ Event =========="
          );

          console.log(
            "Event:",
            event.type
          );

          console.log(
            "Order ID:",
            event.orderId
          );

          console.log(
            "Restaurant ID:",
            event.restaurantId
          );

          console.log(
            "====================================\n"
          );


          if (
            event.type ===
            "order.created"
          ) {

            if (
              event.orderId == null ||
              event.userId == null ||
              !event.restaurantId
            ) {
              throw new Error(
                "Invalid order.created event"
              );
            }


            const order =
              await Order.findOneAndUpdate(
                {
                  orderId:
                    Number(event.orderId)
                },
                {
                  $setOnInsert: {
                    orderId:
                      Number(
                        event.orderId
                      ),

                    userId:
                      Number(
                        event.userId
                      ),

                    restaurantId:
                      String(
                        event.restaurantId
                      ),

                    items:
                      event.items || [],

                    totalAmount:
                      Number(
                        event.totalAmount ||
                        0
                      ),

                    deliveryAddress:
                      String(
                        event.deliveryAddress ||
                        ""
                      )
                  }
                },
                {
                  new: true,
                  upsert: true,
                  setDefaultsOnInsert:
                    true
                }
              );


            console.log(
              "Restaurant order saved/found:",
              order._id
            );

          } else if (
            event.type ===
            "order.cancelled"
          ) {

            if (
              event.orderId == null
            ) {
              throw new Error(
                "Invalid order.cancelled event"
              );
            }


            const order =
              await Order.findOneAndUpdate(
                {
                  orderId:
                    Number(event.orderId)
                },
                {
                  $set: {
                    status:
                      "CANCELLED"
                  }
                },
                {
                  new: true
                }
              );


            console.log(
              order
                ? "Restaurant order cancelled:"
                : "Cancel event for unknown order:",
              event.orderId
            );

          }


          channel.ack(
            message
          );

        } catch (error) {

          console.error(
            "Event processing failed:",
            error.message
          );

          channel.nack(
            message,
            false,
            false
          );
        }
      }
    );


    console.log(
      "Restaurant Service listening for order events"
    );
  };


module.exports =
  startConsumer;
