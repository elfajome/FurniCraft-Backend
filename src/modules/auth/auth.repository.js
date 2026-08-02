import { User } from "../../models/index.js";

const findUserByEmail = async (email) => {
    return await User.findOne({ email: email.toLowerCase() });
};

const create = async (user) => {
    return await User.create(user);
};

const findById = async (id) => {
    return await User.findById(id).select("_id name email roles isActive createdAt updatedAt");
};

export default {
    findUserByEmail,
    create,
    findById
};