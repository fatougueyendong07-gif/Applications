import type { Express, Request, Response } from "express";
import bcrypt from "bcryptjs";
import * as db from "../db";
import { sdk } from "./sdk";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./cookies";
import { ONE_YEAR_MS } from "@shared/const";

export function registerLocalAuth(app: Express) {
  console.log("[LocalAuth] Registering /api/auth/local-login route");
  app.post("/api/auth/local-login", async (req: Request, res: Response) => {
    console.log("[LocalAuth] ========== LOGIN REQUEST RECEIVED ==========");
    console.log("[LocalAuth] Received login request");
    console.log("[LocalAuth] Request body:", { identifier: req.body?.identifier, hasPassword: !!req.body?.password });
    try {
      // accept either email or username (identifier)
      const { identifier, password } = req.body ?? {};
      console.log("[LocalAuth] Login attempt for identifier:", identifier);
      
      if (!identifier || !password) {
        console.log("[LocalAuth] Missing identifier or password");
        return res.status(400).json({ error: "identifier and password required" });
      }

      // Try email first, then name
      let user = await db.getUserByEmail(identifier);
      console.log("[LocalAuth] getUserByEmail result:", user ? { id: user.id, email: user.email } : "not found");
      
      if (!user) {
        user = await db.getUserByName(identifier as string);
        console.log("[LocalAuth] getUserByName result:", user ? { id: user.id, name: user.name } : "not found");
      }
      
      console.log("[LocalAuth] Final user:", user ? { 
        id: user.id, 
        email: user.email, 
        name: user.name,
        role: user.role,
        hasPasswordHash: !!user.password_hash,
        passwordHashLength: user.password_hash ? (user.password_hash as string).length : 0
      } : "not found");
      
      if (!user || !user.password_hash) {
        console.log("[LocalAuth] User not found or no password_hash");
        return res.status(401).json({ error: "invalid credentials" });
      }

      console.log("[LocalAuth] Comparing password...");
      const ok = await bcrypt.compare(password, user.password_hash as string);
      console.log("[LocalAuth] Password comparison result:", ok);
      if (!ok) {
        console.log("[LocalAuth] Password mismatch");
        return res.status(401).json({ error: "invalid credentials" });
      }

      console.log("[LocalAuth] Creating session token for user:", user.openId);
      // Ensure name is not empty - use email or openId as fallback
      const userName = user.name || user.email || user.openId || "User";
      const token = await sdk.createSessionToken(user.openId, { name: userName });
      console.log("[LocalAuth] Session token created with name:", userName);
      
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      // Redirect based on user role
      let redirectPath = "/user-dashboard";
      if (user.role === "dsi" || user.role === "admin") {
        redirectPath = "/dsi-dashboard";
      } else if (user.role === "technician") {
        redirectPath = "/technician-tasks";
      }

      console.log("[LocalAuth] Login successful, redirecting to:", redirectPath);
      return res.json({ ok: true, redirect: redirectPath });
    } catch (err) {
      console.error("[LocalAuth] login failed", err);
      return res.status(500).json({ error: "internal error" });
    }
  });
}
