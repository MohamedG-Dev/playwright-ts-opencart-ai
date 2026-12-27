import { Page, Locator } from '@playwright/test';

export class HomePage {
    private readonly page: Page;

    // Locators
    private readonly accountMenu: Locator;
    private readonly registerLink: Locator;
    private readonly loginLink: Locator;
    private readonly searchField: Locator;
    private readonly cartLink: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.accountMenu = page.getByRole('link', { name: /My Account/ }).first();
        this.registerLink = page.locator('#top-links').getByRole('link', { name: 'Register', exact: true });
        this.loginLink = page.locator('#top-links').getByRole('link', { name: 'Login', exact: true });
        this.searchField = page.getByRole('textbox', { name: 'Search' });
        this.cartLink = page.getByRole('link', { name: /Shopping Cart/ }).first();
    }

    /**
     * Opens the account menu and navigates to registration.
     */
    async openRegistrationPage(): Promise<void> {
        await this.accountMenu.click();
        await this.registerLink.click();
    }

    /**
     * Opens the account menu and navigates to login.
     */
    async openLoginPage(): Promise<void> {
        await this.accountMenu.click();
        await this.loginLink.click();
    }

    /**
     * Searches the catalog for a product.
     * @param productName - Product name to search for
     */
    async searchProduct(productName: string): Promise<void> {
        await this.searchField.fill(productName);
        await this.searchField.press('Enter');
    }

    /**
     * Opens the shopping cart.
     */
    async openCart(): Promise<void> {
        await this.cartLink.click();
    }

    /**
     * Checks whether guest login and registration options are available.
     * @returns Promise<boolean> - true when the account menu offers guest options
     */
    async isGuestAccountOptionsVisible(): Promise<boolean> {
        await this.accountMenu.click();
        return (await this.loginLink.isVisible()) && (await this.registerLink.isVisible());
    }
}
