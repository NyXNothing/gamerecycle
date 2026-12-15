import { Router } from "express";
import { authLimiter, forgotPasswordLimiter } from "../Middlewares/rateLimiter.js";
import { authenticate } from "../Middlewares/authenticate.js";
import { validate } from "../Middlewares/validate.js";
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema, verifyEmailSchema } from "../Validators/auth.validator.js";
import {
  checkVerificationStatus,
  forgotPassword,
  login,
  me,
  register,
  resendVerification,
  resetPassword,
  verifyEmail,
} from "../Controllers/auth.controller.js";

const router = Router();

router.post("/register", authLimiter, validate(registerSchema), register);
router.get("/check-verification", checkVerificationStatus);
router.post("/resend-verification", forgotPasswordLimiter, resendVerification);
router.post("/verify-email", authLimiter, validate(verifyEmailSchema), verifyEmail);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/forgot-password", forgotPasswordLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post("/reset-password", authLimiter, validate(resetPasswordSchema), resetPassword);
router.get("/me", authenticate, me);

export default router;
