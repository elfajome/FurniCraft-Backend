import { z } from "zod";
import { PAYMENT_METHODS } from "../../common/constants.js";

export const billingAddressSchema = z.object({
    firstName: z.string().min(2).max(50),
    lastName: z.string().min(2).max(50),
    company: z.string().max(100).optional(),
    country: z.string().min(2).max(100),
    city: z.string().min(2).max(100),
    province: z.string().min(2).max(100),
    street: z.string().min(2).max(200),
    zipCode: z.string().min(2).max(20),
    phone: z.string().regex(/^\+?[\d\s-()]{10,}$/, "Invalid phone number"),
    email: z.string().email()
});

export const createOrderSchema = z.object({
    billingAddress: billingAddressSchema,
    paymentMethod: z.enum([PAYMENT_METHODS.CASH_ON_DELIVERY]).default(PAYMENT_METHODS.CASH_ON_DELIVERY),
    notes: z.string().max(500).optional()
});

export const getOrderSchema = z.object({
    id: z.string().min(1, "Order ID is required")
});

export const listOrdersQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(10),
    status: z.enum(["pending", "confirmed", "paid", "shipped", "delivered", "cancelled"]).optional()
});