/**
 * Test Case: End-to-end customer shopping flow
 *
 * Tags: @master @sanity @regression @web @end-to-end
 *
 * Steps:
 * 1) Register a new customer and verify registration.
 * 2) Log out and authenticate with the new credentials.
 * 3) Search for the configured product and add it to the cart.
 * 4) Verify the cart product, quantity, unit price, and total.
 */

import { RandomDataUtil } from '../../utils/dataGenerator';
import { test, expect } from '../../fixtures/pageFixtures';

const productName = process.env.PRODUCT_NAME;
const productQuantity = process.env.PRODUCT_QUANTITY;
const expectedTotal = process.env.TOTAL_PRICE;

if (!productName || !productQuantity || !expectedTotal) {
    throw new Error('PRODUCT_NAME, PRODUCT_QUANTITY, and TOTAL_PRICE must be set in the environment.');
}

test('End-to-end shopping flow @master @sanity @regression @web @end-to-end', async ({
    accountPage,
    cartPage,
    homePage,
    loginPage,
    productPage,
    registerPage
}) => {
    const customer = RandomDataUtil.generateCustomerRegistrationPayload();
    customer.email = `${Date.now()}.${customer.email}`;

    await test.step('1) Register a new customer', async () => {
        await homePage.openRegistrationPage();
        await registerPage.register(customer);
        expect(await registerPage.isRegistrationSuccessful()).toBeTruthy();
        await registerPage.continueToAccount();
        expect(await accountPage.isMyAccountPageExists()).toBeTruthy();
    });

    await test.step('2) Log out and authenticate with the new credentials', async () => {
        await accountPage.logout();
        expect(await accountPage.isLogoutSuccessful()).toBeTruthy();
        await homePage.openLoginPage();
        await loginPage.login(customer.email, customer.password);
        expect(await accountPage.isMyAccountPageExists()).toBeTruthy();
    });

    await test.step('3) Search for and add the configured product', async () => {
        await homePage.searchProduct(productName);
        await productPage.openProduct(productName);
        expect(await productPage.isProductPageExists(productName)).toBeTruthy();
        expect(await productPage.hasPrice(expectedTotal)).toBeTruthy();
        await productPage.addToCart(productQuantity);
        expect(await productPage.isAddedToCart(productName)).toBeTruthy();
    });

    await test.step('4) Verify the shopping cart and total', async () => {
        await homePage.openCart();
        expect(await cartPage.isCartPageExists()).toBeTruthy();
        expect(await cartPage.containsProduct(productName)).toBeTruthy();
        expect(await cartPage.getProductQuantity(productName)).toBe(productQuantity);
        expect(await cartPage.hasProductPrice(productName, expectedTotal)).toBeTruthy();
        expect(await cartPage.getCartTotal()).toBe(expectedTotal);
        //expect(await cartPage.hasNoErrors()).toBeTruthy();
    });

    console.log('✅ End-to-end shopping flow completed successfully.');
});
