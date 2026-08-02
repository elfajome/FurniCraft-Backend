import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const userSchema = new Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true // Add an index for faster lookups
        },
        password: {
            type: String,
            required: true,
            trim: true,
        },
        roles: {
            type: [String],
            default: ["customer"],
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    }, { timestamps: true }
);

const User = models.User || model("User", userSchema);

export default User;
