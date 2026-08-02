import { z } from 'zod';

export const addItemSchema = z.object({
    productId: z.string().min(1, "Product ID is required"),
    quantity: z.coerce.number().int().positive("Quantity must be a positive number").default(1),
    variant: z.object({ // Optional variant details 
        size: z.string().optional(),
        color: z.string().optional(),
    }).optional()
});

export const updateItemSchema = z.object({
    quantity: z.coerce.number().int().positive("Quantity must be a positive number"),
});

export const itemIdParamSchema = z.object({
    itemId: z.string().uuid("Item ID must be a valid UUID"),
});