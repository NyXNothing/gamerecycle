import { Router } from "express";
import { authLimiter, forgotPasswordLimiter } from "../Middlewares/rateLimiter.js";
import { authenticate } from "../Middlewares/authenticate.js";
import { validate } from "../Middlewares/validate.js";
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from "../Validators/auth.validator.js";
import { forgotPassword, login, me, register, resetPassword } from "../Controllers/auth.controller.js";

const router = Router();

router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/forgot-password", forgotPasswordLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post("/reset-password", authLimiter, validate(resetPasswordSchema), resetPassword);
router.get("/me", authenticate, me);

export default router;
