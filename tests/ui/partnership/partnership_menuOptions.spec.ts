import { PartnershipPage } from '../../../src/pages/partnership/PartnershipPage';
import { expect, test } from '../../../src/utils/Fixtures';
import { TestConstants } from '../../../src/utils/TestConstants';

test.beforeEach(async ({ preconditionsEach }) => {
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
});

test.describe.parallel('Menu options navigate correctly in Partnership Page', { tag: ['@ui', '@partnership', '@smoke'] }, () => {
    const menuOptions = ['Preparar pedidos', 'Histórico de pedidos', 'Gestión de proveedores'];

    for (const menuOption of menuOptions) {
        let pageToTest: PartnershipPage | undefined;

        test.beforeEach(async ({ preconditionsEach }) => {
            pageToTest = await preconditionsEach.existsPageByTitle(menuOption);
        });

        test(`Different menu options are correctly working in Partnership Page (Menu Option: ${menuOption})`, async ({}) => {
            await test.step(`Select ${menuOption}`, async () => {
                await pageToTest!.selectMenuOption(menuOption);
                expect(await pageToTest!.userOnPage()).toBeTruthy();
            });
        });
    }
});
