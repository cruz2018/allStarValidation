import * as fs from 'fs';
import { parse } from 'json5';

export class JsonReader {
    constructor() {
        throw new Error('ERROR: JsonReader');
    }

    /**
     * Reads and parses a JSON file asynchronously.
     * @param filename - The name of the JSON file.
     * @param dirPath - The directory path where the JSON file is located.
     * @returns A promise that resolves to the parsed JSON data or null if an error occurs.
     */
    public static async getJsonNodeFromJsonFileInDeep(filename: string, dirPath: string): Promise<any> {
        try {
            const filePath = `${dirPath}/${filename}.json`;
            const fileContent = await fs.promises.readFile(filePath, 'utf-8');
            return parse(fileContent);
        } catch (error) {
            console.error(`Parsing json file: ${filename} - ${error}`);
            return null;
        }
    }

    /**
     * Finds a value by key in a JSON object.
     * @param key - The key to search for.
     * @param response - The JSON object to search in.
     * @returns The value associated with the key or undefined if the key is not found.
     */
    public static findValueByKey(key: string, response: any): any {
        if (typeof response !== 'object' || response === null) {
            return undefined;
        }

        if (Object.prototype.hasOwnProperty.call(response, key)) {
            return response[key];
        }

        for (const k in response) {
            if (Object.prototype.hasOwnProperty.call(response, k)) {
                const value = this.findValueByKey(key, response[k]);
                if (value !== undefined) {
                    return value;
                }
            }
        }
        return undefined;
    }

    /**
     * Replaces a value by key in a JSON object.
     * @param key - The key to replace.
     * @param valueToReplace - The value to replace with.
     * @param jsonNode - The JSON object to modify.
     * @returns The modified JSON object.
     */
    public static replaceValueByKey(key: string, valueToReplace: string, jsonNode: Record<string, any>): Record<string, any> {
        const tmpJsonNodeString = JSON.stringify(jsonNode).replace(new RegExp(key, 'g'), valueToReplace);
        try {
            jsonNode = JSON.parse(tmpJsonNodeString);
        } catch (error) {
            throw new Error(`Error parsing JSON: ${error}`);
        }
        return jsonNode;
    }
}
