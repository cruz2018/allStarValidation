import { expect, Locator, Page } from '@playwright/test';
import { PartnershipPage } from './PartnershipPage';

export class PrepareOrderPage extends PartnershipPage {
    protected textTitle: string = 'Preparar pedidos';
    protected partialUrl: string = '/orders/prepare';

    readonly orderInput: Locator;
    readonly creationDateInput: Locator;
    readonly expeditionDateInput: Locator;
    readonly orderStatusInput: Locator;
    readonly carrierInput: Locator;
    readonly firstListedOrder: Locator;
    readonly prepareFirstListedOrder: Locator;

    readonly firstStepSignActive: Locator;
    readonly firstStepSignValid: Locator;
    readonly secondStepSignActive: Locator;
    readonly secondStepSignInactive: Locator;
    readonly secondStepSignValid: Locator;
    readonly thirdStepSignActive: Locator;
    readonly thirdStepSignInactive: Locator;

    readonly firstStepPackageAmount: Locator;
    readonly firstStepPackageAdd: Locator;
    readonly firstStepPackageRemove: Locator;
    readonly firstStepNextButton: Locator;
    readonly secondStepNextButton: Locator;
    readonly thirdStepLabelNotification: Locator;

    constructor(page: Page) {
        super(page);
        this.orderInput = page.locator('.input-group input');
        this.creationDateInput = page.locator('.mx-datepicker-range input').first();
        this.expeditionDateInput = page.locator('.mx-datepicker-range input').nth(1);
        this.orderStatusInput = page.locator('select');
        this.carrierInput = page.locator('.col-auto .selection.dropdown');
        this.firstListedOrder = page.locator('.order-box .order').first();
        this.prepareFirstListedOrder = page.locator('.order-box .options .fa-edit').first();

        this.firstStepSignActive = page.locator('.step-progress.--active').nth(0);
        this.firstStepSignValid = page.locator('.step-progress.--valid').nth(0);
        this.secondStepSignActive = page.locator('.step-progress.--active').nth(1);
        this.secondStepSignInactive = page.locator('.step-progress:not(.--active)').nth(1);
        this.secondStepSignValid = page.locator('.step-progress.--valid').nth(1);
        this.thirdStepSignActive = page.locator('.step-progress.--active').nth(2);
        this.thirdStepSignInactive = page.locator('.step-progress:not(.--active)').nth(2);

        this.firstStepPackageAmount = page.locator('.bulk-label.mx-2');
        this.firstStepPackageAdd = page.locator('.bulk-btn').nth(1);
        this.firstStepPackageRemove = page.locator('.bulk-btn').first();
        this.firstStepNextButton = page.locator('.prepare-buttons .button').first();
        this.secondStepNextButton = page.locator('.prepare-buttons .button').nth(1);
        this.thirdStepLabelNotification = page.getByRole('heading', { name: 'Etiquetas generadas' });
    }

    getPackageWeightInput(packageIndex: number): Locator {
        return this.page.locator('.col-3 input').nth(packageIndex - 1);
    }

    getOrderLabelGenerated(orderNumber: string): Locator {
        return this.page.locator(`.order:has-text("${orderNumber}") ~ div label.status i`);
    }

    async searchOrder(orderNumber: string) {
        await this.orderInput.fill(orderNumber);
        await expect(this.orderInput).toHaveValue(orderNumber);
    }

    async clickOnPrepareShipment() {
        await this.prepareFirstListedOrder.click();
    }

    async expectFirstStepCorrectlyDisplayed() {
        await expect(this.firstStepSignActive).toBeVisible();
        await expect(this.secondStepSignInactive).toBeVisible();
        await expect(this.thirdStepSignInactive).toBeVisible();
        await expect(this.firstStepPackageAmount).toBeVisible();
    }

    async setPackageAmount(amount: number) {
        const currentAmount = parseInt((await this.firstStepPackageAmount.textContent()) || '0');
        const diff = amount - currentAmount;

        for (let i = 0; i < diff; i++) {
            await this.firstStepPackageAdd.click();
        }

        await expect
            .poll(async () => {
                const updatedAmount = parseInt((await this.firstStepPackageAmount.textContent()) || '0');
                return updatedAmount;
            })
            .toBe(amount);
    }

    async setPackageWeight(index: number, weight: string) {
        const input = this.getPackageWeightInput(index);
        await input.fill(weight);
        await expect(input).toHaveValue(weight);
    }

    async goToSecondStep() {
        await this.firstStepNextButton.click();
    }

    async expectSecondStepCorrectlyDisplayed() {
        await expect(this.firstStepSignValid).toBeVisible();
        await expect(this.secondStepSignActive).toBeVisible();
        await expect(this.thirdStepSignInactive).toBeVisible();
    }

    async goToThirdStep() {
        await this.secondStepNextButton.click();
    }

    async expectLabelInThirdStepCorrectlyGenerated() {
        await expect(this.firstStepSignValid).toBeVisible();
        await expect(this.secondStepSignValid).toBeVisible();
        await expect(this.thirdStepSignActive).toBeVisible();
        await expect(this.thirdStepLabelNotification).toBeVisible();
    }

    async expectOrderHasItsLabelGenerated(orderNumber: string) {
        await expect(this.getOrderLabelGenerated(orderNumber)).toBeVisible();
    }
}
