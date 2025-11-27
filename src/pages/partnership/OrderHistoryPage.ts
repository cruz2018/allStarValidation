import { Locator, Page } from '@playwright/test';
import { PartnershipPage } from './PartnershipPage';

export class OrderHistoryPage extends PartnershipPage {
    protected textTitle: string = 'Histórico de pedidos';
    protected partialUrl: string = '/orders/history';
    private readonly orderInput: Locator;
    private readonly creationDateInput: Locator;
    private readonly expeditionDateInput: Locator;
    private readonly orderStatusInput: Locator;
    private readonly carrierInput: Locator;
    private readonly orderHistoryListHeader: Locator;

    constructor(page: Page) {
        super(page);
        this.orderInput = page.locator('//div[@class="input-group"]/input');
        this.creationDateInput = page.locator('(//div[contains(@class,"mx-datepicker-range")]/div/input)[1]');
        this.expeditionDateInput = page.locator('(//div[contains(@class,"mx-datepicker-range")]/div/input)[2]');
        this.orderStatusInput = page.locator('//div/select');
        this.carrierInput = page.locator('//div[@class="col-auto"]/div[contains(@class,"selection dropdown")]');
        this.orderHistoryListHeader = page.locator('//div[contains(@class,"row justify-content-center mt-4")]/div/div');
    }
}
