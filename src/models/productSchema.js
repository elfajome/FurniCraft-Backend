import mongoose from 'mongoose';

const { Schema, model, models, Types } = mongoose;

const variantSchema = new Schema(
    {
        variantId: { type: String, required: true },
        size: String,
        color: String,
        stock: { type: Number, min: 0, default: 0 },
        priceOverride: Number
    },
    { _id: false }
);

const productSchema = new Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        index: true,
    },
    description: {
        type: String,
        trim: true,
    },
    shortDescription: {
        type: String,
        trim: true,
    },
    slug: { // SEO-friendly URL identifier
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        index: true,
        trim: true,
    },
    sku: { // Stock Keeping Unit, unique identifier for inventory
        type: String,
        unique: true,
        required: true,
        trim: true,
    },
    categoryId: {
        type: Types.ObjectId,
        ref: 'Category',
        required: true,
        index: true,
    },
    variants: [variantSchema], // Embedded subdocuments for product variants
    price: {
        type: Number,
        required: true,
        min: 0,
        index: true,
    },
    currency: {
        type: String,
        default: 'EGP',
    },
    images: [String],
    tags: [String],
    attributes: {
        type: Map,
        of: String,
    },
    status: {
        type: String,
        enum: ["active", "draft", "archived"],
        default: 'active',
    },
    isFeatured: {
        type: Boolean,
        default: false
    },
    isNewArrival: {
        type: Boolean,
        default: false
    },
    stock: { // Total stock across all variants
        type: Number,
        min: 0,
        default: 0
    },
    ratingAverage: {
        type: Number,
        default: 0,
        min: 0,
        max: 5
    },
    ratingCount: {
        type: Number,
        default: 0,
        min: 0
    }
}, {
    timestamps: true,
});

productSchema.index({ categoryId: 1, price: 1 });
productSchema.index({ ratingAverage: -1 });
productSchema.index({ isFeatured: 1, isNewArrival: 1 });

const Product = models.Product || model('Product', productSchema);

export default Product;