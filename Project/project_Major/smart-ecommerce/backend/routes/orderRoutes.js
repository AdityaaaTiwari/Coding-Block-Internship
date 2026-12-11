import { Router } from "express";
import authenticate, { allowRoles } from "../middleware/authMiddleware.js";
import { createOrder, getOrderById, getOrders, quoteOrder, updateOrderItem } from "../controllers/orderController.js";

const router = Router();
router.use(authenticate);
router.get("/", getOrders);
router.get("/:id", getOrderById);
router.post("/quote", quoteOrder);
router.post("/", createOrder);
router.patch("/:id/items/:itemId", allowRoles("seller", "admin"), updateOrderItem);
export default router;
