import { describe, it, expect, beforeAll, afterAll } from "vitest"
import { jwtVerify, SignJWT } from "jose"

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || "test-secret-key-for-testing-only-must-be-32-chars!"

function getSecret() {
  return new TextEncoder().encode(ACCESS_TOKEN_SECRET)
}

async function createTestToken(payload: { sub: string; email: string; name: string }) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(getSecret())
}

describe("Auth Token Flow", () => {
  describe("Token Creation and Verification", () => {
    it("should create and verify a token with the same secret", async () => {
      const payload = { sub: "test-user-123", email: "test@example.com", name: "Test User" }
      const token = await createTestToken(payload)
      
      expect(token).toBeDefined()
      expect(typeof token).toBe("string")
      expect(token.split(".")).toHaveLength(3)
      
      const { payload: verified } = await jwtVerify(token, getSecret())
      expect(verified.sub).toBe(payload.sub)
      expect(verified.email).toBe(payload.email)
      expect(verified.name).toBe(payload.name)
    })

    it("should fail verification with wrong secret", async () => {
      const payload = { sub: "test-user-123", email: "test@example.com", name: "Test User" }
      const token = await createTestToken(payload)
      
      const wrongSecret = new TextEncoder().encode("wrong-secret-key-that-is-different!")
      await expect(jwtVerify(token, wrongSecret)).rejects.toThrow()
    })

    it("should fail verification with expired token", async () => {
      const payload = { sub: "test-user-123", email: "test@example.com", name: "Test User" }
      const token = await new SignJWT(payload)
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(payload.sub)
        .setIssuedAt()
        .setExpirationTime("0s")
        .sign(getSecret())
      
      await expect(jwtVerify(token, getSecret())).rejects.toThrow()
    })
  })

  describe("Cookie Parsing", () => {
    it("should parse cookies from header string", () => {
      function parseCookies(cookieHeader: string): Record<string, string> {
        const cookies: Record<string, string> = {}
        for (const pair of cookieHeader.split(";")) {
          const [key, ...rest] = pair.split("=")
          if (key && rest.length > 0) {
            cookies[key.trim()] = rest.join("=").trim()
          }
        }
        return cookies
      }

      const header = "access_token=abc123; refresh_token=def456; other=value"
      const cookies = parseCookies(header)
      
      expect(cookies["access_token"]).toBe("abc123")
      expect(cookies["refresh_token"]).toBe("def456")
      expect(cookies["other"]).toBe("value")
    })

    it("should handle empty cookie header", () => {
      function parseCookies(cookieHeader: string): Record<string, string> {
        const cookies: Record<string, string> = {}
        for (const pair of cookieHeader.split(";")) {
          const [key, ...rest] = pair.split("=")
          if (key && rest.length > 0) {
            cookies[key.trim()] = rest.join("=").trim()
          }
        }
        return cookies
      }

      const cookies = parseCookies("")
      expect(Object.keys(cookies)).toHaveLength(0)
    })

    it("should handle cookies with special characters", () => {
      function parseCookies(cookieHeader: string): Record<string, string> {
        const cookies: Record<string, string> = {}
        for (const pair of cookieHeader.split(";")) {
          const [key, ...rest] = pair.split("=")
          if (key && rest.length > 0) {
            cookies[key.trim()] = rest.join("=").trim()
          }
        }
        return cookies
      }

      const header = "access_token=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abc123"
      const cookies = parseCookies(header)
      
      expect(cookies["access_token"]).toBeDefined()
      expect(cookies["access_token"].startsWith("eyJhbGciOiJIUzI1NiJ9")).toBe(true)
    })
  })

  describe("Full Auth Flow Simulation", () => {
    it("should simulate login -> get user flow", async () => {
      const userId = "user-uuid-123"
      const email = "user@example.com"
      const name = "Test User"
      
      const token = await createTestToken({ sub: userId, email, name })
      
      const cookieHeader = `access_token=${token}; cart_session=abc123`
      
      function parseCookies(cookieHeader: string): Record<string, string> {
        const cookies: Record<string, string> = {}
        for (const pair of cookieHeader.split(";")) {
          const [key, ...rest] = pair.split("=")
          if (key && rest.length > 0) {
            cookies[key.trim()] = rest.join("=").trim()
          }
        }
        return cookies
      }

      const cookies = parseCookies(cookieHeader)
      const accessToken = cookies["access_token"]
      
      expect(accessToken).toBeDefined()
      expect(accessToken).toBe(token)
      
      const { payload } = await jwtVerify(accessToken, getSecret())
      expect(payload.sub).toBe(userId)
      expect(payload.email).toBe(email)
      expect(payload.name).toBe(name)
    })

    it("should handle missing access_token cookie", () => {
      function parseCookies(cookieHeader: string): Record<string, string> {
        const cookies: Record<string, string> = {}
        for (const pair of cookieHeader.split(";")) {
          const [key, ...rest] = pair.split("=")
          if (key && rest.length > 0) {
            cookies[key.trim()] = rest.join("=").trim()
          }
        }
        return cookies
      }

      const cookieHeader = "cart_session=abc123; other=value"
      const cookies = parseCookies(cookieHeader)
      
      expect(cookies["access_token"]).toBeUndefined()
    })
  })
})
