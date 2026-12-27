import { Locator, Page } from '@playwright/test';

export class AdminPage {
    private readonly page: Page;

    // Locators
    private readonly usernameField: Locator;
    private readonly passwordField: Locator;
    private readonly loginButton: Locator;
    private readonly customersMenu: Locator;
    private readonly customersLink: Locator;
    private readonly emailFilter: Locator;
    private readonly filterButton: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.usernameField = page.getByRole('textbox', { name: 'Username' });
        this.passwordField = page.getByRole('textbox', { name: 'Password' });
        this.loginButton = page.getByRole('button', { name: /Login/ });
        this.customersMenu = page.getByRole('link', { name: /Customers/ }).first();
        this.customersLink = page.getByRole('link', { name: /Customers/ }).last();
        this.emailFilter = page.locator('#input-email');
        this.filterButton = page.locator('#button-filter');
    }

    /**
     * Opens the admin sign-in page and authenticates the administrator.
     * @param adminUrl - OpenCart administration URL
     * @param username - Configured administrator username
     * @param password - Configured administrator password
     */
    async login(adminUrl: string, username: string, password: string): Promise<void> {
        await this.page.goto(adminUrl);
        await this.usernameField.fill(username);
        await this.passwordField.fill(password);
        await this.loginButton.click();
    }

    /**
     * Checks whether the admin dashboard is displayed.
     * @returns Promise<boolean> - true when the dashboard is visible
     */
    async isDashboardVisible(): Promise<boolean> {
        return this.page.getByRole('heading', { name: 'Dashboard', exact: true }).isVisible();
    }

    /**
     * Opens the customer list from the admin navigation.
     */
    async openCustomers(): Promise<void> {
        await this.customersMenu.click();
        await this.customersLink.click();
    }

    /**
     * Filters the customer list by email.
     * @param email - Email address to find
     */
    async searchCustomerByEmail(email: string): Promise<void> {
        await this.emailFilter.fill(email);
        await this.filterButton.click();
    }

    /**
     * Checks whether a customer with the supplied email is in the result table.
     * @param email - Email address to find
     * @returns Promise<boolean> - true when a matching customer row is visible
     */
    async isCustomerVisible(email: string): Promise<boolean> {
        return this.customerRow(email).isVisible();
    }

    /**
     * Checks the displayed customer name and status.
     * @param email - Customer email used to find the result row
     * @param firstName - Expected first name
     * @param lastName - Expected last name
     * @returns Promise<boolean> - true when the row contains matching details
     */
    async hasCustomerDetails(email: string, firstName: string, lastName: string): Promise<boolean> {
        const rowText = await this.customerRow(email).innerText();
        return rowText.includes(firstName) && rowText.includes(lastName) && /\bEnabled\b/i.test(rowText);
    }

    private customerRow(email: string): Locator {
        return this.page.getByRole('row').filter({ hasText: email });
    }
}
