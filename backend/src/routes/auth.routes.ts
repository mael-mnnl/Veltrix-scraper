import { Router, Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../prisma/client";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { LoginSchema, RegisterSchema } from "../types/schemas";
import { ApiError } from "../utils/errors";

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

function signToken(userId: string, role: string): string {
  return jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

// POST /api/auth/register
router.post(
  "/register",
  validate(RegisterSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password, displayName, paymentInfo } = req.body;

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) throw ApiError.badRequest("Email already registered");

      const hashed = await bcrypt.hash(password, 12);
      const user = await prisma.user.create({
        data: { email, password: hashed, displayName, paymentInfo, role: "PROMOTER" },
      });

      const token = signToken(user.id, user.role);

      res.status(201).json({
        token,
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          role: user.role,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/auth/login
router.post(
  "/login",
  validate(LoginSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) throw ApiError.unauthorized("Invalid email or password");

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) throw ApiError.unauthorized("Invalid email or password");

      const token = signToken(user.id, user.role);

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          role: user.role,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/auth/me
router.get(
  "/me",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.userId },
        select: {
          id: true,
          email: true,
          displayName: true,
          role: true,
          paymentInfo: true,
          createdAt: true,
        },
      });
      if (!user) throw ApiError.notFound("User not found");
      res.json(user);
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/auth/me
router.patch(
  "/me",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { displayName, paymentInfo } = req.body;
      const user = await prisma.user.update({
        where: { id: req.userId },
        data: {
          ...(displayName && { displayName }),
          ...(paymentInfo !== undefined && { paymentInfo }),
        },
        select: { id: true, email: true, displayName: true, role: true, paymentInfo: true },
      });
      res.json(user);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
