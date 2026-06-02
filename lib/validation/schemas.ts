import { z } from "zod"

export const ProductFiltersSchema = z.object({
  search: z.string().optional(),
  category: z.string().optional(),
  minPrice: z.coerce.number().positive().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  colors: z.string().optional(),
  sizes: z.string().optional(),
  isBestseller: z.boolean().optional(),
  isNew: z.boolean().optional(),
  isLimited: z.boolean().optional(),
})

export const PaginationSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).optional().default(20),
  sort: z.enum(["price_asc", "price_desc", "newest", "name"]).optional().default("newest"),
})

export const CreateAddressSchema = z.object({
  label: z.string().min(1).max(50).optional(),
  line1: z.string().min(5).max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(2).max(100),
  state: z.string().min(2).max(100).optional(),
  postalCode: z.string().max(20).optional(),
  countryCode: z.string().length(2).default("CO"),
})

export const CreateReviewSchema = z.object({
  productId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(3).max(255),
  comment: z.string().min(10).max(2000),
  isApproved: z.boolean().optional().default(false),
})

export const UpdateCartItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(99),
  selectedColor: z.string().optional(),
  selectedSize: z.string().optional(),
})

export const CheckoutSchema = z.object({
  items: z.array(z.object({
    id: z.string().uuid(),
    quantity: z.number().int().positive().max(99),
  })).min(1),
  shippingAddress: CreateAddressSchema,
  billingAddress: CreateAddressSchema.optional(),
  paymentMethod: z.enum(["WOMPI", "MANUAL"]).optional(),
  notes: z.string().max(500).optional(),
})

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  rememberMe: z.boolean().optional(),
})

export const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: "La contraseña debe contener mayúsculas, minúsculas y números",
  }),
  name: z.string().min(2).max(100),
})

export const WishlistItemSchema = z.object({
  productId: z.string().uuid(),
})

export const UpdateProfileSchema = z.object({
  name: z.string().min(2).max(100),
})

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8)
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
      message: "La contraseña debe contener mayúsculas, minúsculas y números",
    }),
})

export const UpdateAddressSchema = CreateAddressSchema.partial().extend({
  contactName: z.string().min(2).max(100).optional(),
  phone: z.string().min(5).max(30).optional(),
})

export const CreateAccountAddressSchema = CreateAddressSchema.extend({
  contactName: z.string().min(2).max(100).optional(),
  phone: z.string().min(5).max(30).optional(),
  isDefault: z.boolean().optional(),
})

export function validateOrThrow<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    throw new ValidationError(result.error.flatten())
  }
  return result.data
}

export class ValidationError extends Error {
  constructor(
    public issues: ReturnType<z.ZodError["flatten"]>,
    message = "Validation failed"
  ) {
    super(message)
    this.name = "ValidationError"
  }
}