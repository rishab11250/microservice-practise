const {
    pool
} = require("../config/db");

const publishOrderEvent =
    require("../rabbitmq/publisher");

const restaurantServiceUrl =
    (process.env.RESTAURANT_SERVICE_URL || "http://localhost:5002")
        .replace(/\/+$/, "");

const pricingError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const calculateOrderPricing = (items, foods) => {
    const foodsById = new Map(
        foods.map((food) => [String(food._id), food])
    );
    let totalCents = 0;

    const pricedItems = items.map((item) => {
        if (
            !item ||
            typeof item.foodId !== "string" ||
            !item.foodId.trim() ||
            !Number.isSafeInteger(item.quantity) ||
            item.quantity <= 0
        ) {
            throw pricingError(
                "Each item must include a foodId and a positive integer quantity",
                400
            );
        }

        const food = foodsById.get(item.foodId);
        if (!food) {
            throw pricingError(
                "One or more items are unavailable at this restaurant",
                400
            );
        }

        const priceCents = Math.round(Number(food.price) * 100);
        const itemTotalCents = priceCents * item.quantity;
        if (
            !Number.isSafeInteger(priceCents) ||
            priceCents < 0 ||
            !Number.isSafeInteger(itemTotalCents) ||
            !Number.isSafeInteger(totalCents + itemTotalCents)
        ) {
            throw pricingError("Restaurant menu contains an invalid item price", 502);
        }

        totalCents += itemTotalCents;
        return {
            foodId: String(food._id),
            name: food.name,
            price: priceCents / 100,
            quantity: item.quantity
        };
    });

    return {
        items: pricedItems,
        totalAmount: totalCents / 100
    };
};

const getStoredOrderTotal = (items) => {
    if (!Array.isArray(items)) {
        return null;
    }

    let totalCents = 0;
    for (const item of items) {
        if (!item || typeof item !== "object") {
            return null;
        }

        const priceCents = Math.round(Number(item.price) * 100);
        const itemTotalCents = priceCents * item.quantity;
        if (
            !Number.isSafeInteger(priceCents) ||
            priceCents < 0 ||
            !Number.isSafeInteger(item.quantity) ||
            item.quantity <= 0 ||
            !Number.isSafeInteger(itemTotalCents) ||
            !Number.isSafeInteger(totalCents + itemTotalCents)
        ) {
            return null;
        }

        totalCents += itemTotalCents;
    }

    return totalCents / 100;
};

// CREATE ORDER
const createOrder = async (
    req,
    res
) => {
    try {
        const {
            restaurantId,
            items,
            deliveryAddress
        } = req.body;

        if (
            !restaurantId ||
            !items ||
            !Array.isArray(items) ||
            items.length === 0 ||
            !deliveryAddress
        ) {
            return res.status(400).json({
                message:
                    "restaurantId, items and deliveryAddress are required"
            });
        }

        let menuResponse;
        try {
            menuResponse = await fetch(
                `${restaurantServiceUrl}/api/restaurants/${encodeURIComponent(restaurantId)}/foods`
            );
        } catch (error) {
            console.error("Restaurant service request failed:", error.message);
            return res.status(503).json({
                message: "Restaurant service unavailable"
            });
        }

        if (!menuResponse.ok) {
            if (menuResponse.status === 400) {
                return res.status(400).json({
                    message: "Invalid restaurant ID"
                });
            }

            console.error(
                "Restaurant service returned an error:",
                menuResponse.status
            );
            return res.status(502).json({
                message: "Failed to retrieve restaurant menu"
            });
        }

        let menu;
        try {
            menu = await menuResponse.json();
        } catch (error) {
            console.error("Restaurant service returned invalid JSON:", error.message);
            return res.status(502).json({
                message: "Failed to retrieve restaurant menu"
            });
        }

        if (!Array.isArray(menu.foods)) {
            console.error("Restaurant service response did not contain a food list");
            return res.status(502).json({
                message: "Failed to retrieve restaurant menu"
            });
        }

        let pricedOrder;
        try {
            pricedOrder = calculateOrderPricing(items, menu.foods);
        } catch (error) {
            if (error.statusCode) {
                return res.status(error.statusCode).json({
                    message: error.message
                });
            }
            throw error;
        }

        const result =
            await pool.query(
                `
        INSERT INTO orders
        (
          user_id,
          restaurant_id,
          items,
          delivery_address
        )

        VALUES
        ($1, $2, $3, $4)

        RETURNING *
        `,
                [
                    req.user.id,
                    restaurantId,
                    JSON.stringify(pricedOrder.items),
                    deliveryAddress
                ]
            );

        const order = {
            ...result.rows[0],
            total_amount: pricedOrder.totalAmount
        };

        publishOrderEvent({
            type: "order.created",

            orderId:
                order.id,

            userId:
                order.user_id,

            restaurantId:
                order.restaurant_id,

            items:
                order.items,

            totalAmount:
                order.total_amount,

            deliveryAddress:
                order.delivery_address
        });

        res.status(201).json({
            message:
                "Order created successfully",

            order
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Server error"
        });
    }
};


