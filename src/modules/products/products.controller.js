import { asyncHandler, ok, created } from "../../common/utils/api.js";
import productService from "./products.service.js";

const getProducts = asyncHandler(async (req, res) => {
    const filters = {
        search: req.query.search || undefined,
        category: req.query.category || undefined,
        minPrice: req.query.minPrice || undefined,
        maxPrice: req.query.maxPrice || undefined
    };

    const result = await productService.getAllProducts(
        filters,
        req.query.sort || undefined,
        req.query.page || undefined,
        req.query.limit || undefined
    );
    return ok(res, result);
});

const getProduct = asyncHandler(async (req, res) => {
    const product = await productService.getProductBySlugOrId(req.params.id);
    return ok(res, product);
});

const getRelatedProducts = asyncHandler(async (req, res) => {
    const productId = req.params.id;
    const limit = req.query.limit || 8;
    const relatedProducts = await productService.getRelatedProducts(productId, limit);
    return ok(res, relatedProducts);
});

const getCategories = asyncHandler(async (req, res) => {
    const categories = await productService.getAllCategories();
    return ok(res, categories);
});

const getProductReviews = asyncHandler(async (req, res) => {
    const productId = req.params.id;
    const reviews = await productService.getProductReviews(productId);
    return ok(res, reviews);
});

const addProductReview = asyncHandler(async (req, res) => {
    const productId = req.params.id;
    const userId = req.user.sub;
    const reviewData = req.body;
    const review = await productService.addProductReview(productId, userId, reviewData);
    return created(res, review);
});

export default {
    getProducts,
    getProduct,
    getRelatedProducts,
    getCategories,
    getProductReviews,
    addProductReview
};