import { test as base } from '@playwright/test';
import dotenv from 'dotenv';
import { AccountPage } from '../pages/AccountPage';
import { AdminPage } from '../pages/AdminPage';
import { CartPage } from '../pages/CartPage';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { ProductPage } from '../pages/ProductPage';
import { RegisterPage } from '../pages/RegisterPage';

dotenv.config();

const APP_URL = process.env.WEB_APP_URL;
if (!APP_URL) {
    throw new Error('WEB_APP_URL must be set in the environment.');
}

type PageFixtures = {
    accountPage: AccountPage;
    adminPage: AdminPage;
    cartPage: CartPage;
    homePage: HomePage;
    loginPage: LoginPage;
    productPage: ProductPage;
    registerPage: RegisterPage;
};

export const test = base.extend<PageFixtures>({
    accountPage: async ({ page }, use) => {
        await use(new AccountPage(page));
    },
    adminPage: async ({ page }, use) => {
        await use(new AdminPage(page));
    },
    cartPage: async ({ page }, use) => {
        await use(new CartPage(page));
    },
    homePage: async ({ page }, use) => {
        await page.goto(APP_URL);
        await use(new HomePage(page));
    },
    loginPage: async ({ page }, use) => {
        await use(new LoginPage(page));
    },
    productPage: async ({ page }, use) => {
        await use(new ProductPage(page));
    },
    registerPage: async ({ page }, use) => {
        await use(new RegisterPage(page));
    }
});

test.afterEach(async ({ page, context }) => {
    if (!page.isClosed()) {
        await page.close();
    }
    await context.close();
});

export { expect } from '@playwright/test';