// GET MY ORDERS
const getOrders = async (
    req,
    res
) => {
    try {
        const result =
            await pool.query(
                `
        SELECT
          id,
          restaurant_id,
          items,
          delivery_address,
          status,
          created_at

        FROM orders

        WHERE user_id = $1

        ORDER BY
          created_at DESC
        `,
                [req.user.id]
            );

        res.json({
            orders:
                result.rows.map((order) => ({
                    ...order,
                    total_amount: getStoredOrderTotal(order.items)
                }))
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Server error"
        });
    }
};


// GET ONE ORDER
const getOrderById =
    async (
        req,
        res
    ) => {
        try {
            const result =
                await pool.query(
                    `
          SELECT
            id,
            restaurant_id,
            items,
            delivery_address,
            status,
            created_at

          FROM orders

          WHERE
            id = $1
            AND user_id = $2
          `,
                    [
                        req.params.id,
                        req.user.id
                    ]
                );

            if (
                result.rows.length === 0
            ) {
                return res.status(404).json({
                    message:
                        "Order not found"
                });
            }

            res.json({
                order: {
                    ...result.rows[0],
                    total_amount: getStoredOrderTotal(result.rows[0].items)
                }
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message: "Server error"
            });
        }
    };


// CANCEL ORDER
const cancelOrder =
    async (
        req,
        res
    ) => {
        try {
            const existing =
                await pool.query(
                    `
          SELECT *
          FROM orders

          WHERE
            id = $1
            AND user_id = $2
          `,
                    [
                        req.params.id,
                        req.user.id
                    ]
                );

            if (
                existing.rows.length === 0
            ) {
                return res.status(404).json({
                    message:
                        "Order not found"
                });
            }

            const order =
                existing.rows[0];

            if (
                order.status !==
                "PLACED"
            ) {
                return res.status(400).json({
                    message:
                        "Only PLACED orders can be cancelled"
                });
            }

            const result =
                await pool.query(
                    `
          UPDATE orders

          SET status =
            'CANCELLED'

          WHERE
            id = $1
            AND user_id = $2

          RETURNING *
          `,
                    [
                        req.params.id,
                        req.user.id
                    ]
                );

            const updatedOrder =
                result.rows[0];

            publishOrderEvent({
                type:
                    "order.cancelled",

                orderId:
                    updatedOrder.id,

                userId:
                    updatedOrder.user_id,

                restaurantId:
                    updatedOrder.restaurant_id
            });

            res.json({
                message:
                    "Order cancelled",

                order:
                    updatedOrder
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message: "Server error"
            });
        }
    };

module.exports = {
    createOrder,
    getOrders,
    getOrderById,
    cancelOrder
};