import bcrypt from "bcryptjs";
import { connectMongo, disconnectMongo } from "../../db/mongo.js";
import { Category, Product, User } from "../../models/index.js";

const run = async () => {
    await connectMongo();
    await Promise.all([
        Category.deleteMany({}),
        Product.deleteMany({}),
        User.deleteMany({})
    ]);
    const [living, bedroom, dining] = await Category.create([
        { name: "Living Room", slug: "living-room" },
        { name: "Bedroom", slug: "bedroom" },
        { name: "Dining Room", slug: "dining-room" }
    ]);
    const products = await Product.create([
        {
            name: "Sofa",
            price: 10000,
            description: "Comfortable and stylish sofa for your living room.",
            shortDescription: "A comfortable sofa for your living room.",
            slug: "sofa",
            sku: "SOF-001",
            categoryId: living._id,
            images: [
                "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1200&q=70",
                "https://images.unsplash.com/photo-1540574163026-643ea20ade25?auto=format&fit=crop&w=1200&q=70"
            ],
            variants: [{ variantId: "v1", size: "L", color: "black", stock: 10 }],
            stock: 0,
            status: "active"
        },
        {
            name: "Classic Chair",
            slug: "classic-chair",
            description: "Wooden accent chair",
            shortDescription: "Accent chair",
            sku: "FC-CHR-001",
            categoryId: living._id,
            price: 4500,
            images: [
                "https://images.unsplash.com/photo-1540574163026-643ea20ade25?auto=format&fit=crop&w=1200&q=70",
                "https://images.unsplash.com/photo-1615873968403-89e068629265?auto=format&fit=crop&w=1200&q=70"
            ],
            variants: [],
            stock: 15,
            status: "active"
        },
        {
            name: "Wooden Bed",
            slug: "wooden-bed",
            description: "Solid wood queen bed",
            shortDescription: "Queen size bed",
            sku: "FC-BED-001",
            categoryId: bedroom._id,
            price: 22000,
            images: [
                "https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1200&q=70",
                "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=70"
            ],
            variants: [{ variantId: "v1", size: "Queen", color: "brown", stock: 5 }],
            stock: 0,
            status: "active"
        },
        {
            name: "Dining Table",
            slug: "dining-table",
            description: "Solid wood dining table with a warm, natural finish — seats up to six.",
            shortDescription: "Six-seat dining table",
            sku: "FC-DIN-001",
            categoryId: dining._id,
            price: 18500,
            images: [
                "https://images.unsplash.com/photo-1615873968403-89e068629265?auto=format&fit=crop&w=1200&q=70",
                "https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?auto=format&fit=crop&w=1200&q=70"
            ],
            variants: [],
            stock: 8,
            status: "active"
        }
    ]);

    await User.create([
        {
            name: "John Doe",
            email: "demo@furnicraft.com",
            password: await bcrypt.hash("Password123", 10),
            roles: ["customer"]
        },
        {
            name: "Admin User",
            email: "admin@furnicraft.com",
            password: await bcrypt.hash("Admin12345", 10),
            roles: ["admin", "customer"]
        }
    ]);
    console.log("Seed complete.");
    console.log("Customer: demo@furnicraft.com / Password123");
    console.log("Admin:    admin@furnicraft.com / Admin12345");
    await disconnectMongo();
    process.exit(0);
};

run().catch(async err => {
    console.error(err);
    await disconnectMongo().catch(disconnectErr => {
        console.error("Error disconnecting from MongoDB:", disconnectErr);
    });
    process.exit(1);
});
