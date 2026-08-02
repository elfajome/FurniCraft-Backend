import { Cart, Product } from "../../models/index.js";

// Cart items only store a productId reference; populate name/images/slug/price
// so the frontend can render a cart line without a separate product lookup.
// Only used on read-for-response paths — the write paths (addItem/updateItem/
// removeItem) must keep items[].productId as a raw ObjectId, since cart-line
// merging logic compares it with `.toString()`.
const CART_PRODUCT_POPULATE = { path: "items.productId", select: "name images slug price" };

const getCartByUserId = async (userId) => {
    return await Cart.findOne({ userId });
}

const getCartByUserIdPopulated = async (userId) => {
    return await Cart.findOne({ userId }).populate(CART_PRODUCT_POPULATE);
}

const createCart = async (userId) => {
    return Cart.create({ userId, items: [] });
}
const getOrCreateCart = async (userId) => {
    let cart = await getCartByUserId(userId);
    if (!cart) {
        cart = await createCart(userId);
    }
    return cart;
}

const getOrCreateCartPopulated = async (userId) => {
    await getOrCreateCart(userId);
    return getCartByUserIdPopulated(userId);
}

const saveCart = async (cart) => {
    const saved = await cart.save();
    return saved.populate(CART_PRODUCT_POPULATE);
}

const clearCart = async (userId) => {
    return await Cart.findOneAndUpdate(
        { userId },
        { items: [], subTotal: 0, discountTotal: 0, shippingTotal: 0, grandTotal: 0 },
        { new: true }
    ).populate(CART_PRODUCT_POPULATE);
}


const findProductById = async (productId) => {
    return await Product.findById(productId);
}

export default {
    getCartByUserId,
    getCartByUserIdPopulated,
    createCart,
    getOrCreateCart,
    getOrCreateCartPopulated,
    saveCart,
    clearCart,
    findProductById
}
