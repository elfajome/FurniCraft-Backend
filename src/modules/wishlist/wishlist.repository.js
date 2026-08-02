import { Wishlist, Product } from "../../models/index.js";

const getWishlistByUserId = async (userId) => {
    return Wishlist.findOne({ userId });
}

const createWishlist = async (userId) => {
    return Wishlist.create({ userId, productIds: [] })
}

const getOrCreateWishlist = async (userId) => {
    const whishlist = await getWishlistByUserId(userId);
    if (!whishlist) {
        return createWishlist(userId);
    }
    return whishlist;
}

const saveWishlist = async (wishlist) => {
    const saved = await wishlist.save();
    return saved.populate("productIds");
}

const findProductById = async (productId) => {
    return Product.findById(productId);
}

export default {
    getWishlistByUserId,
    createWishlist,
    getOrCreateWishlist,
    saveWishlist,
    findProductById
}

