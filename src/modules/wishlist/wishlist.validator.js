import { z } from 'zod';

const variantSchema = z.object({
    size: z.string().optional(),
    color: z.string().optional()
})

export const addItemSchema = z.object({
    productId: z.string().min(1,"productId is required")
});

export const productIdParamSchema = z.object({
    productId: z.string().min(1, "productId is required")
});

export const moveToCartSchema = z.object({
    quantity: z.number().positive("Quantity must be greater than 0").default(1),
    variant: variantSchema.optional()
});
