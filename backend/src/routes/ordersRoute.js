const express = require("express");
const router = express.Router();

let orders = require("../data/orders");


// GET all orders
router.get("/", (req, res) => {
  res.json(orders);
});


// GET single order
router.get("/:id", (req, res) => {
  const order = orders.find(
    (item) => item.id === Number(req.params.id)
  );

  if (!order) {
    return res.status(404).json({
      message: "Order not found",
    });
  }

  res.json(order);
});


// CREATE new order
router.post("/", (req, res) => {
  const newOrder = {
    id: orders.length + 1,
    ...req.body,
    status: "pending",
    createdAt: new Date(),
  };

  orders.push(newOrder);

  res.status(201).json(newOrder);
});


// UPDATE order status
router.patch("/:id/status", (req, res) => {
  const order = orders.find(
    (item) => item.id === Number(req.params.id)
  );

  if (!order) {
    return res.status(404).json({
      message: "Order not found",
    });
  }

  order.status = req.body.status;

  res.json(order);
});


module.exports = router;