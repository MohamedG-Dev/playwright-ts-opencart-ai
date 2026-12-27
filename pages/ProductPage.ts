import { Page, Locator } from '@playwright/test';

export class ProductPage {
    private readonly page: Page;

    // Locators
    private readonly addToCartButton: Locator;
    private readonly quantityField: Locator;
    private readonly successMessage: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with CSS selectors
        this.addToCartButton = page.getByRole('button', { name: 'Add to Cart', exact: true });
        this.quantityField = page.getByRole('textbox', { name: 'Qty' });
        this.successMessage = page.locator('.alert-success');
    }

    /**
     * Opens a matching product from the current search results.
     * @param productName - Product to open
     */
    async openProduct(productName: string): Promise<void> {
        await this.page.getByRole('link', { name: productName, exact: true }).first().click();
    }

    /**
     * Checks whether search results are displayed for the expected product.
     * @param productName - Product searched for
     * @returns Promise<boolean> - true when the matching result is visible
     */
    async isSearchResultVisible(productName: string): Promise<boolean> {
        const resultsHeading = this.page.getByRole('heading', {
            name: 'Products meeting the search criteria',
            exact: true
        });
        const productResult = this.page.getByRole('heading', { name: productName, exact: true });
        return (await resultsHeading.isVisible()) && (await productResult.isVisible());
    }

    /**
     * Checks whether the product detail page is displayed.
     * @param productName - Expected product heading
     * @returns Promise<boolean> - true when the product heading is visible
     */
    async isProductPageExists(productName: string): Promise<boolean> {
        const productHeading = this.page.getByRole('heading', { name: productName });
        await productHeading.waitFor({ state: 'visible' });
        return productHeading.isVisible();
    }

    /**
     * Checks the displayed product price.
     * @param price - Expected formatted product price
     * @returns Promise<boolean> - true when the expected price is visible
     */
    async hasPrice(price: string): Promise<boolean> {
        return this.page.getByRole('heading', { name: price, exact: true }).isVisible();
    }

    /**
     * Adds the requested quantity of this product to the cart.
     * @param quantity - Quantity to add
     */
    async addToCart(quantity: string): Promise<void> {
        await this.quantityField.fill(quantity);
        await this.addToCartButton.click();
    }

    /**
     * Checks whether the add-to-cart confirmation is displayed.
     * @param productName - Product named in the confirmation
     * @returns Promise<boolean> - true when the confirmation is visible
     */
    async isAddedToCart(productName: string): Promise<boolean> {
        await this.successMessage.waitFor({ state: 'visible' });
        return (await this.successMessage.innerText()).includes(productName);
    }
}
