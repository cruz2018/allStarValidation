import * as allure from 'allure-js-commons';

import { Page } from '@playwright/test';
import { LDAPLoginPage } from './ldapAuthentication/LDAPLoginPage';
import { OrderHistoryPage } from './partnership/OrderHistoryPage';
import { SupplierManagementPage } from './partnership/SupplierManagementPage';
import { TestConstants } from '../utils/TestConstants';
import { PageInstances, ServiceInstances } from '../utils/Fixtures';
import { PrepareOrderPage } from './partnership/PrepareOrderPage';
import { PartnershipPage } from './partnership/PartnershipPage';

export class Preconditions {
    private page: Page;
    private testIdAttribute: string | undefined;
    private services: ServiceInstances;
    private pages: PageInstances;

    /**
     * Constructor that initializes the necessary dependencies for the preconditions.
     * @param page Instance of Playwright Page.
     * @param services
     * @param testIdAttribute
     */
    constructor(page: Page, services: ServiceInstances, testIdAttribute: string | undefined, pages?: PageInstances) {
        this.page = page;
        this.testIdAttribute = testIdAttribute;
        this.services = services;
        // Depending on whether it is called from the method BeforeAll or BeforeEach
        this.pages = pages || {
            ldapLoginPage: new LDAPLoginPage(this.page),
            orderHistoryPage: new OrderHistoryPage(this.page),
            supplierManagementPage: new SupplierManagementPage(this.page),
            prepareOrderPage: new PrepareOrderPage(this.page),
        };
    }

    /**
     * Constructs the message of the precondition depending on whether it was successful or unsuccessful from a text with the particularized failure.
     * @param preconditionNum
     * @param error specific error message.
     * @param ok boolean if true, consider precondition as OK, else, precondition as KO
     * @param message
     */
    private async preconditionMessage(preconditionNum: string, ok: boolean, message?: string, error?: unknown): Promise<string> {
        const preconditionStatus = `Precond(${process.env.JIRA_PROJECT_KEY}-${preconditionNum}) ${ok ? '✅' : '❌'}`;

        // Determine the message
        let textMessage = '';
        if (message && error instanceof Error && error.message) {
            textMessage = `${message} : ${error.message}`;
        } else {
            textMessage = message || (error instanceof Error ? error.message : '');
        }
        const finalMessage = `Test: ${this.testIdAttribute} - ${preconditionStatus} : ${textMessage}`;

        console.log(finalMessage);

        // Throw error if not ok
        if (!ok) {
            throw new Error(finalMessage);
        }

        return finalMessage;
    }

    /**
     * [TICKET-ID] - [PRODUCT NAME] - [MODULE/AREA] - Global Configuration
     * Sets the testing environment for this execution (defaults to NODE_ENV if none is passed).
     * Logs the configured environment as part of the test preconditions.
     *
     * @param env - Optional string to manually override the target environment.
     *
     * Example (future usage):
     */
    async testOnlyRunInEnv(env?: string) {
        const preconditionNum = 'XXX';
        try {
            TestConstants.CONFIG_ENVIRONMENT = env || `${process.env.NODE_ENV}`;
            await this.preconditionMessage(preconditionNum, true, `Test environment set to: ${TestConstants.CONFIG_ENVIRONMENT}`);
        } catch (error) {
            await this.preconditionMessage(preconditionNum, false, `Failed to set test environment.`, error);
        }
    }

    /**
     * [TICKET-ID] - [PRODUCT NAME] - [MODULE/AREA] - Allure Metadata Enrichment
     * Adds contextual information to the Allure report: feature name, user LDAP, and environment.
     * Helps to identify the execution context and user identity during test analysis.
     *
     * @param feature - Name of the feature being tested (shown in Allure).
     * @param parameters - Custom key-value parameters to tag in the report.
     */
    async allureReportIsReady(feature: string, parameters: Record<string, string>) {
        const preconditionNum = 'XXX';
        try {
            await allure.feature(feature);
            for (const [key, value] of Object.entries(parameters)) {
                await allure.parameter(key, value);
            }

            await this.preconditionMessage(preconditionNum, true, `📝 Allure report enriched for: ${feature}`);
        } catch (error) {
            await this.preconditionMessage(preconditionNum, false, `📝 Failed to enrich Allure report for: ${feature}`, error);
        }
    }

    /**
     * [TICKET-ID] - [PRODUCT NAME] - [MODULE/AREA] - User is on the login page
     * Checks if the user is on the home page, if not redirects to this one.
     */
    async userOnLDAPLoginPage(): Promise<void> {
        const preconditionNum = 'XXX';
        try {
            await this.pages.ldapLoginPage.userOnPage();
            await this.preconditionMessage(preconditionNum, true, 'User currently on the login page');
        } catch (error) {
            await this.preconditionMessage(preconditionNum, false, 'User is not on the login page', error);
        }
    }

    /**
     * [TICKET-ID] - [PRODUCT NAME] - [MODULE/AREA] - User is on Prepared Order page
     * Checks if the user is on the Prepared Order page, if not redirects to this one.
     */
    async userOnPreparedOrderPage() {
        const preconditionNum = 'XXX';
        try {
            if (!(await this.pages.prepareOrderPage.userOnPage(false))) await this.pages.prepareOrderPage.navigateTo();
            await this.preconditionMessage(preconditionNum, true, 'User currently on the Prepared Order page');
        } catch (error) {
            await this.preconditionMessage(preconditionNum, false, 'User is not on the Prepared Order page', error);
        }
    }

    /**
     * [TICKET-ID] - [PRODUCT NAME] - [MODULE/AREA] - The user is logged into the application
     * Checks if a user has logged into the application. if not logged in.
     */
    async userIsLogged() {
        const preconditionNum = 'XXX';
        try {
            await this.pages.ldapLoginPage.isUserAuthenticated();
            await this.preconditionMessage(preconditionNum, true, `User ${TestConstants.LDAP_USER} authenticated.`);
        } catch (error) {
            await this.preconditionMessage(preconditionNum, false, `User ${TestConstants.LDAP_USER} authentication failed`, error);
        }
    }

    /**
     * [TICKET-ID] - [PRODUCT NAME] - [MODULE/AREA] - Exists page with the title
     * Checks if exists a previously initiated pages with the title.
     */
    async existsPageByTitle(title: string): Promise<PartnershipPage | undefined> {
        const preconditionNum = 'XXX';

        try {
            const page = Object.values(this.pages).find((page) => page.textTitle === title);

            if (page) {
                await this.preconditionMessage(preconditionNum, true, `Page found with title "${title}`);
                return page;
            } else {
                throw new Error(`No page found with title "${title}"`);
            }
        } catch (error) {
            await this.preconditionMessage(preconditionNum, false, undefined, error);
        }
    }
}
