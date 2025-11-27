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

test(`Update an existing pet in the Pet Store`, { tag: ['@api', '@petStore', '@AddNewPetToStore'] }, async ({ petStoreApi }) => {
    await test.step('I execute the PUT request to Update an existing pet in the Pet Store', async () => {
        await petStoreApi.updateExistingPet(PET_NAME);
    });

    await test.step(`Response to Update an existing Pet in Pet Store is correctly stored in memory`, async () => {
        if (!TestContext.getCustomParameter(`updateExistingPet_${process.pid}`)) throw new Error('Response to Update an existing pet in Pet Store is null');
    });
});
