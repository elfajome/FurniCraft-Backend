# FurniCraft Documentation

This folder is the **single source of truth** for FurniCraft's documentation, and the navigation map between the documentation files and the actual project files.

> The top-level `README.md` in the project root is the front door (quick start, feature summary, live API link) — this folder is where the detail lives.

## Documentation map

| File | Answers the question |
| --- | --- |
| [overview.md](overview.md) | What is FurniCraft? What does it do? Who uses it and how? |
| [requirements.md](requirements.md) | What are the functional/non-functional requirements? What do I need to set up to run the project? |
| [architecture.md](architecture.md) | How is the project structured internally? What's the request lifecycle from entry to exit? |
| [data-model.md](data-model.md) | What are the models? How are they related? What order statuses are possible? |
| [api-reference.md](api-reference.md) | What are all the API endpoints? What does each request/response look like? |

**Reading tip**: if this is your first time in the project, read in the order above (overview → requirements → architecture → data-model → api-reference). If you have a specific question ("what does the login response look like?"), go straight to [api-reference.md](api-reference.md).

## Source map

Quick links to the most relevant parts of the project from here:

| Path | Description | Related docs |
| --- | --- | --- |
| [`../src/app.js`](../src/app.js) | Express app setup (middleware + routes) | [architecture.md](architecture.md#request-lifecycle) |
| [`../src/server.js`](../src/server.js) | Entry point: connects to the DB, then starts the server | [requirements.md](requirements.md) |
| [`../src/config/env.js`](../src/config/env.js) | Environment variables and their validation | [requirements.md](requirements.md#4-environment-variables-env) |
| [`../src/db/`](../src/db) | MongoDB connection + transaction wrapper | [architecture.md](architecture.md#transactions) |
| [`../src/models/`](../src/models) | Mongoose schemas | [data-model.md](data-model.md) |
| [`../src/common/`](../src/common) | Unified errors, shared middleware, utils, constants | [architecture.md](architecture.md) |
| [`../src/modules/auth/`](../src/modules/auth) | Register/login/current user | [api-reference.md](api-reference.md#auth) |
| [`../src/modules/products/`](../src/modules/products) | Catalog, categories, reviews | [api-reference.md](api-reference.md#products) |
| [`../src/modules/cart/`](../src/modules/cart) | Shopping cart | [api-reference.md](api-reference.md#cart) |
| [`../src/modules/wishlist/`](../src/modules/wishlist) | Wishlist | [api-reference.md](api-reference.md#wishlist) |
| [`../src/modules/orders/`](../src/modules/orders) | Checkout and order history | [api-reference.md](api-reference.md#orders) |
| [`../src/modules/admin/`](../src/modules/admin) | Product and order management | [api-reference.md](api-reference.md#admin) |
| [`../src/modules/shared/`](../src/modules/shared) | Shared logic (cart totals, inventory, order numbers) | [architecture.md](architecture.md#layered--modular-architecture) |
| [`../tests/`](../tests) | Unit tests (`npm test`) | [requirements.md](requirements.md#2-non-functional-requirements) |

## Keeping this documentation up to date

If a code change affects any fact documented here (a new endpoint, a new model field, a middleware change...), update the matching file from the table above in the same commit. Documentation that has drifted out of sync with the code is worse than no documentation at all.
