import { AppError } from '../../common/errors/AppError.js';
import wishlistRepository from "./wishlist.repository.js";
import { ERROR_CODES } from "../../common/constants.js";
import { objectIdOrThrow } from '../shared/helpers.js';
import { runInTransaction } from "../../db/transaction.js";
import cartService from "../cart/cart.service.js";

const getWishlist = async (userId) => {
    const wishlist = await wishlistRepository.getOrCreateWishlist(userId);
    return wishlist.populate('productIds');
}

const addItem = async (userId, productId) => {
    objectIdOrThrow(productId, "productId");

    const product = await wishlistRepository.findProductById(productId);
    if (!product) {
        throw new AppError(404, ERROR_CODES.PRODUCT_UNAVAILABLE, "Product not found");
    }

    const wishlist = await wishlistRepository.getOrCreateWishlist(userId);

    if (!wishlist.productIds.some((id) => id.toString() === productId)) {
        wishlist.productIds.push(productId);
    }

    return wishlistRepository.saveWishlist(wishlist);
}

const removeItem = async (userId, productId) => {
    const wishlist = await wishlistRepository.getOrCreateWishlist(userId);
    wishlist.productIds = wishlist.productIds.filter((id) => id.toString() !== productId);
    return wishlistRepository.saveWishlist(wishlist);
};

const moveToCart = async (userId, productId, quantity, variant) => {
    objectIdOrThrow(productId, "productId");

    const product = await wishlistRepository.findProductById(productId);
    if (!product) {
        throw new AppError(404, ERROR_CODES.PRODUCT_UNAVAILABLE, "Product not found");
    }

    let cart ;
    let wishlist ;

    await runInTransaction(async () => {
        cart = await cartService.addItem(userId, { 
            productId,
            quantity: Number(quantity) || 1, 
            variant: variant || {} 
        });

        wishlist = await wishlistRepository.getOrCreateWishlist(userId);
        wishlist.productIds = wishlist.productIds.filter((id) => id.toString() !== productId);
        await wishlistRepository.saveWishlist(wishlist);
    });

    return { cart, wishlist};
};

export default {
    getWishlist,
    addItem,
    removeItem,
    moveToCart
}