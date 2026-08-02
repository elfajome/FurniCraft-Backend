import mongoose from 'mongoose';

const { Schema, model, models, Types } = mongoose;

const orderItemSchema = new Schema(
    {
        productId: {
            type: Types.ObjectId,
            ref: 'Product',
            required: true,
        },
        nameSnapshot: { // Store product name at time of order for reference
            type: String,
            required: true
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
        unitPrice: {
            type: Number,
            required: true,
            min: 0
        },
        lineTotal: {
            type: Number,
            required: true,
            min: 0
        },
        skuSnapshot: { // Store SKU at time of order for reference
            type: String,
            required: true
        },
    },
    { _id: false }
);

const orderStatusHistorySchema = new Schema(
    {
        status: {
            type: String,
            required: true,
        },
        changedAt: {
            type: Date,
            default: Date.now,
        },
        changedBy: {
            type: Types.ObjectId,
            ref: 'User',
        },
        note: String,
    },
    { _id: false }
);

const orderSchema = new Schema(
    {
        orderNumber: {
            type: String,
            required: true,
            unique: true
        },
        userId: {
            type: Types.ObjectId,
            ref: 'User',
            index: true,
        },
        status: {
            type: String,
            enum: ['pending', 'confirmed', 'paid', 'shipped', 'delivered', 'cancelled'],
            default: 'pending',
            index: true,
        },
        items: [orderItemSchema],
        billingAddress: {
            type: Schema.Types.Mixed,
        },
        paymentMethod: {
            type: String,
            enum: ["cash_on_delivery"],
            required: true,
        },
        paymentStatus: {
            type: String,
            enum: ['pending', 'paid', 'failed'],
            default: 'pending',
            index: true,
        },
        subtotal: {
            type: Number,
            required: true,
            min: 0,
        },
        discountTotal: {
            type: Number,
            min: 0,
            default: 0
        },
        shippingFee: {
            type: Number,
            min: 0,
            default: 0
        },
        total: {
            type: Number,
            min: 0,
            required: true
        },
        notes: String,
        idempotencyKey: { // Used to prevent duplicate orders
            type: String,
            unique: true,
            sparse: true // Allow multiple orders with the same idempotency key
        },
        statusHistory: [orderStatusHistorySchema]
    },
    { timestamps: true }
);

orderSchema.index({ userId: 1, createdAt: -1 });

const Order = models.Order || model('Order', orderSchema);

export default Order;