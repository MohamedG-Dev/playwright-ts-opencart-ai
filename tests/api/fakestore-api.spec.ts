import { test, expect } from '@playwright/test';
import Ajv from 'ajv';
import dotenv from 'dotenv';
import path from 'node:path';
import { Routes } from '../../api/endpoints/routes';
import { DataProvider } from '../../utils/DataProvider';
import { RandomDataUtil } from '../../utils/dataGenerator';

dotenv.config();

type Product = {
    id: number;
    title: string;
    price: number;
    description: string;
    category: string;
    image: string;
};

type User = {
    id: number;
    email: string;
    username: string;
    password: string;
    name: { firstname: string; lastname: string };
    address: {
        city: string;
        street: string;
        number: number;
        zipcode: string;
        geolocation: { lat: string; long: string };
    };
    phone: string;
};

type Cart = {
    id: number;
    userId: number;
    date: string;
    products: Array<{ productId: number; quantity: number }>;
};

const BASE_URL = (process.env.API_BASE_URL || Routes.BASE_URL).replace(/\/$/, '');
const PRODUCT_ID = Number(process.env.PRODUCT_ID ?? 1);
const USER_ID = Number(process.env.USER_ID ?? 1);
const CART_ID = Number(process.env.CART_ID ?? 1);
const LIMIT = Number(process.env.LIMIT ?? 3);
const START_DATE = process.env.START_DATE;
const END_DATE = process.env.END_DATE;
const ajv = new Ajv();

if (!START_DATE || !END_DATE) {
    throw new Error('START_DATE and END_DATE must be configured for cart date-range tests.');
}
if (![PRODUCT_ID, USER_ID, CART_ID, LIMIT].every(Number.isInteger) || LIMIT < 1) {
    throw new Error('PRODUCT_ID, USER_ID, CART_ID, and LIMIT must be valid positive integer configuration values.');
}

const productRoute = (route: string, id: number) => route.replace('{id}', String(id));
const productPayload = () => {
    const payload = RandomDataUtil.generateProductPayload();
    return { ...payload, price: Number(payload.price) };
};
const userRoute = (route: string, id: number) => route.replace('{id}', String(id));
const cartRoute = (route: string, id: number) => route.replace('{id}', String(id));
const cartPayload = () => {
    const payload = RandomDataUtil.generateCartPayload(USER_ID);
    return {
        ...payload,
        products: [{ productId: PRODUCT_ID, quantity: 1 }]
    };
};
const isSorted = (ids: number[], order: 'asc' | 'desc') => {
    const sortedIds = [...ids].sort((first, second) => order === 'asc' ? first - second : second - first);
    return ids.every((id, index) => id === sortedIds[index]);
};

