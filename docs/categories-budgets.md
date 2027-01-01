# Categories and budgets module

## Backend

The module uses the `categories` and `budgets` MongoDB collections. Both models
store an ObjectId `userId` reference and use compound indexes to keep names and
monthly budget scopes unique per user. A missing budget `categoryId` is stored
as `null`, which represents the general monthly budget; category budgets
reference an owned category. Amounts are positive integer centimes.

Mount both routers behind the shared JWT middleware when integrating the auth
module:

```js
app.use('/api/categories', authMiddleware, categoryRoutes);
app.use('/api/budgets', authMiddleware, budgetRoutes);
```

The controllers take ownership only from the authenticated request context
(`req.user` or `req.userId`); they reject `userId` in request bodies. Deleting a
category is rejected while a transaction or category budget references it.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET, POST | `/api/categories` | List and create categories |
| PUT, DELETE | `/api/categories/:id` | Update and delete a category |
| GET, POST | `/api/budgets` | List and create monthly budgets |
| PUT, DELETE | `/api/budgets/:id` | Update and delete a budget |

Budget lists accept optional `month=YYYY-MM` and `categoryId=<id>` filters.
Use `categoryId=null` to list general budgets.

## Tests

Run the pure validation and Mongoose schema tests with:

```sh
node --test backend/test/categoryBudgetValidation.test.js backend/test/categoryBudgetModels.test.js
```

## Mobile integration

The category and budget screens and service are module-level files under
`mobile/src`. The authenticated parent navigator should render
`CategoriesScreen` and `BudgetsScreen`, passing the current JWT as the `token`
prop. Set `EXPO_PUBLIC_API_URL` to the backend base URL.
