import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockSend, mockDomainsList } = vi.hoisted(() => ({
  mockSend: vi.fn(),
  mockDomainsList: vi.fn().mockResolvedValue({
    data: [{ id: "domain_1" }],
    error: null,
  }),
}));

vi.mock("resend", () => ({
  Resend: vi.fn().mockImplementation(() => ({
    emails: { send: mockSend },
    domains: { list: mockDomainsList },
  })),
}));

import { sendEmailViaResend, getEmailFrom, getResendClient } from "@/lib/email/resend";

describe("lib/email/resend", () => {
  beforeEach(() => {
    mockSend.mockClear();
    mockDomainsList.mockClear();
    mockSend.mockResolvedValue({
      data: { id: "test_123" },
      error: null,
    });
  });

  describe("getEmailFrom", () => {
    it("should return custom EMAIL_FROM when set", () => {
      vi.stubEnv("EMAIL_FROM", "noreply@capbros.com");
      expect(getEmailFrom()).toBe("noreply@capbros.com");
      vi.unstubAllEnvs();
    });

    it("should return default onboarding address when not set", () => {
      vi.stubEnv("EMAIL_FROM", "");
      expect(getEmailFrom()).toBe("onboarding@resend.dev");
      vi.unstubAllEnvs();
    });
  });

  describe("sendEmailViaResend", () => {
    it("should send email successfully", async () => {
      const result = await sendEmailViaResend({
        to: "test@example.com",
        subject: "Test email",
        html: "<p>Test</p>",
        text: "Test",
      });

      expect(result.success).toBe(true);
      expect(result.messageId).toBe("test_123");
    });

    it("should handle multiple recipients", async () => {
      const result = await sendEmailViaResend({
        to: ["test1@example.com", "test2@example.com"],
        subject: "Test",
        html: "<p>Test</p>",
      });

      expect(result.success).toBe(true);
    });

    it("should handle API errors gracefully", async () => {
      mockSend.mockResolvedValueOnce({
        data: null,
        error: { message: "API Error" },
      });
      
      const result = await sendEmailViaResend({
        to: "test@example.com",
        subject: "Test",
        html: "<p>Test</p>",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("API Error");
    });
  });

  describe("getResendClient", () => {
    it("should create Resend client", () => {
      const client = getResendClient();
      expect(client).toBeDefined();
    });
  });
});