import { test, expect } from '../../fixtures/pageFixtures';
import { RandomDataUtil } from '../../utils/dataGenerator';
import { DataProvider } from '../../utils/DataProvider';
import { AccountPage } from '../../pages/AccountPage';
import { HomePage } from '../../pages/HomePage';
import { RegisterPage } from '../../pages/RegisterPage';
import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

type LoginTestData = {
    testName?: string;
    TestName?: string;
    email: string;
    password: string;
    expected: 'success' | 'failure';
};

const productName = process.env.PRODUCT_NAME;
const productQuantity = process.env.PRODUCT_QUANTITY;
const loginDataPath = path.resolve(__dirname, '../../testdata/opencart_logindata.json');
const loginTestData = DataProvider.readJson(loginDataPath) as LoginTestData[];
const loginWarning = 'Warning: No match for E-Mail Address and/or Password.';

if (!productName || !productQuantity) {
    throw new Error('PRODUCT_NAME and PRODUCT_QUANTITY must be configured for the product tests.');
}
if (!Array.isArray(loginTestData) || loginTestData.length === 0) {
    throw new Error('The OpenCart login test data file must contain at least one test row.');
}
for (const [index, data] of loginTestData.entries()) {
    if (!data.expected || !['success', 'failure'].includes(data.expected)) {
        throw new Error(`Login data row ${index + 1} must set expected to success or failure.`);
    }
}

async function createCustomerForLoginFlow(
    homePage: HomePage,
    registerPage: RegisterPage,
    accountPage: AccountPage
): Promise<ReturnType<typeof RandomDataUtil.generateCustomerRegistrationPayload>> {
    const customer = RandomDataUtil.generateCustomerRegistrationPayload();
    customer.email = `${Date.now()}.${customer.email}`;

    await homePage.openRegistrationPage();
    await registerPage.register(customer);
    expect(await registerPage.isRegistrationSuccessful(),
        'The customer should be registered before testing valid login.').toBeTruthy();
    await registerPage.continueToAccount();
    expect(await accountPage.isMyAccountPageExists(),
        'The newly registered customer should be authenticated.').toBeTruthy();
    await accountPage.logout();
    expect(await accountPage.isLogoutSuccessful(),
        'The customer should be logged out before testing login.').toBeTruthy();
    await accountPage.continueAfterLogout();

    return customer;
}

