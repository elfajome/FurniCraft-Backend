import { z } from 'zod';
import { ORDER_STATUS } from "../../common/constants.js";

export const createProductSchema = z.object({
    name: z.string().min(2),
    slug: z.string().min(2),
    description: z.string().optional(),
    shortDescription: z.string().optional(),
    sku: z.string().min(2),
    categoryId: z.string().min(1),
    price: z.number().min(0),
    currency: z.string().default("EGP"),
    images: z.array(z.string().url()).optional(),
    tags: z.array(z.string()).optional(),
    variants: z
        .array(
            z.object({
                variantId: z.string(),
                size: z.string().optional(),
                color: z.string().optional(),
                stock: z.number().min(0).default(0),
                priceOverride: z.number().min(0).optional()
            })
        )
        .optional(),
    stock: z.number().min(0).default(0),
    status: z.enum(["active", "draft", "archived"]).default("active")
})

export const updateProductSchema = createProductSchema.partial();

export const updateOrderStatusSchema = z.object({
    status: z.enum([
        ORDER_STATUS.PENDING,
        ORDER_STATUS.CONFIRMED,
        ORDER_STATUS.PAID,
        ORDER_STATUS.SHIPPED,
        ORDER_STATUS.DELIVERED,
        ORDER_STATUS.CANCELLED
    ]),
    note: z.string().max(300).optional()
});

export const idParamSchema = z.object({
    id: z.string().min(1, "ID is required")
});

export const listAdminOrdersSchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    status: z
        .enum(["pending", "confirmed", "paid", "shipped", "delivered", "cancelled"])
        .optional()
});