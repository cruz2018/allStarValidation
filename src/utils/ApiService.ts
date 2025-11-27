import axios, { AxiosRequestConfig } from 'axios';
import { Socket } from 'net';

type AuthOptions = { type: 'basic'; username: string; password: string } | { type: 'bearer'; token: string } | { type: 'none' };

/**
 * ApiService class to handle HTTP requests with connectivity checks.
 */
export class ApiService {
    private readonly baseUrl: string;
    private readonly headers: Record<string, string>;
    private readonly timeout: number;

    /**
     * Constructs an instance of ApiService.
     * @param baseUrl - The base URL for the API.
     * @param headers - Optional headers to include in the requests.
     * @param timeout - Optional timeout for the requests in milliseconds.
     * @param auth - Optional authentication configuration.
     */
    constructor(baseUrl: string, headers: Record<string, string> = {}, timeout: number = 5000, auth: AuthOptions = { type: 'none' }) {
        this.baseUrl = baseUrl;
        this.timeout = timeout;
        this.headers = {
            ...headers,
            ...this.buildAuthHeader(auth),
        };
    }

    private buildAuthHeader(auth: AuthOptions): Record<string, string> {
        switch (auth.type) {
            case 'basic': {
                const encoded = Buffer.from(`${auth.username}:${auth.password}`).toString('base64');
                return { Authorization: `Basic ${encoded}` };
            }
            case 'bearer':
                return { Authorization: `Bearer ${auth.token}` };
            default:
                return {};
        }
    }

    /**
     * Gets the request configuration.
     * @returns The Axios request configuration.
     */
    private getRequestConfig(): AxiosRequestConfig {
        return {
            headers: this.headers,
            timeout: this.timeout,
        };
    }

    /**
     * Checks connectivity to the base URL using a socket connection.
     * @returns A promise that resolves to true if connectivity is successful, otherwise false.
     */
    private async checkSocketConnectivity(): Promise<boolean> {
        return new Promise((resolve) => {
            const url = new URL(this.baseUrl);
            const socket = new Socket();
            const timeout = this.timeout;

            socket.setTimeout(timeout);
            socket.on('connect', () => {
                socket.destroy();
                resolve(true);
            });
            socket.on('error', () => {
                resolve(false);
            });
            socket.on('timeout', () => {
                socket.destroy();
                resolve(false);
            });

            socket.connect(url.port ? parseInt(url.port) : url.protocol === 'https:' ? 443 : 80, url.hostname);
        });
    }

    /**
     * Sends a GET request to the specified endpoint.
     * @param endpoint - The API endpoint.
     * @returns A promise that resolves to the response data.
     * @throws An error if the request fails or there is no connectivity.
     */
    public async get(endpoint: string): Promise<any> {
        if (!(await this.checkSocketConnectivity())) {
            throw new Error('No connectivity to the base URL.');
        }
        try {
            const response = await axios.get(`${this.baseUrl}${endpoint}`, this.getRequestConfig());
            return response.data;
        } catch (error) {
            this.handleError(error);
        }
    }

    /**
     * Sends a POST request to the specified endpoint with the provided JSON body.
     * @param endpoint - The API endpoint.
     * @param jsonBody - The JSON body to send in the request.
     * @returns A promise that resolves to the response data.
     * @throws An error if the request fails or there is no connectivity.
     */
    public async post(endpoint: string, jsonBody: any): Promise<any> {
        if (!(await this.checkSocketConnectivity())) {
            throw new Error('No connectivity to the base URL.');
        }
        try {
            const response = await axios.post(`${this.baseUrl}${endpoint}`, jsonBody, this.getRequestConfig());
            return response.data;
        } catch (error) {
            this.handleError(error);
        }
    }

    /**
     * Sends a PUT request to the specified endpoint with the provided JSON body.
     * @param endpoint - The API endpoint.
     * @param jsonBody - The JSON body to send in the request.
     * @returns A promise that resolves to the response data.
     * @throws An error if the request fails or there is no connectivity.
     */
    public async put(endpoint: string, jsonBody: any): Promise<any> {
        if (!(await this.checkSocketConnectivity())) {
            throw new Error('No connectivity to the base URL.');
        }
        try {
            const response = await axios.put(`${this.baseUrl}${endpoint}`, jsonBody, this.getRequestConfig());
            return response.data;
        } catch (error) {
            this.handleError(error);
        }
    }

    /**
     * Sends a DELETE request to the specified endpoint.
     * @param endpoint - The API endpoint.
     * @returns A promise that resolves to the response data.
     * @throws An error if the request fails or there is no connectivity.
     */
    public async delete(endpoint: string): Promise<any> {
        if (!(await this.checkSocketConnectivity())) {
            throw new Error('No connectivity to the base URL.');
        }
        try {
            const response = await axios.delete(`${this.baseUrl}${endpoint}`, this.getRequestConfig());
            return response.data;
        } catch (error) {
            this.handleError(error);
        }
    }

    /**
     * Handles errors from HTTP requests.
     * @param error - The error object.
     * @throws An error with a descriptive message.
     */
    private handleError(error: any): void {
        if (error.response) {
            console.error(`Error: Received status code ${error.response.status}`);
            console.error('Response Body:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.error('Error:', error.message);
        }
        throw new Error(`Request failed: ${error.message}`);
    }
}
