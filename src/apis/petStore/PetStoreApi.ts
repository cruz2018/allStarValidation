import { JsonReader } from '../../utils/JsonReader';
import { TestContext } from '../../utils/TestContext';
import { ApiService } from '../../utils/ApiService';
import { TestConstants } from '../../utils/TestConstants';

export class PetStoreApi {
    private apiService: ApiService;

    constructor() {
        const baseUrl = process.env.PET_STORE_API_URL;
        const version = process.env.PET_STORE_API_VERSION;

        if (!baseUrl || !version) {
            throw new Error('Missing base URL or API version configuration.');
        }

        this.apiService = new ApiService(`${baseUrl}/${version}`, {
            'Content-Type': 'application/json',
        });
    }

    public async findPetByStatus(petStatus: string) {
        const endpoint = process.env.PET_STORE_API_PATH_FIND_BY_STATUS!.replace('{STATUS}', petStatus);
        const responseData = await this.apiService.get(endpoint);

        this.logResponse(responseData);
        TestContext.addCustomParameter(`findPetByStatus_${process.pid}`, responseData);
    }

    public async addNewPetToStore(petName: string) {
        let requestNode = await JsonReader.getJsonNodeFromJsonFileInDeep('addNewPetToStore', `${TestConstants.PATH_JSON_FILES}petStore`);
        if (!requestNode) throw new Error('requestNode is null');

        requestNode = JsonReader.replaceValueByKey('{PET_NAME}', petName, requestNode);
        console.log('REQUEST JSON DATA: ', process.env.LOCAL ? JSON.stringify(requestNode) : '***');

        const responseData = await this.apiService.post(process.env.PET_STORE_API_PATH_ADD_NEW_PET!, requestNode);
        this.logResponse(responseData);
        TestContext.addCustomParameter(`addNewPetToStore_${process.pid}`, responseData);
    }

    public async updateExistingPet(petName: string) {
        let requestNode = await JsonReader.getJsonNodeFromJsonFileInDeep('updateExistingPet', `${TestConstants.PATH_JSON_FILES}petStore`);
        if (!requestNode) throw new Error('requestNode is null');

        requestNode = JsonReader.replaceValueByKey('{PET_NAME}', petName, requestNode);
        console.log('REQUEST JSON DATA: ', process.env.LOCAL ? JSON.stringify(requestNode) : '***');

        const responseData = await this.apiService.put(process.env.PET_STORE_API_PATH_UPDATE_PET!, requestNode);
        this.logResponse(responseData);
        TestContext.addCustomParameter(`updateExistingPet_${process.pid}`, responseData);
    }

    /* eslint-disable @typescript-eslint/no-explicit-any */
    private logResponse(responseData: any): void {
        console.log('-----------------------------');
        console.log('Response Body:', process.env.LOCAL ? JSON.stringify(responseData) : '***');
        console.log('-----------------------------');
    }
}
