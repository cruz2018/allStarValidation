import { Locator, Page } from '@playwright/test';

export abstract class BasePage {
    
    protected page: Page;
    protected abstract mainTitle: Locator;
    protected abstract textTitle: string;
    protected abstract partialUrl: string;

    constructor(page: Page) {
        this.page = page;
    }

    /**
     * Returns the base URL of the application.
     * This value is retrieved from the environment variable `WEB_URL`.
     *
     * @returns {string} The base URL as a string.
     */
    baseUrl(): string {
        return String(process.env.WEB_URL);
    }

    /**
     * Initializes navigation by visiting the application's base URL.
     * It logs the URL being accessed and navigates to it using Playwright's `page.goto()` method.
     * The method waits until the page is fully loaded and times out after 5 seconds if loading fails.
     *
     * @protected
     * @returns {Promise<void>} A promise that resolves when the navigation completes.
     */
    protected async initNavigation(): Promise<void> {
        const url = this.baseUrl();
        console.log(`Accessing to: ${url}`);
        await this.page.goto(url, {
            timeout: 5000, // Set timeout for navigation to 30 seconds
            waitUntil: 'load', // Wait until the page is fully loaded before moving forward
        });
    }

    /**
     * Navigates to a specific page or section of the application.
     * This is an abstract method that must be implemented by pages (usually using a HomePage),
     * allowing custom navigation logic based on the menu item or route.
     *
     * @abstract
     * @param {string} [menuItem] - Optional name of the menu item to navigate to.
     * @returns {Promise<void>} A promise that resolves when navigation is complete.
     */
    abstract navigateTo(menuItem?: string): Promise<void>;

    /**
     * Waits for the page to be fully loaded and for the main title element to become visible.
     * Ensures the page is in a stable state before performing further actions.
     *
     * @protected
     * @returns {Promise<void>} A promise that resolves once the page load state is 'load'
     * and the main title is visible in the DOM.
     */
    protected async waitForTitleVisibility(): Promise<void> {
        await Promise.all([this.page.waitForLoadState('load'), this.mainTitle.waitFor({ state: 'visible' })]);
    }

    /**
     * Checks if the user is currently on the expected page by verifying the URL.
     *
     * @param {boolean} [throwOnError=true] - If `true`, throws an error when the user is not on the expected page.
     *                                        If `false`, returns `false` instead of throwing an error.
     * @returns {Promise<boolean>} `true` if the user is on the expected page, otherwise `false` (if `throwOnError` is `false`).
     * @throws {Error} If `throwOnError` is `true` and the current URL does not match the expected URL.
     *
     * @example
     * // Using it as a precondition (throws an error if not on the expected page)
     * await this.userOnPage();
     *
     * @example
     * // Using it in a test (returns false instead of throwing an error)
     * const isUserOnPage = await this.userOnPage(false);
     * expect(isUserOnPage).toBeFalsy();
     */
    async userOnPage(throwOnError: boolean = true): Promise<boolean> {
        const currentUrl = decodeURIComponent(this.page.url());

        if (currentUrl.includes(this.partialUrl)) {
            return true;
        }
        const pageName = this.constructor.name;
        if (throwOnError) {
            throw new Error(`User is not on the ${pageName} page. Current URL: ${currentUrl}`);
        }
        return false; // Do not throw error, return false
    }
}
