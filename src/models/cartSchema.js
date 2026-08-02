import mongoose from 'mongoose';

const { Schema, model, models, Types } = mongoose;

const cartItemSchema = new Schema(
    {
        itemId: {
            type: String,
            required: true,
        },
        productId: {
            type: Types.ObjectId,
            required: true,
            ref: 'Product'
        },
        variant: {
            size: String,
            color: String,
        },
        quantity: {
            type: Number,
            required: true,
            min: 1
        },
        unitPriceSnapshot: {
            type: Number,
            required: true,
            min: 0
        },
        lineTotal: { // Calculated line total based on quantity and unit price
            type: Number,
            required: true,
            min: 0
        }
    },
    { _id: false }
);

const cartSchema = new Schema(
    {
        userId: {
            type: Types.ObjectId,
            required: true,
            ref: 'User', // Reference to the User model for the user who owns the cart
            unique: true,
            index: true
        },
        subTotal: { // Sum of all line totals for items in the cart
            type: Number,
            default: 0
        },
        discountTotal: { // Sum of all discount amounts for items in the cart
            type: Number,
            default: 0
        },
        shippingTotal: { // Sum of all shipping costs for items in the cart
            type: Number,
            default: 0
        },
        grandTotal: { // Sum of subTotal, discountTotal, and shippingTotal
            type: Number,
            default: 0
        },
        items: [cartItemSchema]
    },
    { timestamps: true }
)

const Cart = models.Cart || model('Cart', cartSchema);

export default Cart;