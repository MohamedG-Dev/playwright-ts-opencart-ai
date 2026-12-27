import { Locator, Page } from '@playwright/test';

export class CartPage {
    private readonly page: Page;

    // Locators
    private readonly cartHeading: Locator;
    private readonly totalRow: Locator;
    private readonly errorAlert: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.cartHeading = page.getByRole('heading', { name: /^Shopping Cart/ });
        this.totalRow = page.getByRole('row').filter({ hasText: 'Total:' });
        this.errorAlert = page.locator('.alert-danger');
    }

    /**
     * Checks whether the shopping cart page is displayed.
     * @returns Promise<boolean> - true when the cart heading is visible
     */
    async isCartPageExists(): Promise<boolean> {
        return this.cartHeading.isVisible();
    }

    /**
     * Checks whether the specified product is present in the cart.
     * @param productName - Expected product name
     * @returns Promise<boolean> - true when the product row is present
     */
    async containsProduct(productName: string): Promise<boolean> {
        return (await this.getProductRow(productName).count()) > 0;
    }

    /**
     * Reads the quantity displayed for the specified cart product.
     * @param productName - Product whose quantity should be read
     * @returns Promise<string> - Cart quantity
     */
    async getProductQuantity(productName: string): Promise<string> {
        return this.getProductRow(productName).getByRole('textbox').inputValue();
    }

    /**
     * Checks the unit price displayed for the specified cart product.
     * @param productName - Product whose price should be checked
     * @param expectedPrice - Expected formatted unit price
     * @returns Promise<boolean> - true when the expected unit price is shown
     */
    async hasProductPrice(productName: string, expectedPrice: string): Promise<boolean> {
        return (await this.getProductRow(productName).getByRole('cell').nth(4).innerText()) === expectedPrice;
    }

    /**
     * Reads the grand total from the cart summary.
     * @returns Promise<string> - Formatted cart total
     */
    async getCartTotal(): Promise<string> {
        return this.totalRow.getByRole('cell').last().innerText();
    }

    /**
     * Checks that no cart error alert is displayed.
     * @returns Promise<boolean> - true when there are no cart errors
     */
    async hasNoErrors(): Promise<boolean> {
        return (await this.errorAlert.count()) === 0;
    }

    private getProductRow(productName: string): Locator {
        return this.page.getByRole('row').filter({
            has: this.page.getByRole('link', { name: productName, exact: true })
        });
    }
}
