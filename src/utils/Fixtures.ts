import { test as base } from '@playwright/test';
import { Preconditions } from '../pages/Preconditions';
import { OrderHistoryPage } from '../pages/partnership/OrderHistoryPage';
import { SupplierManagementPage } from '../pages/partnership/SupplierManagementPage';
import { PetStoreApi } from '../apis/petStore/PetStoreApi';
import { LDAPLoginPage } from '../pages/ldapAuthentication/LDAPLoginPage';
import { PrepareOrderPage } from '../pages/partnership/PrepareOrderPage';

export interface PageInstances {
    ldapLoginPage: LDAPLoginPage;
    orderHistoryPage: OrderHistoryPage;
    supplierManagementPage: SupplierManagementPage;
    prepareOrderPage: PrepareOrderPage;
}

export interface ServiceInstances {
    petStoreApi: PetStoreApi;
}

const services: ServiceInstances = {
    petStoreApi: new PetStoreApi(),
};

let pages: PageInstances;
const test = base.extend<
    PageInstances &
        ServiceInstances & {
            preconditionsEach: Preconditions;
            preconditionsAll: Preconditions;
        }
>({
    page: async ({ page }, use) => {
        await page.setViewportSize({ width: 1600, height: 900 });
        pages = {
            ldapLoginPage: new LDAPLoginPage(page),
            orderHistoryPage: new OrderHistoryPage(page),
            supplierManagementPage: new SupplierManagementPage(page),
            prepareOrderPage: new PrepareOrderPage(page),
        };
        await use(page);
    },
    ldapLoginPage: async ({}, use: (page: LDAPLoginPage) => Promise<void>) => {
        await use(pages.ldapLoginPage);
    },
    orderHistoryPage: async ({}, use: (page: OrderHistoryPage) => Promise<void>) => {
        await use(pages.orderHistoryPage);
    },
    supplierManagementPage: async ({}, use: (page: SupplierManagementPage) => Promise<void>) => {
        await use(pages.supplierManagementPage);
    },
    prepareOrderPage: async ({}, use: (page: PrepareOrderPage) => Promise<void>) => {
        await use(pages.prepareOrderPage);
    },
    // Services
    preconditionsEach: async ({ page }, use: (page: Preconditions) => Promise<void>, testInfo: { title: string }) => {
        const regex = new RegExp(`${process.env.JIRA_PROJECT_KEY}-\\d+`);
        const match = testInfo.title.match(regex);
        const idXray = match ? match[0] : undefined; // Ensure that it is not undefined
        await page.bringToFront();
        const preconditionsEach = new Preconditions(page, services, idXray, pages);
        await use(preconditionsEach);
    },
    preconditionsAll: async ({ browser }, use: (page: Preconditions) => Promise<void>) => {
        const page = await browser.newPage();
        await page.setViewportSize({ width: 1600, height: 900 });
        await page.bringToFront();
        const preconditionsAll = new Preconditions(page, services, 'All');

        try {
            await use(preconditionsAll);
        } finally {
            await page.close();
        }
    },
    petStoreApi: async ({}, use: (service: PetStoreApi) => Promise<void>) => {
        await use(services.petStoreApi);
    },
});

const VIDEO_CAPTURE_DELAY_MS = 3000;
test.afterEach(async () => {
    const recordVideo = process.env.RECORD_VIDEO?.toLowerCase() === 'true';
    if (recordVideo) {
        // Wait 3 seconds to capture final part of each video
        await new Promise((resolve) => setTimeout(resolve, VIDEO_CAPTURE_DELAY_MS));
    }
});

const expect = base.expect;

export { test, expect };
