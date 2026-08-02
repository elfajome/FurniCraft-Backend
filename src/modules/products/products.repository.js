import mongoose from 'mongoose';
import { Product, Category, Order, Review } from '../../models/index.js';


const findProducts = async (query, limit, skip, sort) => {
    return Product.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('categoryId', 'name slug') // Populate category name and slug
        .exec(); // Execute the query and return a promise
}

const countProducts = async (query) => {
    return Product.countDocuments(query).exec(); // Count documents matching the query 
}

const findProductById = async (productId) => {
    return Product.findById(productId)
        .populate('categoryId', 'name slug') // Populate category name and slug
        .exec(); // Execute the query and return a promise
}

const findProductBySlugOrId = async (slugOrId) => {
    const filter = mongoose.isValidObjectId(slugOrId) // Check if the provided slugOrId is a valid ObjectId
        ? { $or: [{ _id: slugOrId }, { slug: slugOrId }] } // If it's a valid ObjectId, search by both _id and slug
        : { slug: slugOrId }; // If it's not a valid ObjectId, search by slug only
    return Product.findOne(filter)
        .populate('categoryId', 'name slug') // Populate category name and slug
        .exec(); // Execute the query and return a promise
}

const findRelatedProducts = async (productId, categoryId, limit) => {
    return Product.find({
        _id: { $ne: productId }, // Exclude the current product
        categoryId: categoryId, // Include products from the same category
        status: 'active' // Only include active products
    }).limit(limit).exec(); // Execute the query and return a promise
}

const findAllCategories = async () => {
    return Category.find()
        .sort({ name: 1 }) // Sort categories by name in ascending order
        .exec(); // Execute the query and return a promise
}

const findProductReviews = async (productId) => {
    return Review.find({ productId, isApproved: true }) // Find reviews for the given productId that are approved
        .populate('userId', 'name email') // Populate user name and email
        .exec(); // Execute the query and return a promise
}

const createReview = async (reviewData) => {
    return Review.create(reviewData);
}

const updateProductRating = async (productId) => {
    const reviews = await Review.aggregate([
        { $match: { productId: new mongoose.Types.ObjectId(productId), isApproved: true } }, // Match reviews for the given productId that are approved
        {
            $group: {
                _id: '$productId', // Group by productId
                ratingAverage: { $avg: '$rating' }, // Calculate average rating
                reviewCount: { $sum: 1 } // Count the number of reviews
            }
        }
    ]);

    if (reviews.length > 0) {
        await Product.findByIdAndUpdate(productId, {
            ratingAverage: reviews[0]?.ratingAverage ?? 0,
            ratingCount: reviews[0]?.reviewCount ?? 0
        });
    }
}

const userHasPurchasedProduct = async (userId, productId) => { 
    const order = await Order.findOne({
        userId: userId,
        'items.productId': productId,
        status: { $in: ['confirmed', 'paid', 'shipped', 'delivered'] } // Check for completed or shipped orders
    }).select('_id') // Only select the _id field to minimize data transfer;
    return Boolean(order); // Return true if an order is found, otherwise false 
};

export default {
    findProducts,
    countProducts,
    findProductById,
    findProductBySlugOrId,
    findRelatedProducts,
    findAllCategories,
    findProductReviews,
    createReview,
    updateProductRating,
    userHasPurchasedProduct
};