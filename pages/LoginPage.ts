import { Page, Locator } from '@playwright/test';

export class LoginPage {
    private readonly page: Page;

    // Locators
    private readonly emailField: Locator;
    private readonly passwordField: Locator;
    private readonly loginButton: Locator;
    private readonly loginPageHeading: Locator;
    private readonly warningMessage: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.emailField = page.getByRole('textbox', { name: 'E-Mail Address' });
        this.passwordField = page.getByRole('textbox', { name: 'Password' });
        this.loginButton = page.getByRole('button', { name: 'Login', exact: true });
        this.loginPageHeading = page.getByRole('heading', { name: 'Returning Customer', exact: true });
        this.warningMessage = page.locator('.alert-danger');
    }

    /**
     * Checks whether the returning-customer login form is displayed.
     * @returns Promise<boolean> - true when the login form is visible
     */
    async isLoginPageExists(): Promise<boolean> {
        return this.loginPageHeading.isVisible();
    }

    /**
     * Logs in with the supplied customer credentials.
     * @param email - Registered customer email
     * @param password - Registered customer password
     */
    async login(email: string, password: string): Promise<void> {
        await this.emailField.fill(email);
        await this.passwordField.fill(password);
        await this.loginButton.click();
    }

    /**
     * Checks whether the login warning contains the expected message.
     * @param expectedMessage - Expected warning text
     * @returns Promise<boolean> - true when the warning is visible
     */
    async hasWarningMessage(expectedMessage: string): Promise<boolean> {
        await this.warningMessage.waitFor({ state: 'visible' });
        return (await this.warningMessage.innerText()).includes(expectedMessage);
    }

    /**
     * Checks whether a login failure warning is displayed.
     * @returns Promise<boolean> - true when the warning is visible
     */
    async hasWarning(): Promise<boolean> {
        await this.warningMessage.waitFor({ state: 'visible' });
        return this.warningMessage.isVisible();
    }
}
