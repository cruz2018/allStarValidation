import { PartnershipPage } from '../../../src/pages/partnership/PartnershipPage';
import { expect, test } from '../../../src/utils/Fixtures';
import { TestConstants } from '../../../src/utils/TestConstants';

let pagesToNavigate: PartnershipPage[] = [];

test.beforeEach(async ({ preconditionsEach, orderHistoryPage, prepareOrderPage, supplierManagementPage }) => {
    // ------------- SET ENVIRONMENT FOR TESTS -------------
    await preconditionsEach.testOnlyRunInEnv();
    // -----------------------------------------------------
    // Configure all the Allure Report Information
    await preconditionsEach.allureReportIsReady('Partnership', {
        'User LDAP': `${TestConstants.LDAP_USER}`,
        Environment: `${TestConstants.CONFIG_ENVIRONMENT}`,
    });
    await preconditionsEach.userOnPreparedOrderPage();
    await preconditionsEach.userIsLogged();
    pagesToNavigate = [orderHistoryPage, prepareOrderPage, supplierManagementPage];
});

test('All menu options are accessible after login', async ({}) => {
    for (const page of pagesToNavigate) {
        const menuOption = page.getTitle();

        await test.step(`Select ${menuOption} and verify`, async () => {
            await page.navigateTo(menuOption);
            expect(await page.userOnPage()).toBeTruthy();
        });
    }
});
