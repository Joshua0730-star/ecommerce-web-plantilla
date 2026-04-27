import { jwtVerify, jwtDecode } from "jose";
import { redis } from "@/lib/redis";
import { instrument } from "@/lib/logger";
import { getSecret } from "./auth";

const BLACKLIST_PREFIX = "token:blacklist:";

export async function blacklistToken(token: string): Promise<boolean> {
  const inst = instrument("auth.blacklistToken");
  try {
    const decoded = jwtDecode(token) as { exp?: number };

    if (!decoded?.exp) {
      return inst.success(false);
    }

    const now = Math.floor(Date.now() / 1000);
    const ttl = decoded.exp - now;

    if (ttl <= 0) {
      return inst.success(false);
    }

    const key = `${BLACKLIST_PREFIX}${token.slice(-32)}`;
    await redis.setex(key, ttl, "1");

    return inst.success(true);
  } catch (error) {
    return inst.error(error as Error);
  }
}

export async function isTokenBlacklisted(token: string): Promise<boolean> {
  const inst = instrument("auth.isTokenBlacklisted");
  try {
    const key = `${BLACKLIST_PREFIX}${token.slice(-32)}`;
    const result = await redis.get(key);

    return inst.success(result !== null && result !== "");
  } catch (error) {
    return inst.error(error as Error);
  }
}

export async function verifyAccessToken(token: string) {
  const inst = instrument("auth.verifyAccessToken");

  try {
    if (await isTokenBlacklisted(token)) {
      throw new Error("Token has been revoked");
    }

    const secret = getSecret("ACCESS_TOKEN_SECRET");
    const { payload } = await jwtVerify(token, secret);

    return inst.success(payload);
  } catch (error) {
    return inst.error(error as Error);
  }
}

export async function logout(accessToken: string, refreshToken: string) {
  const inst = instrument("auth.logout");

  try {
    await Promise.allSettled([
      blacklistToken(accessToken),
    ]);

    await redis.del(`refresh:${refreshToken}`);

    return inst.success({ message: "Logged out successfully" });
  } catch (error) {
    return inst.error(error as Error);
  }
}

export async function blacklistAllUserTokens(userId: string) {
  const inst = instrument("auth.blacklistAllUserTokens", { userId });
  try {
    await redis.set(`user:blacklist:${userId}`, "1", { ex: 86400 * 7 });

    return inst.success(true);
  } catch (error) {
    return inst.error(error as Error);
  }
}

export async function isUserBlacklisted(userId: string): Promise<boolean> {
  const result = await redis.get(`user:blacklist:${userId}`);
  return result !== null && result !== "";
}