import mongoose from 'mongoose';

const { Schema, model, models, Types } = mongoose;

const reviewSchema = new Schema(
    {
        productId: {
            type: Types.ObjectId,
            ref: 'Product',
            required: true
        },
        userId: {
            type: Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },
        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5
        },
        comment: {
            type: String,
            maxlength: 1000,
            trim: true
        },
        title: {
            type: String,
            maxlength: 100,
            trim: true
        },
        isApproved: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

reviewSchema.index({ productId: 1, userId: 1 }, { unique: true });

const Review = models.Review || model('Review', reviewSchema);

export default Review;