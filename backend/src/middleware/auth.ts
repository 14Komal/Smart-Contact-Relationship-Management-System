import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

export interface AuthRequest extends Request { user?: any }

export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const token = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.slice(7)
      : req.cookies?.accessToken;
    if (!token) return res.status(401).json({ success: false, error: { message: "Authentication required" } });
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET || "development-access-secret") as { sub: string };
    const user = await User.findById(payload.sub);
    if (!user || user.accountStatus !== "active") return res.status(401).json({ success: false, error: { message: "Account unavailable" } });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ success: false, error: { message: "Invalid or expired token" } });
  }
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== "admin") return res.status(403).json({ success: false, error: { message: "Administrator access required" } });
  next();
}
