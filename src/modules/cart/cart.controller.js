import { asyncHandler, ok, created } from "../../common/utils/api.js";
import cartService from "./cart.service.js";

const getCart = asyncHandler(async (req, res) => {
    const cart = await cartService.getCart(req.user.sub);
    return ok(res, cart);
});

const addItemToCart = asyncHandler(async (req, res) => {
    const cart = await cartService.addItem(req.user.sub, req.body);
    return created(res, cart);
});

const updateItemInCart = asyncHandler(async (req, res) => {
    const cart = await cartService.updateItem(req.user.sub, req.params.itemId, req.body);
    return ok(res, cart);
});

const removeItemFromCart = asyncHandler(async (req, res) => {
    const cart = await cartService.removeItem(req.user.sub, req.params.itemId);
    return ok(res, cart);
});

const clearCart = asyncHandler(async (req, res) => {
    const cart = await cartService.clearCart(req.user.sub);
    return ok(res, cart);
});

export default {
    getCart,
    addItemToCart,
    updateItemInCart,
    removeItemFromCart,
    clearCart
};