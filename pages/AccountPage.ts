import { Page, Locator } from '@playwright/test';

export class AccountPage {
    private readonly page: Page;

    // Locators
    private readonly accountHeading: Locator;
    private readonly accountMenu: Locator;
    private readonly logoutLink: Locator;
    private readonly logoutHeading: Locator;
    private readonly continueLink: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.accountHeading = page.locator('#content').getByRole('heading', { name: 'My Account', exact: true });
        this.accountMenu = page.getByRole('link', { name: /My Account/ }).first();
        this.logoutLink = page.getByRole('link', { name: 'Logout', exact: true }).first();
        this.logoutHeading = page.getByRole('heading', { name: 'Account Logout', exact: true });
        this.continueLink = page.getByRole('link', { name: 'Continue', exact: true });
    }

    /**
     * Checks whether the customer account page is displayed.
     * @returns Promise<boolean> - true when the account page is visible
     */
    async isMyAccountPageExists(): Promise<boolean> {
        return this.accountHeading.isVisible();
    }

    /**
     * Logs the current customer out.
     */
    async logout(): Promise<void> {
        await this.accountMenu.click();
        await this.logoutLink.click();
    }

    /**
     * Checks whether the logout confirmation page is displayed.
     * @returns Promise<boolean> - true when logout succeeded
     */
    async isLogoutSuccessful(): Promise<boolean> {
        return this.logoutHeading.isVisible();
    }

    /**
     * Continues from the logout confirmation page.
     */
    async continueAfterLogout(): Promise<void> {
        await this.continueLink.click();
    }
}