test.describe('FakeStore API Tests', () => {
    // ---------------------------------------------------------
    // Authentication
    // ---------------------------------------------------------

    test('POST - Successful login @master @sanity @api', async ({ request }) => {
        const userResponse = await request.get(`${BASE_URL}${userRoute(Routes.GET_USER_BY_ID, USER_ID)}`);
        expect(userResponse.status(), 'A known FakeStore user should be available for valid credentials.').toBe(200);
        const user = await userResponse.json() as User;
        const response = await request.post(`${BASE_URL}${Routes.AUTH_LOGIN}`, {
            data: { username: user.username, password: user.password }
        });

        expect(response.status(), 'Valid credentials should return HTTP 201.').toBe(201);
        const body = await response.json();
        expect(typeof body.token, 'The response should contain a token string.').toBe('string');
        expect(body.token.length, 'The authentication token should not be empty.').toBeGreaterThan(0);
    });

    test('POST - Invalid login @master @regression @api', async ({ request }) => {
        const invalidCredentials = RandomDataUtil.generateInvalidLoginPayload();
        const response = await request.post(`${BASE_URL}${Routes.AUTH_LOGIN}`, { data: invalidCredentials });

        expect(response.status(), 'Invalid credentials should return HTTP 401.').toBe(401);
        const errorMessage = await response.text();
        expect(errorMessage, 'The API should explain why authentication failed.')
            .toBe('username or password is incorrect');
    });

    // ---------------------------------------------------------
    // Products - GET
    // ---------------------------------------------------------

    test('GET - All products @master @sanity @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_ALL_PRODUCTS}`);
        expect(response.status(), 'All products should be returned successfully.').toBe(200);

        const products = await response.json() as Product[];
        expect(Array.isArray(products), 'The products response should be an array.').toBeTruthy();
        expect(products.length, 'The product catalog should not be empty.').toBeGreaterThan(0);
        expect(products[0]).toEqual(expect.objectContaining({
            id: expect.any(Number),
            title: expect.any(String),
            price: expect.any(Number),
            category: expect.any(String),
            image: expect.any(String)
        }));
    });

    test('GET - Product by ID @master @sanity @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${productRoute(Routes.GET_PRODUCT_BY_ID, PRODUCT_ID)}`);
        expect(response.status(), 'The requested product should be returned.').toBe(200);

        const product = await response.json() as Product;
        expect(product.id, 'The returned product ID should match the requested ID.').toBe(PRODUCT_ID);
        expect(product).toEqual(expect.objectContaining({
            title: expect.any(String),
            price: expect.any(Number),
            category: expect.any(String),
            image: expect.any(String)
        }));
    });

    test('GET - Products with limit @master @regression @api', async ({ request }) => {
        const route = Routes.GET_PRODUCTS_WITH_LIMIT.replace('{limit}', String(LIMIT));
        const response = await request.get(`${BASE_URL}${route}`);
        expect(response.status(), 'The limited product request should succeed.').toBe(200);

        const products = await response.json();
        expect(Array.isArray(products), 'The limited products response should be an array.').toBeTruthy();
        expect(products.length, 'The API should return exactly the requested number of products.').toBe(LIMIT);
    });

    test('GET - Products sorted ascending @master @regression @api', async ({ request }) => {
        const route = Routes.GET_PRODUCTS_SORTED.replace('{order}', 'asc');
        const response = await request.get(`${BASE_URL}${route}`);
        expect(response.status(), 'The ascending product sort request should succeed.').toBe(200);

        const products = await response.json() as Product[];
        const ids = products.map(product => product.id);
        expect(isSorted(ids, 'asc'), 'Product IDs should be in ascending order.').toBeTruthy();
    });

    test('GET - Products sorted descending @master @regression @api', async ({ request }) => {
        const route = Routes.GET_PRODUCTS_SORTED.replace('{order}', 'desc');
        const response = await request.get(`${BASE_URL}${route}`);
        expect(response.status(), 'The descending product sort request should succeed.').toBe(200);

        const products = await response.json() as Product[];
        const ids = products.map(product => product.id);
        expect(isSorted(ids, 'desc'), 'Product IDs should be in descending order.').toBeTruthy();
    });

    test('GET - All product categories @master @sanity @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_ALL_CATEGORIES}`);
        expect(response.status(), 'Product categories should be returned successfully.').toBe(200);

        const categories = await response.json();
        expect(Array.isArray(categories), 'The categories response should be an array.').toBeTruthy();
        expect(categories.length, 'The category list should not be empty.').toBeGreaterThan(0);
    });

    test('GET - Products by category @master @regression @api', async ({ request }) => {
        const category = 'electronics';
        const route = Routes.GET_PRODUCTS_BY_CATEGORY.replace('{category}', encodeURIComponent(category));
        const response = await request.get(`${BASE_URL}${route}`);
        expect(response.status(), 'The category product request should succeed.').toBe(200);

        const products = await response.json() as Product[];
        expect(Array.isArray(products), 'The category products response should be an array.').toBeTruthy();
        expect(products.length, 'The selected valid category should contain products.').toBeGreaterThan(0);
        for (const product of products) {
            expect(product.category, 'Every returned product should belong to the requested category.').toBe(category);
        }
    });

    // ---------------------------------------------------------
    // Products - POST / PUT / DELETE
    // ---------------------------------------------------------

    test('POST - Create product @master @regression @api', async ({ request }) => {
        const payload = productPayload();
        const response = await request.post(`${BASE_URL}${Routes.CREATE_PRODUCT}`, { data: payload });
        expect(response.status(), 'Product creation should return HTTP 201.').toBe(201);

        const created = await response.json() as Product;
        expect(created.id, 'The created product should have an ID.').toEqual(expect.any(Number));
        expect(created).toEqual(expect.objectContaining(payload));

        const deleteResponse = await request.delete(`${BASE_URL}${productRoute(Routes.DELETE_PRODUCT, created.id)}`);
        expect(deleteResponse.status(), 'The created test product should be cleaned up.').toBe(200);
    });

    test('PUT - Update product @master @regression @api', async ({ request }) => {
        const payload = productPayload();
        const route = productRoute(Routes.UPDATE_PRODUCT, PRODUCT_ID);
        const response = await request.put(`${BASE_URL}${route}`, { data: payload });
        expect(response.status(), 'Product update should return HTTP 200.').toBe(200);

        const updated = await response.json() as Product;
        expect(updated.id, 'The updated product ID should match the requested ID.').toBe(PRODUCT_ID);
        expect(updated).toEqual(expect.objectContaining(payload));
    });

    test('DELETE - Product @master @regression @api', async ({ request }) => {
        const response = await request.delete(`${BASE_URL}${productRoute(Routes.DELETE_PRODUCT, PRODUCT_ID)}`);
        expect(response.status(), 'Product deletion should return HTTP 200.').toBe(200);
        expect(await response.json(), 'The API should return a deletion response.').toBeTruthy();
    });

    // ---------------------------------------------------------
    // Users - GET
    // ---------------------------------------------------------

    test('GET - All users @master @sanity @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_ALL_USERS}`);
        expect(response.status(), 'All users should be returned successfully.').toBe(200);

        const users = await response.json() as User[];
        expect(Array.isArray(users), 'The users response should be an array.').toBeTruthy();
        expect(users.length, 'The user list should not be empty.').toBeGreaterThan(0);
    });

    test('GET - User by ID @master @sanity @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${userRoute(Routes.GET_USER_BY_ID, USER_ID)}`);
        expect(response.status(), 'The requested user should be returned.').toBe(200);

        const user = await response.json() as User;
        expect(user.id, 'The returned user ID should match the requested ID.').toBe(USER_ID);
    });

    test('GET - Users with limit @master @regression @api', async ({ request }) => {
        const route = Routes.GET_USERS_WITH_LIMIT.replace('{limit}', String(LIMIT));
        const response = await request.get(`${BASE_URL}${route}`);
        expect(response.status(), 'The limited users request should succeed.').toBe(200);

        const users = await response.json();
        expect(Array.isArray(users), 'The limited users response should be an array.').toBeTruthy();
        expect(users.length, 'The API should return exactly the requested number of users.').toBe(LIMIT);
    });

    test('GET - Users sorted ascending @master @regression @api', async ({ request }) => {
        const route = Routes.GET_USERS_SORTED.replace('{order}', 'asc');
        const response = await request.get(`${BASE_URL}${route}`);
        expect(response.status(), 'The ascending user sort request should succeed.').toBe(200);

        const users = await response.json() as User[];
        expect(isSorted(users.map(user => user.id), 'asc'), 'User IDs should be in ascending order.').toBeTruthy();
    });

    test('GET - Users sorted descending @master @regression @api', async ({ request }) => {
        const route = Routes.GET_USERS_SORTED.replace('{order}', 'desc');
        const response = await request.get(`${BASE_URL}${route}`);
        expect(response.status(), 'The descending user sort request should succeed.').toBe(200);

        const users = await response.json() as User[];
        expect(isSorted(users.map(user => user.id), 'desc'), 'User IDs should be in descending order.').toBeTruthy();
    });

    // ---------------------------------------------------------
    // Users - POST / PUT / DELETE
    // ---------------------------------------------------------

    test('POST - Create user @master @regression @api', async ({ request }) => {
        const payload = RandomDataUtil.generateUserPayload();
        const response = await request.post(`${BASE_URL}${Routes.CREATE_USER}`, { data: payload });
        expect(response.status(), 'User creation should return HTTP 201.').toBe(201);

        const created = await response.json() as User;
        expect(created.id, 'The created user should have an ID.').toEqual(expect.any(Number));
        expect(created, 'FakeStore returns the created user ID as its create response.')
            .toEqual({ id: expect.any(Number) });

        const deleteResponse = await request.delete(`${BASE_URL}${userRoute(Routes.DELETE_USER, created.id)}`);
        expect(deleteResponse.status(), 'The created test user should be cleaned up.').toBe(200);
    });

    test('PUT - Update user @master @regression @api', async ({ request }) => {
        const payload = { ...RandomDataUtil.generateUserUpdatePayload(), id: USER_ID };
        const route = userRoute(Routes.UPDATE_USER, USER_ID);
        const response = await request.put(`${BASE_URL}${route}`, { data: payload });
        expect(response.status(), 'User update should return HTTP 200.').toBe(200);

        const updated = await response.json() as User;
        expect(updated.id, 'The updated user ID should match the requested ID.').toBe(USER_ID);
        expect(updated).toEqual(expect.objectContaining(payload));
    });

    test('DELETE - User @master @regression @api', async ({ request }) => {
        const response = await request.delete(`${BASE_URL}${userRoute(Routes.DELETE_USER, USER_ID)}`);
        expect(response.status(), 'User deletion should return HTTP 200.').toBe(200);
        expect(await response.json(), 'The API should return a deletion response.').toBeTruthy();
    });

    // ---------------------------------------------------------
    // Carts - GET
    // ---------------------------------------------------------

    test('GET - All carts @master @sanity @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${Routes.GET_ALL_CARTS}`);
        expect(response.status(), 'All carts should be returned successfully.').toBe(200);

        const carts = await response.json() as Cart[];
        expect(Array.isArray(carts), 'The carts response should be an array.').toBeTruthy();
        expect(carts.length, 'The cart list should not be empty.').toBeGreaterThan(0);
    });

    test('GET - Cart by ID @master @sanity @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${cartRoute(Routes.GET_CART_BY_ID, CART_ID)}`);
        expect(response.status(), 'The requested cart should be returned.').toBe(200);

        const cart = await response.json() as Cart;
        expect(cart.id, 'The returned cart ID should match the requested ID.').toBe(CART_ID);
    });

    test('GET - Carts by date range @master @regression @api', async ({ request }) => {
        const route = Routes.GET_CARTS_BY_DATE_RANGE
            .replace('{startdate}', encodeURIComponent(START_DATE))
            .replace('{enddate}', encodeURIComponent(END_DATE));
        const response = await request.get(`${BASE_URL}${route}`);
        expect(response.status(), 'The cart date-range request should succeed.').toBe(200);

        const carts = await response.json() as Cart[];
        expect(Array.isArray(carts), 'The date-filtered carts response should be an array.').toBeTruthy();
        const startTime = Date.parse(START_DATE);
        const endTime = Date.parse(END_DATE);
        expect(Number.isNaN(startTime) || Number.isNaN(endTime), 'Configured cart dates must be valid dates.')
            .toBeFalsy();
        for (const cart of carts) {
            const cartTime = Date.parse(cart.date);
            expect(cartTime, 'Each returned cart should have a valid date.').not.toBeNaN();
            expect(cartTime, 'Returned cart dates should not be before the start date.').toBeGreaterThanOrEqual(startTime);
            expect(cartTime, 'Returned cart dates should not be after the end date.').toBeLessThanOrEqual(endTime);
        }
    });

    test('GET - Carts for a user @master @regression @api', async ({ request }) => {
        const route = Routes.GET_USER_CART.replace('{userId}', String(USER_ID));
        const response = await request.get(`${BASE_URL}${route}`);
        expect(response.status(), 'The selected user carts request should succeed.').toBe(200);

        const carts = await response.json() as Cart[];
        expect(Array.isArray(carts), 'The user carts response should be an array.').toBeTruthy();
        for (const cart of carts) {
            expect(cart.userId, 'Each returned cart should belong to the requested user.').toBe(USER_ID);
        }
    });

    test('GET - Carts with limit @master @regression @api', async ({ request }) => {
        const route = Routes.GET_CARTS_WITH_LIMIT.replace('{limit}', String(LIMIT));
        const response = await request.get(`${BASE_URL}${route}`);
        expect(response.status(), 'The limited carts request should succeed.').toBe(200);

        const carts = await response.json();
        expect(Array.isArray(carts), 'The limited carts response should be an array.').toBeTruthy();
        expect(carts.length, 'The API should return exactly the requested number of carts.').toBe(LIMIT);
    });

    test('GET - Carts sorted ascending @master @regression @api', async ({ request }) => {
        const route = Routes.GET_CARTS_SORTED.replace('{order}', 'asc');
        const response = await request.get(`${BASE_URL}${route}`);
        expect(response.status(), 'The ascending cart sort request should succeed.').toBe(200);

        const carts = await response.json() as Cart[];
        expect(isSorted(carts.map(cart => cart.id), 'asc'), 'Cart IDs should be in ascending order.').toBeTruthy();
    });

    test('GET - Carts sorted descending @master @regression @api', async ({ request }) => {
        const route = Routes.GET_CARTS_SORTED.replace('{order}', 'desc');
        const response = await request.get(`${BASE_URL}${route}`);
        expect(response.status(), 'The descending cart sort request should succeed.').toBe(200);

        const carts = await response.json() as Cart[];
        expect(isSorted(carts.map(cart => cart.id), 'desc'), 'Cart IDs should be in descending order.').toBeTruthy();
    });

    // ---------------------------------------------------------
    // Carts - POST / PUT / DELETE
    // ---------------------------------------------------------

    test('POST - Create cart @master @regression @api', async ({ request }) => {
        const payload = cartPayload();
        const response = await request.post(`${BASE_URL}${Routes.CREATE_CART}`, { data: payload });
        expect(response.status(), 'Cart creation should return HTTP 201.').toBe(201);

        const created = await response.json() as Cart;
        expect(created.id, 'The created cart should have an ID.').toEqual(expect.any(Number));
        expect(created.userId).toBe(payload.userId);
        expect(created.products).toEqual(payload.products);

        const deleteResponse = await request.delete(`${BASE_URL}${cartRoute(Routes.DELETE_CART, created.id)}`);
        expect(deleteResponse.status(), 'The created test cart should be cleaned up.').toBe(200);
    });

    test('PUT - Update cart @master @regression @api', async ({ request }) => {
        const payload = {
            ...cartPayload(),
            products: [{ productId: PRODUCT_ID, quantity: 2 }]
        };
        const route = cartRoute(Routes.UPDATE_CART, CART_ID);
        const response = await request.put(`${BASE_URL}${route}`, { data: payload });
        expect(response.status(), 'Cart update should return HTTP 200.').toBe(200);

        const updated = await response.json() as Cart;
        expect(updated.id, 'The updated cart ID should match the requested ID.').toBe(CART_ID);
        expect(updated.products, 'The updated cart should contain the requested product quantity.')
            .toEqual(payload.products);
    });

    test('DELETE - Cart @master @regression @api', async ({ request }) => {
        const response = await request.delete(`${BASE_URL}${cartRoute(Routes.DELETE_CART, CART_ID)}`);
        expect(response.status(), 'Cart deletion should return HTTP 200.').toBe(200);
        expect(await response.json(), 'The API should return a deletion response.').toBeTruthy();
    });

    // ---------------------------------------------------------
    // JSON Schema Validation
    // ---------------------------------------------------------

    test('SCHEMA - Product response @master @regression @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${productRoute(Routes.GET_PRODUCT_BY_ID, PRODUCT_ID)}`);
        expect(response.status(), 'The product response should be available for schema validation.').toBe(200);

        const schemaPath = path.resolve(__dirname, '../../api/schemas/product_api_schema.json');
        const validate = ajv.compile(DataProvider.readJson(schemaPath));
        const isValid = validate(await response.json());
        expect(isValid, `Product schema validation failed: ${JSON.stringify(validate.errors)}`).toBeTruthy();
    });

    test('SCHEMA - User response @master @regression @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${userRoute(Routes.GET_USER_BY_ID, USER_ID)}`);
        expect(response.status(), 'The user response should be available for schema validation.').toBe(200);

        const schemaPath = path.resolve(__dirname, '../../api/schemas/user_api_schema.json');
        const validate = ajv.compile(DataProvider.readJson(schemaPath));
        const isValid = validate(await response.json());
        expect(isValid, `User schema validation failed: ${JSON.stringify(validate.errors)}`).toBeTruthy();
    });

    test('SCHEMA - Cart response @master @regression @api', async ({ request }) => {
        const response = await request.get(`${BASE_URL}${cartRoute(Routes.GET_CART_BY_ID, CART_ID)}`);
        expect(response.status(), 'The cart response should be available for schema validation.').toBe(200);

        const schemaPath = path.resolve(__dirname, '../../api/schemas/cart_api_schema.json');
        const validate = ajv.compile(DataProvider.readJson(schemaPath));
        const isValid = validate(await response.json());
        expect(isValid, `Cart schema validation failed: ${JSON.stringify(validate.errors)}`).toBeTruthy();
    });

    // ---------------------------------------------------------
    // Sequential CRUD Workflows
    // ---------------------------------------------------------

    test.describe.serial('CRUD Workflows', () => {
        test('Product create, update, and delete workflow @master @regression @api', async ({ request }) => {
            const createPayload = productPayload();
            const createResponse = await request.post(`${BASE_URL}${Routes.CREATE_PRODUCT}`, { data: createPayload });
            expect(createResponse.status(), 'Product workflow create should return HTTP 201.').toBe(201);
            const created = await createResponse.json() as Product;
            expect(created.id, 'The created product should provide the ID for subsequent operations.')
                .toEqual(expect.any(Number));

            const updatePayload = productPayload();
            const updateResponse = await request.put(
                `${BASE_URL}${productRoute(Routes.UPDATE_PRODUCT, created.id)}`,
                { data: updatePayload }
            );
            expect(updateResponse.status(), 'Product workflow update should return HTTP 200.').toBe(200);
            const updated = await updateResponse.json() as Product;
            expect(updated.id).toBe(created.id);
            expect(updated).toEqual(expect.objectContaining(updatePayload));

            const deleteResponse = await request.delete(
                `${BASE_URL}${productRoute(Routes.DELETE_PRODUCT, created.id)}`
            );
            expect(deleteResponse.status(), 'Product workflow delete should return HTTP 200.').toBe(200);
        });

        test('User create, update, and delete workflow @master @regression @api', async ({ request }) => {
            const createPayload = RandomDataUtil.generateUserPayload();
            const createResponse = await request.post(`${BASE_URL}${Routes.CREATE_USER}`, { data: createPayload });
            expect(createResponse.status(), 'User workflow create should return HTTP 201.').toBe(201);
            const created = await createResponse.json() as User;
            expect(created.id, 'The created user should provide the ID for subsequent operations.')
                .toEqual(expect.any(Number));

            const updatePayload = { ...RandomDataUtil.generateUserUpdatePayload(), id: created.id };
            const updateResponse = await request.put(
                `${BASE_URL}${userRoute(Routes.UPDATE_USER, created.id)}`,
                { data: updatePayload }
            );
            expect(updateResponse.status(), 'User workflow update should return HTTP 200.').toBe(200);
            const updated = await updateResponse.json() as User;
            expect(updated.id).toBe(created.id);
            expect(updated).toEqual(expect.objectContaining(updatePayload));

            const deleteResponse = await request.delete(`${BASE_URL}${userRoute(Routes.DELETE_USER, created.id)}`);
            expect(deleteResponse.status(), 'User workflow delete should return HTTP 200.').toBe(200);
        });

        test('Cart create, update, and delete workflow @master @regression @api', async ({ request }) => {
            const createPayload = cartPayload();
            const createResponse = await request.post(`${BASE_URL}${Routes.CREATE_CART}`, { data: createPayload });
            expect(createResponse.status(), 'Cart workflow create should return HTTP 201.').toBe(201);
            const created = await createResponse.json() as Cart;
            expect(created.id, 'The created cart should provide the ID for subsequent operations.')
                .toEqual(expect.any(Number));
            expect(created.userId).toBe(createPayload.userId);
            expect(created.products).toEqual(createPayload.products);

            const updatePayload = {
                ...createPayload,
                products: [{ productId: PRODUCT_ID, quantity: createPayload.products[0].quantity + 1 }]
            };
            const updateResponse = await request.put(
                `${BASE_URL}${cartRoute(Routes.UPDATE_CART, created.id)}`,
                { data: updatePayload }
            );
            expect(updateResponse.status(), 'Cart workflow update should return HTTP 200.').toBe(200);
            const updated = await updateResponse.json() as Cart;
            expect(updated.id).toBe(created.id);
            expect(updated.products, 'The cart workflow should reflect the updated quantity.')
                .toEqual(updatePayload.products);

            const deleteResponse = await request.delete(`${BASE_URL}${cartRoute(Routes.DELETE_CART, created.id)}`);
            expect(deleteResponse.status(), 'Cart workflow delete should return HTTP 200.').toBe(200);
        });
    });
});
