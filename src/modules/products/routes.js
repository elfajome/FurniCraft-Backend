import { Router } from 'express';
import { validate } from "../../common/middleware/validate.js";
import { authRequired } from "../../common/middleware/auth.js";
import productsController from "./products.controller.js";
import {
    getProductsQuerySchema,
    productIdParamSchema,
    reviewSchema
} from "./products.validator.js";

const router = Router();

// Route to get all products with optional filters, sorting, and pagination
router.get("/",
    validate({ query: getProductsQuerySchema }),
    productsController.getProducts
);

// Route to get all product categories
router.get("/categories", productsController.getCategories);

// Route to get a single product by its slug or ID
router.get("/:id",
    validate({ params: productIdParamSchema }),
    productsController.getProduct
);

// Route to get related products for a specific product
router.get("/:id/related",
    validate({ params: productIdParamSchema }),
    productsController.getRelatedProducts
);

// Route to get reviews for a specific product
router.get("/:id/reviews",
    validate({ params: productIdParamSchema }),
    productsController.getProductReviews
);

// Route to add a review for a specific product
router.post("/:id/reviews",
    authRequired,
    validate({ params: productIdParamSchema, body: reviewSchema }),
    productsController.addProductReview
);

export default router;