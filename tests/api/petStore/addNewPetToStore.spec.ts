import { test } from '../../../src/utils/Fixtures';
import { TestContext } from '../../../src/utils/TestContext';
import { TestConstants } from '../../../src/utils/TestConstants';

const PET_NAME: string = 'doggie';

test.beforeEach(async ({ preconditionsEach }) => {
    // ------------- SET ENVIRONMENT FOR TESTS -------------
    await preconditionsEach.testOnlyRunInEnv();
    // -----------------------------------------------------
    // Configure all the Allure Report Information
    await preconditionsEach.allureReportIsReady('Pet Store', { 'Pet Name': `${PET_NAME}`, Environment: `${TestConstants.CONFIG_ENVIRONMENT}` });
});

test(`Add a new pet to the Pet Store`, { tag: ['@api', '@petStore', '@AddNewPetToStore'] }, async ({ petStoreApi }) => {
    await test.step('I execute the POST request to Add a pet to the Pet Store', async () => {
        await petStoreApi.addNewPetToStore(PET_NAME);
    });

    await test.step(`Response to Pet added in Pet Store is correctly stored in memory`, async () => {
        if (!TestContext.getCustomParameter(`addNewPetToStore_${process.pid}`)) throw new Error('Response to pet added in Pet Store is null');
    });
});
