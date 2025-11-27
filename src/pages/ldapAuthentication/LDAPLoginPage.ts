import { Locator, Page } from '@playwright/test';
import { TestConstants } from '../../utils/TestConstants';
import { BasePage } from '../BasePage';

export class LDAPLoginPage extends BasePage {
    protected mainTitle: Locator;
    protected textTitle: string = 'Bienvenido';
    protected partialUrl: string = '/as/authorization.oauth2';
    private readonly usernameMain: Locator;
    private readonly usernameAuth: Locator;
    private readonly passwordAuth: Locator;
    private readonly signOnButton: Locator;

    constructor(page: Page) {
        super(page);
        this.mainTitle = page.locator(`//h1[contains(., "${this.textTitle}")]`);
        this.usernameMain = page.locator('//input[@id="identifierInput"]');
        this.usernameAuth = page.locator('//input[@id="username"]');
        this.passwordAuth = page.locator('//input[@id="password"]');
        this.signOnButton = page.locator('//a[@class="btn btn-success ping-button normal allow"]');
    }

    async login() {
        await this.usernameMain.waitFor({ state: 'visible', timeout: 5000 });
        await this.usernameMain.pressSequentially(TestConstants.LDAP_USER, { delay: 100 });
        await this.signOnButton.click();
        // Wait 2 seconds to avoid page load problems
        await new Promise((resolve) => setTimeout(resolve, 3000));
        // If username is not disabled based on PingId version, it refills the username
        if(!await this.usernameAuth.isDisabled()){
            await this.usernameAuth.pressSequentially(TestConstants.LDAP_USER, { delay: 100 });
        }
        await this.passwordAuth.pressSequentially(TestConstants.LDAP_PASS, { delay: 100 });
        await this.signOnButton.click();
        await this.page.waitForTimeout(2000);
    }

    async isUserAuthenticated() {
        await this.page.waitForTimeout(3000);
        // Some pages needs a doble login to access
        do {
            await this.login();
        } while (await this.signOnButton.isVisible());
        // Wait for page load event
        await this.page.waitForLoadState('domcontentloaded');
    }

    navigateTo(): Promise<void> {
        throw new Error('This page is automatically redirected on application access');
    }
}
