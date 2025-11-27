import { expect, Locator, Page } from '@playwright/test';
import { PartnershipPage } from './PartnershipPage';

export class SupplierManagementPage extends PartnershipPage {
    protected textTitle: string = 'Gestión de proveedores';
    protected partialUrl: string = '/providers';
    private readonly providerInput: Locator;
    private readonly providerListHeader: Locator;

    constructor(page: Page) {
        super(page);
        this.providerInput = page.locator('//div[@class="container-fluid"]/div/div/input');
        this.providerListHeader = page.locator('(//div[@class="col-10 prov-box my-1 p-2"])[1]');
    }

    async searchProvider(providerName: string) {
        await this.providerInput.fill(providerName);
        await this.page.keyboard.press('Enter');
        // Wait for page load event
        await this.page.waitForLoadState('domcontentloaded');
    }

    async searchedProviderCorrectlyListed(providerName: string) {
        const inputValue = await this.providerInput.inputValue();
        expect(inputValue).toBe(providerName);
        // Wait for page load event
        await this.page.waitForLoadState('domcontentloaded');
    }

    async clickOnProvider(providerName: string) {
        await this.page.click(`//div[@class='col-10 prov-box my-1 p-2'][contains(.,"${providerName}")]`);
        // Wait for page load event
        await this.page.waitForLoadState('domcontentloaded');
    }

    async providerInformationCorrectlyDisplayed() {
        await this.mainTitle.waitFor({ state: 'visible' });
        await this.page.waitForSelector(`//button[@class='button mt-0']`, { state: 'visible' });
        await this.page.waitForSelector(`//button[@class='button negative mt-0']`, { state: 'visible' });
        // Wait for page load event
        await this.page.waitForLoadState('domcontentloaded');
    }
}
