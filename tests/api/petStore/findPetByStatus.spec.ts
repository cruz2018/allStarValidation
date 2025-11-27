import { test } from '../../../src/utils/Fixtures';
import { TestContext } from '../../../src/utils/TestContext';
import { TestConstants } from '../../../src/utils/TestConstants';

const PET_STATUS: string = 'available';
test.beforeEach(async ({ preconditionsEach }) => {
    // ------------- SET ENVIRONMENT FOR TESTS -------------
    await preconditionsEach.testOnlyRunInEnv();
    // -----------------------------------------------------
    // Configure all the Allure Report Information
    await preconditionsEach.allureReportIsReady('Pet Store', { 'Pet Status': `${PET_STATUS}`, Environment: `${TestConstants.CONFIG_ENVIRONMENT}` });
});

test(`Find a pet by Status in Pet Store (Pet Status: ${PET_STATUS})`, { tag: ['@api', '@petStore', '@findPetByStatus'] }, async ({ petStoreApi }) => {
    await test.step('I execute the GET request to find a pet by Status', async () => {
        await petStoreApi.findPetByStatus(PET_STATUS);
    });

    await test.step(`Response to Pet found in Pet Store is correctly stored in memory`, async () => {
        if (!TestContext.getCustomParameter(`findPetByStatus_${process.pid}`)) throw new Error('Response to Pet found in Pet Store is null');
    });
});
