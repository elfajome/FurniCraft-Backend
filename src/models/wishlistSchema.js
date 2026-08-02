import mongoose from 'mongoose';

const { Schema, model, models, Types } = mongoose;

const wishlistSchema = new Schema(
    {
        userId: {
            type: Types.ObjectId,
            ref: "User",
            unique: true,
            required: true
        },
        productIds: [
            {
                type: Types.ObjectId,
                ref: "Product"
            }
        ]
    },
    { timestamps: true }
);

const Wishlist = models.Wishlist || model("Wishlist", wishlistSchema);

export default Wishlist;