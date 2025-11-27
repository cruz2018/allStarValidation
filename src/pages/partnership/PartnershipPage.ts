import { Locator, Page } from '@playwright/test';
import { BasePage } from '../BasePage';

/* This pages acts as Home page on the Order Application */
export abstract class PartnershipPage extends BasePage {
    private readonly hamburgerMenu: Locator;
    private readonly hamburgerMenuOption;
    protected readonly mainTitle: Locator;

    constructor(page: Page) {
        super(page);
        this.mainTitle = this.page.locator(`h5`);
        this.hamburgerMenu = page.locator('//span[@class="icon-menu-hamburger"]');
        this.hamburgerMenuOption = (menuOption: string) => page.locator(`//div[@id="navMenu"]/label[contains(text(),"${menuOption}")]`);
    }

    getTitle(): string {
        return this.textTitle;
    }

    // Method to navigate to base url or navigate using application menu
    async navigateTo(menuItem?: string) {
        try {
            const isUserOnPage = await this.userOnPage(false);

            // If the user is not on the page, navigate to the menu or initialize navigation
            if (!isUserOnPage) {
                if (menuItem) {
                    await this.selectMenuOption(menuItem);
                    // Wait for the page to load and title to be visible
                    await super.waitForTitleVisibility();
                } else {
                    await this.initNavigation();
                }
            }
        } catch (error) {
            // Handle specific errors (e.g., page loading issues)
            console.error('Error during navigation:', error);
            await super.initNavigation();
        }
    }

    async selectMenuOption(menuOption: string) {
        await this.hamburgerMenu.click();
        await this.hamburgerMenuOption(menuOption).waitFor({ state: 'visible' });
        await this.hamburgerMenuOption(menuOption).click();
        // Wait for page load event
        await this.page.waitForLoadState('domcontentloaded');
    }
}
