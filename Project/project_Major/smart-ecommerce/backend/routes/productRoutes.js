import { Router } from "express";
import { addProduct, deleteProduct, getProductById, getProducts, managedProducts, updateProduct } from "../controllers/productController.js";
import authenticate, { allowRoles } from "../middleware/authMiddleware.js";

const router = Router();
const manage = [authenticate, allowRoles("seller", "admin")];
router.get("/", getProducts);
router.get("/manage", manage, managedProducts);
router.get("/:id", getProductById);
router.post("/", manage, addProduct);
router.put("/:id", manage, updateProduct);
router.delete("/:id", manage, deleteProduct);
export default router;
