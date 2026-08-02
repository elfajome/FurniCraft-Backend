import { AppError } from '../../common/errors/AppError.js';
import {
    PAGINATION,
    SORT_OPTIONS,
    PRODUCT_STATUS,
    ERROR_CODES
} from '../../common/constants.js'
import { sanitizeFields } from '../../common/utils/sanitize.js'
import { getSkip, buildPaginationResult } from '../shared/helpers.js'
import productRepository from "./products.repository.js";

const getAllProducts = async (
    filters = {}, // Filters for querying products
    sort = SORT_OPTIONS.NEWEST,
    page = PAGINATION.DEFAULT_PAGE,
    limit = PAGINATION.DEFAULT_LIMIT
) => {
    const query = { status: PRODUCT_STATUS.ACTIVE };

    if (filters.search) {
        query.$or = [
            { name: { $regex: filters.search, $options: 'i' } },
            { description: { $regex: filters.search, $options: 'i' } },
            { tags: { $regex: filters.search, $options: 'i' } }
        ];
    }

    if (filters.category) {
        query.categoryId = filters.category; // Filter by category if provided
    }

    if (filters.minPrice || filters.maxPrice) {
        query.price = {
            ...(filters.minPrice ? { $gte: Number(filters.minPrice) } : {}),
            ...(filters.maxPrice ? { $lte: Number(filters.maxPrice) } : {})
        };
    }

    const sortMap = {
        [SORT_OPTIONS.NEWEST]: { createdAt: -1 },
        [SORT_OPTIONS.NAME_ASC]: { name: 1 },
        [SORT_OPTIONS.PRICE_ASC]: { price: 1 },
        [SORT_OPTIONS.PRICE_DESC]: { price: -1 },
        [SORT_OPTIONS.RATING_DESC]: { ratingAverage: -1 }
    };

    const skip = getSkip(page, limit);
    const sortOption = sortMap[sort] || sortMap[SORT_OPTIONS.NEWEST];

    const [items, totalItems] = await Promise.all([
        productRepository.findProducts(query, limit, skip, sortOption),
        productRepository.countProducts(query)
    ]);
    return buildPaginationResult(items, totalItems, page, limit);
};

const getProductBySlugOrId = async (slugOrId) => {
    const product = await productRepository.findProductBySlugOrId(slugOrId);
    if (!product) {
        throw new AppError(404, ERROR_CODES.NOT_FOUND, `Product with identifier '${slugOrId}' not found.`);
    }
    return product;
};

const getRelatedProducts = async (productId, limit = 8) => {
    const product = await productRepository.findProductById(productId);
    if (!product) {
        throw new AppError(404, ERROR_CODES.NOT_FOUND, `Product with ID '${productId}' not found.`);
    }
    return productRepository.findRelatedProducts(product._id, product.categoryId, limit);
};

const getAllCategories = async () => {
    return productRepository.findAllCategories();
}

const getProductReviews = async (productId) => {
    const product = await productRepository.findProductById(productId);
    if (!product) {
        throw new AppError(404, ERROR_CODES.NOT_FOUND, `Product with ID '${productId}' not found.`);
    }
    return productRepository.findProductReviews(product._id);
};

const addProductReview = async (productId, userId, reviewData) => {
    const purchased = await productRepository.userHasPurchasedProduct(userId, productId);
    if (!purchased) {
        throw new AppError(403, ERROR_CODES.PURCHASE_REQUIRED, 'You can only review products you have purchased.');
    }

    const clean = sanitizeFields(reviewData, ['title', 'comment']);

    try {
        const review = await productRepository.createReview({
            productId,
            userId,
            rating: clean.rating,
            title: clean.title,
            comment: clean.comment,
            isApproved: true // Automatically approve reviews for simplicity; adjust as needed
        });

        await productRepository.updateProductRating(productId);
        return review;
    }
    catch (error) {
        if (error.code === 11000) { // Duplicate key error code in MongoDB
            throw new AppError(409, ERROR_CODES.DUPLICATE_REVIEW, "You already reviewed this product");
        }
        throw error;
    }
};

export default {
    getAllProducts,
    getProductBySlugOrId,
    getRelatedProducts,
    getAllCategories,
    getProductReviews,
    addProductReview
}