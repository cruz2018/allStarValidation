export class TestContext {
    private static customParameters: Map<string, unknown> = new Map();

    /**
     * Retrieves a custom parameter by key.
     * @param key - The key associated with the parameter.
     * @returns The stored value, or undefined if not found.
     */
    public static getCustomParameter(key: string): unknown | undefined {
        return this.customParameters.get(key);
    }

    /**
     * Stores a custom parameter under a specific key.
     * @param key - The key to associate with the parameter.
     * @param customParameter - The value to store.
     */
    public static addCustomParameter(key: string, customParameter: unknown): void {
        this.customParameters.set(key, customParameter);
    }
}
