import { z } from 'zod';

export const getProductsQuerySchema = z.object({
    search: z.string().optional(),
    category: z.string().optional(),
    sort: z.enum(["newest", "price_asc", "price_desc", "name_asc"]).default("newest"),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(12), 
    minPrice: z.coerce.number().nonnegative().optional(), 
    maxPrice: z.coerce.number().nonnegative().optional(),
});

export const productIdParamSchema = z.object({
    id: z.string().min(1, "Product ID or slug is required"),
});

export const reviewSchema = z.object({
    rating: z.number().int().min(1).max(5, "Rating must be between 1 and 5"),
    title: z.string().min(2).max(100),
    comment: z.string().min(5).max(1000),
});
