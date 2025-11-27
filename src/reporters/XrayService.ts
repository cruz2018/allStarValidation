import { APIRequestContext, expect, request } from 'playwright/test';
import fs from 'fs';

const REQUIRED_ENV_VARS = [
    'XRAY_BASE_URL',
    'XRAY_IMPORT_ENDPOINT',
    'XRAY_TEST_EXECUTION_LABELS',
    'XRAY_TEST_EXECUTION_ISSUE_TYPE',
    'JIRA_PROJECT_ID',
    'JIRA_PROJECT_KEY',
    'JIRA_TEST_PLAN_KEY',
    'JIRA_TEST_ASSIGNEE',
    'APP_NAME',
    'BUCKET_URL',
    'GCP_PROJECT',
];
const ADEO_REQUIRED_ENV_VARS = ['JIRA_PERSONAL_TOKEN'];
const LMES_REQUIRED_ENV_VARS = ['XRAY_AUTH_ENDPOINT', 'QA_LMES_XRAY_CLIENT_ID', 'QA_LMES_XRAY_CLIENT_SECRET'];

/**
 * Validates that all required environment variables are set.
 * Throws an error if any required variable is missing.
 */
function validateEnvVars(envVars: string[]) {
    envVars.forEach((envVar) => {
        if (!process.env[envVar]) {
            throw new Error(`[${envVar}] environment variable is not defined. This is preventing sending the report to XRAY`);
        }
    });
}

/**
 * Retrieves an authentication token from the XRay API.
 * @param apiContext - The API request context.
 * @returns The authentication token.
 */
async function getAuthenticationToken(apiContext: APIRequestContext) {
    const authTokenResponse = await apiContext.post(process.env.XRAY_AUTH_ENDPOINT!, {
        data: {
            client_id: process.env.QA_LMES_XRAY_CLIENT_ID,
            client_secret: process.env.QA_LMES_XRAY_CLIENT_SECRET,
        },
        headers: {
            'Content-Type': 'application/json',
        },
    });

    expect(authTokenResponse.status()).toBe(200);
    return await authTokenResponse.json();
}

/**
 * Sends the XRay report to the XRay API.
 * Validates environment variables, retrieves authentication token, and uploads the report.
 */
export async function sendXrayReport() {
    validateEnvVars(REQUIRED_ENV_VARS);
    const baseURL = process.env.XRAY_BASE_URL!;
    const isAdeo = baseURL.toLowerCase().includes('adeo.com');
    validateEnvVars(isAdeo ? ADEO_REQUIRED_ENV_VARS : LMES_REQUIRED_ENV_VARS);

    const apiContext = await request.newContext({ baseURL });
    const authToken = isAdeo ? process.env.JIRA_PERSONAL_TOKEN! : await getAuthenticationToken(apiContext);
    const infoBuffer = fs.readFileSync('./reports/info.json');
    const resultsBuffer = fs.readFileSync('./reports/results.json');

    const multipart = {
        info: {
            name: 'info.json',
            mimeType: 'application/json',
            buffer: infoBuffer,
        },
        ...(isAdeo
            ? { result: { name: 'result.json', mimeType: 'application/json', buffer: resultsBuffer } }
            : { results: { name: 'result.json', mimeType: 'application/json', buffer: resultsBuffer } }),
    };

    const xrayResponse = await apiContext.post(process.env.XRAY_IMPORT_ENDPOINT!, {
        multipart: multipart,
        headers: {
            Authorization: `Bearer ${authToken}`,
        },
    });

    const status = xrayResponse.status();
    const responseText = await xrayResponse.text();
    if (status !== 200) {
        console.log(`Error uploading report to XRay: ${status} - ${responseText}`);
    }

    expect(status).toBe(200);
}
