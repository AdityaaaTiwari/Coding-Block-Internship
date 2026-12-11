import { Router } from "express";
import { login, logout, profile, register, updateProfile } from "../controllers/authController.js";
import authenticate, { readSession } from "../middleware/authMiddleware.js";

const router = Router();
router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
router.post("/register", register);
router.post("/login", login);
router.get("/session", async (req, res) => {
  const session = await readSession(req);
  res.json({ user: session?.user ?? null });
});
router.get("/me", authenticate, profile);
router.patch("/me", authenticate, updateProfile);
router.post("/logout", authenticate, logout);
export default router;
