import { describe, it, expect } from "vitest";
import {
  ProductFiltersSchema,
  PaginationSchema,
  CreateAddressSchema,
  CreateReviewSchema,
  CheckoutSchema,
  LoginSchema,
  RegisterSchema,
} from "@/lib/validation/schemas";

describe("lib/validation/schemas", () => {
  describe("PaginationSchema", () => {
    it("should parse valid pagination", () => {
      const result = PaginationSchema.parse({ cursor: "abc", limit: "20", sort: "newest" });
      expect(result.cursor).toBe("abc");
      expect(result.limit).toBe(20);
      expect(result.sort).toBe("newest");
    });

    it("should apply defaults", () => {
      const result = PaginationSchema.parse({});
      expect(result.limit).toBe(20);
      expect(result.sort).toBe("newest");
    });

    it("should reject invalid limit", () => {
      expect(() => PaginationSchema.parse({ limit: "200" })).toThrow();
    });

    it("should reject invalid sort", () => {
      expect(() => PaginationSchema.parse({ sort: "invalid" })).toThrow();
    });
  });

  describe("ProductFiltersSchema", () => {
    it("should parse valid filters", () => {
      const result = ProductFiltersSchema.parse({
        search: "camiseta",
        category: "ropa",
        minPrice: "10000",
        maxPrice: "50000",
      });
      expect(result.search).toBe("camiseta");
      expect(result.minPrice).toBe(10000);
    });

    it("should reject negative price", () => {
      expect(() => ProductFiltersSchema.parse({ minPrice: "-100" })).toThrow();
    });
  });

  describe("CreateAddressSchema", () => {
    it("should parse valid address", () => {
      const result = CreateAddressSchema.parse({
        line1: "Calle 123",
        city: "Bogotá",
        countryCode: "CO",
      });
      expect(result.line1).toBe("Calle 123");
      expect(result.city).toBe("Bogotá");
    });

    it("should require line1", () => {
      expect(() => CreateAddressSchema.parse({ city: "Bogotá" })).toThrow();
    });

    it("should require city", () => {
      expect(() => CreateAddressSchema.parse({ line1: "Calle 123" })).toThrow();
    });
  });

  describe("CreateReviewSchema", () => {
    it("should parse valid review", () => {
      const result = CreateReviewSchema.parse({
        productId: "550e8400-e29b-41d4-a716-446655440000",
        rating: 5,
        title: "Excelente producto",
        comment: "Muy bueno, lo recomiendo",
      });
      expect(result.rating).toBe(5);
    });

    it("should reject rating out of range", () => {
      expect(() =>
        CreateReviewSchema.parse({
          productId: "550e8400-e29b-41d4-a716-446655440000",
          rating: 6,
          title: "Test",
          comment: "Very good product",
        })
      ).toThrow();
    });

    it("should reject short comment", () => {
      expect(() =>
        CreateReviewSchema.parse({
          productId: "550e8400-e29b-41d4-a716-446655440000",
          rating: 5,
          title: "Test",
          comment: "Short",
        })
      ).toThrow();
    });
  });

  describe("CheckoutSchema", () => {
    it("should parse valid checkout items", () => {
      const result = CheckoutSchema.parse({
        items: [
          { id: "550e8400-e29b-41d4-a716-446655440000", quantity: 2 },
          { id: "660e8400-e29b-41d4-a716-446655440001", quantity: 1 },
        ],
        shippingAddress: {
          line1: "Calle 123",
          city: "Bogotá",
        },
      });
      expect(result.items).toHaveLength(2);
    });

    it("should reject empty items", () => {
      expect(() => CheckoutSchema.parse({ items: [] })).toThrow();
    });

    it("should reject zero quantity", () => {
      expect(() =>
        CheckoutSchema.parse({
          items: [{ id: "550e8400-e29b-41d4-a716-446655440000", quantity: 0 }],
        })
      ).toThrow();
    });
  });

  describe("LoginSchema", () => {
    it("should parse valid login", () => {
      const result = LoginSchema.parse({
        email: "test@example.com",
        password: "password123",
      });
      expect(result.email).toBe("test@example.com");
    });

    it("should reject invalid email", () => {
      expect(() => LoginSchema.parse({ email: "invalid", password: "password123" })).toThrow();
    });
  });

  describe("RegisterSchema", () => {
    it("should parse valid registration", () => {
      const result = RegisterSchema.parse({
        email: "test@example.com",
        password: "Password123",
        name: "John Doe",
      });
      expect(result.email).toBe("test@example.com");
    });

    it("should reject weak password", () => {
      expect(() =>
        RegisterSchema.parse({
          email: "test@example.com",
          password: "123",
          name: "John",
        })
      ).toThrow();
    });
  });
});