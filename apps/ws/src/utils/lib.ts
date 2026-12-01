import jwt from "jsonwebtoken";
import { redis } from "@quickmath/db";

const jwtSecret = process.env.JWT_SECRET!;

export const generateToken = (payload: any) => {
  return jwt.sign(payload, jwtSecret, { expiresIn: "1h" });
};

export const verifyToken = async (token: string) => {
  const decoded = jwt.verify(token, jwtSecret) as jwt.JwtPayload;
  if (!decoded.jti || (await redis.exists(`jwt:blacklist:${decoded.jti}`))) {
    return null;
  }
  return decoded;
};

export const generateScore = (timeTaken: number) => {
  return Math.floor(1000000 / timeTaken);
};

export const generateJoinCode = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  let code = "";

  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }

  return code;
}