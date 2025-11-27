import { defineConfig, devices } from '@playwright/test';
import * as os from 'node:os';
import { Status } from 'allure-js-commons';
import dotenv from 'dotenv';
import { TestConstants } from './src/utils/TestConstants';

// Configure all the Reporters
function addReporters() {
    const reporters: any[] = [];
    // Add the Timestamped Reporter
    reporters.push(['./src/reporters/TimestampedReporter.ts']);

    // Add the default HTML Playwright Reporter
    reporters.push(['html', { open: 'never' }]);

    if (process.env.REPORTER_XRAY === 'TRUE') {
        reporters.push(['./src/reporters/XrayReporter.ts']);
    }

    if (process.env.REPORTER_GOOGLE_CHAT === 'TRUE') {
        reporters.push(['./src/reporters/GoogleChatReporter.ts']);
    }

    if (process.env.REPORTER_JIRA === 'TRUE') {
        reporters.push(['./src/reporters/JiraReporter.ts']);
    }

    if (process.env.REPORTER_ALLURE === 'TRUE') {
        reporters.push([
            'allure-playwright',
            {
                resultsDir: 'allure-results',
                detail: false,
                suiteTitle: false,
                categories: [
                    {
                        name: 'Successful Tests',
                        matchedStatuses: [Status.PASSED],
                    },
                    {
                        name: 'Ignored Tests',
                        matchedStatuses: [Status.SKIPPED],
                    },
                    {
                        name: 'Failed Tests',
                        matchedStatuses: [Status.FAILED],
                    },
                    {
                        name: 'Outdated Tests',
                        matchedStatuses: [Status.BROKEN],
                    },
                ],
                environmentInfo: {
                    'OS Platform': `${os.platform()} ${os.arch()}`,
                    'OS Version': os.version(),
                    'Node Version': process.version,
                },
            },
        ]);
    }

    return reporters;
}

//REF: https://stackoverflow.com/questions/55406055/toggle-between-multiple-env-files-like-env-development-with-node-js
dotenv.config(); // Loads the default .env if exists
dotenv.config({ path: `.env.${TestConstants.CONFIG_ENVIRONMENT}` }); // loads the environment specific .env if any.

export default defineConfig({
    /* Set Timeout for Tests execution */
    timeout: 60000,
    /* Directory where all the tests are located */
    testDir: './tests',
    /* Run tests in files in parallel */
    fullyParallel: !process.env.LOCAL,
    /* Fail the build if you accidentally left test.only in the source code. */
    forbidOnly: true,
    /* Tests Retries */
    retries: 0,
    /* Workers amount is set to 1 only when test is not running locally */
    workers: process.env.LOCAL ? undefined : 1,
    /* Reporter to use. See https://playwright.dev/docs/test-reporters */
    reporter: addReporters(),
    /* Shared settings for all the projects */
    use: {
        /* Maximum time each action such as `click()` can take. */
        actionTimeout: 10000,
        /* Set Default Language SPANISH */
        locale: 'es-ES',
        /* Set tests run without open the browser */
        headless: true,
        /* Collect trace when retrying the failed test */
        trace: 'on-first-retry',
        /* Always record a video for each test */
        video: process.env.RECORD_VIDEO ? 'on' : 'off',
    },

    /* Configure projects for major browsers */
    projects: [
        {
            name: 'chromium',
            use: {
                ...devices['Desktop Chrome'],
                viewport: { width: 1920, height: 1080 },
            },
        },

        // {
        //   name: 'firefox',
        //   use: { ...devices['Desktop Firefox'] },
        // },
        //
        // {
        //   name: 'webkit',
        //   use: { ...devices['Desktop Safari'] },
        // },

        /* Test against mobile viewports. */
        // {
        //   name: 'Mobile Chrome',
        //   use: { ...devices['Pixel 5'] },
        // },
        // {
        //   name: 'Mobile Safari',
        //   use: { ...devices['iPhone 12'] },
        // },

        /* Test against branded browsers. */
        // {
        //   name: 'Microsoft Edge',
        //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
        // },
        // {
        //   name: 'Google Chrome',
        //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
        // },
    ],
});
