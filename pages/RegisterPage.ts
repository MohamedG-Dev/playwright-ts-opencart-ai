import { Page, Locator } from '@playwright/test';

export type CustomerRegistrationData = {
    firstName: string;
    lastName: string;
    email: string;
    telephone: string;
    password: string;
};

export class RegisterPage {
    // Locators
    private readonly firstNameField: Locator;
    private readonly lastNameField: Locator;
    private readonly emailField: Locator;
    private readonly telephoneField: Locator;
    private readonly passwordField: Locator;
    private readonly passwordConfirmField: Locator;
    private readonly privacyPolicyCheckbox: Locator;
    private readonly continueButton: Locator;
    private readonly continueLink: Locator;
    private readonly registrationSuccessHeading: Locator;

    constructor(page: Page) {
        // Initialize locators with CSS selectors
        this.firstNameField = page.getByPlaceholder('First Name');
        this.lastNameField = page.getByPlaceholder('Last Name');
        this.emailField = page.getByPlaceholder('E-Mail');
        this.telephoneField = page.getByPlaceholder('Telephone');
        this.passwordField = page.getByPlaceholder('Password', { exact: true });
        this.passwordConfirmField = page.getByPlaceholder('Password Confirm');
        this.privacyPolicyCheckbox = page.getByRole('checkbox');
        this.continueButton = page.getByRole('button', { name: 'Continue', exact: true });
        this.continueLink = page.getByRole('link', { name: 'Continue', exact: true });
        this.registrationSuccessHeading = page.getByRole('heading', { name: 'Your Account Has Been Created!' });
    }

    /**
     * Completes the registration form and submits it.
     * @param customer - Dynamically generated customer details
     */
    async register(customer: CustomerRegistrationData): Promise<void> {
        await this.firstNameField.fill(customer.firstName);
        await this.lastNameField.fill(customer.lastName);
        await this.emailField.fill(customer.email);
        await this.telephoneField.fill(customer.telephone);
        await this.passwordField.fill(customer.password);
        await this.passwordConfirmField.fill(customer.password);
        await this.privacyPolicyCheckbox.check();
        await this.continueButton.click();
    }

    /**
     * Checks whether the customer registration form is displayed.
     * @returns Promise<boolean> - true when the registration form is visible
     */
    async isRegistrationPageExists(): Promise<boolean> {
        await this.firstNameField.waitFor({ state: 'visible' });
        return this.firstNameField.isVisible();
    }

    /**
     * Checks whether the successful-registration page is displayed.
     * @returns Promise<boolean> - true when registration succeeded
     */
    async isRegistrationSuccessful(): Promise<boolean> {
        return this.registrationSuccessHeading.isVisible();
    }

    /**
     * Continues from the registration confirmation to the customer account.
     */
    async continueToAccount(): Promise<void> {
        await this.continueLink.click();
    }
}
