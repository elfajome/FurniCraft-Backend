import { asyncHandler, ok, created } from '../../common/utils/api.js';
import wishlistService from "./wishlist.service.js";

const getWishlist = asyncHandler(async (req, res) => {
    const userId = req.user.sub;
    const wishlist = await wishlistService.getWishlist(userId);
    return ok(res, wishlist);
});

const addItem = asyncHandler(async (req, res) => {
    const userId = req.user.sub;
    const { productId } = req.body;
    const wishlist = await wishlistService.addItem(userId, productId);
    return created(res, wishlist);
});

const removeItem = asyncHandler(async (req, res) => {
    const userId = req.user.sub;
    const { productId } = req.params; // Get productId from route parameters
    const wishlist = await wishlistService.removeItem(userId, productId);
    return ok(res, wishlist);
});

const moveToCart = asyncHandler(async (req, res) => {
    const userId = req.user.sub;
    const { productId } = req.params;
    const { quantity, variant } = req.body;
    const result = await wishlistService.moveToCart(userId, productId, quantity, variant);
    return ok(res, result);
});

export default {
    getWishlist,
    addItem,
    removeItem,
    moveToCart
};