test.describe('OpenCart Frontend Web Tests', () => {
    test('User registration @master @sanity @web', async ({
        accountPage,
        homePage,
        registerPage
    }) => {
        const customer = RandomDataUtil.generateCustomerRegistrationPayload();
        customer.email = `${Date.now()}.${customer.email}`;

        await test.step('Open and verify the registration page', async () => {
            await homePage.openRegistrationPage();
            expect(await registerPage.isRegistrationPageExists(),
                'The customer registration form should be displayed.').toBeTruthy();
        });

        await test.step('Register the unique customer and verify the confirmation', async () => {
            await registerPage.register(customer);
            expect(await registerPage.isRegistrationSuccessful(),
                'The account-created confirmation should be displayed.').toBeTruthy();
        });

        await test.step('Verify the new account is available in account navigation', async () => {
            await registerPage.continueToAccount();
            expect(await accountPage.isMyAccountPageExists(),
                'The newly registered customer should reach My Account.').toBeTruthy();
        });
    });

    test('Valid customer login @master @sanity @web', async ({
        accountPage,
        homePage,
        loginPage,
        registerPage
    }) => {
        const customer = await test.step('Prepare a valid customer account', async () =>
            createCustomerForLoginFlow(homePage, registerPage, accountPage));

        await test.step('Open and verify the login page', async () => {
            await homePage.openLoginPage();
            expect(await loginPage.isLoginPageExists(), 'The returning-customer login form should be visible.')
                .toBeTruthy();
        });

        await test.step('Authenticate with configured customer credentials', async () => {
            await loginPage.login(customer.email, customer.password);
            expect(await accountPage.isMyAccountPageExists(),
                'Valid customer credentials should open My Account.').toBeTruthy();
        });
    });

    test('Invalid customer login @master @sanity @web', async ({
        accountPage,
        homePage,
        loginPage
    }) => {
        await homePage.openLoginPage();
        expect(await loginPage.isLoginPageExists()).toBeTruthy();

        const email = RandomDataUtil.getEmail();
        const password = RandomDataUtil.getPassword();
        await loginPage.login(email, password);

        expect(await loginPage.hasWarningMessage(loginWarning),
            'The expected warning should be displayed for invalid credentials.').toBeTruthy();
        expect(await accountPage.isMyAccountPageExists(),
            'Invalid credentials must not authenticate a customer.').toBeFalsy();
    });

    test('Customer logout @master @sanity @web', async ({
        accountPage,
        homePage,
        loginPage,
        registerPage
    }) => {
        const customer = await test.step('Prepare a valid customer account', async () =>
            createCustomerForLoginFlow(homePage, registerPage, accountPage));

        await homePage.openLoginPage();
        await loginPage.login(customer.email, customer.password);
        expect(await accountPage.isMyAccountPageExists(),
            'The configured customer should be authenticated before logout.').toBeTruthy();

        await accountPage.logout();
        expect(await accountPage.isLogoutSuccessful(),
            'The account logout confirmation should be displayed.').toBeTruthy();

        await accountPage.continueAfterLogout();
        expect(await homePage.isGuestAccountOptionsVisible(),
            'A logged-out customer should see Login and Register options.').toBeTruthy();
    });

    test('Product search @master @sanity @web', async ({ homePage, productPage }) => {
        await homePage.searchProduct(productName);
        expect(await productPage.isSearchResultVisible(productName),
            'Search results should include the configured product.').toBeTruthy();
    });

    test('Add product to cart @master @sanity @web', async ({
        cartPage,
        homePage,
        productPage
    }) => {
        await homePage.searchProduct(productName);
        expect(await productPage.isSearchResultVisible(productName),
            'The configured product should appear in search results.').toBeTruthy();

        await productPage.openProduct(productName);
        expect(await productPage.isProductPageExists(productName),
            'The product details page should be displayed.').toBeTruthy();
        await productPage.addToCart(productQuantity);
        expect(await productPage.isAddedToCart(productName),
            'The product-added confirmation should be displayed.').toBeTruthy();

        await homePage.openCart();
        expect(await cartPage.isCartPageExists(),
            'The shopping cart page should be displayed.').toBeTruthy();
        expect(await cartPage.containsProduct(productName),
            'The selected product should be present in the cart.').toBeTruthy();
        expect(await cartPage.getProductQuantity(productName),
            'The cart quantity should match the requested quantity.').toBe(productQuantity);
    });

    for (const [index, data] of loginTestData.entries()) {
        const testName = data.testName || data.TestName || `Login data row ${index + 1}`;

        test(`${index + 1}) ${testName} @master @regression @datadriven @web`, async ({
            accountPage,
            homePage,
            loginPage,
            registerPage
        }) => {
            await homePage.openLoginPage();
            expect(await loginPage.isLoginPageExists(), 'The login page should be displayed.').toBeTruthy();

            await loginPage.login(
                typeof data.email === 'string' ? data.email.trim() : '',
                typeof data.password === 'string' ? data.password.trim() : ''
            );

            if (data.expected === 'success') {
                if (!(await accountPage.isMyAccountPageExists())) {
                    const customer = {
                        ...RandomDataUtil.generateCustomerRegistrationPayload(),
                        email: data.email.trim(),
                        password: data.password.trim()
                    };
                    await homePage.openRegistrationPage();
                    await registerPage.register(customer);
                    expect(await registerPage.isRegistrationSuccessful(),
                        'The valid-login dataset account must exist before login validation.').toBeTruthy();
                    await registerPage.continueToAccount();
                    expect(await accountPage.isMyAccountPageExists(),
                        'The valid-login dataset account should be authenticated after registration.').toBeTruthy();
                    await accountPage.logout();
                    await accountPage.continueAfterLogout();
                    await homePage.openLoginPage();
                    await loginPage.login(data.email.trim(), data.password.trim());
                }
                expect(await accountPage.isMyAccountPageExists(),
                    'The data row expects login to succeed.').toBeTruthy();
            } else {
                expect(await loginPage.hasWarning(),
                    'Invalid credentials should display an OpenCart login warning.').toBeTruthy();
                expect(await accountPage.isMyAccountPageExists(),
                    'A failed login must not open My Account.').toBeFalsy();
            }
        });
    }
});
