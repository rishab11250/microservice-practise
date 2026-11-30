const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: Number,
      required: true,
      unique: true
    },
    userId: {
      type: Number,
      required: true
    },
    restaurantId: {
      type: String,
      required: true
    },
    items: {
      type: Array,
      default: []
    },
    totalAmount: {
      type: Number,
      default: 0
    },
    deliveryAddress: {
      type: String,
      default: ""
    },
    status: {
      type: String,
      enum: ["PLACED", "CANCELLED"],
      default: "PLACED"
    }
  },
  {
    timestamps: true
  }
);

const Order = mongoose.model("Order", orderSchema);

module.exports = Order;
