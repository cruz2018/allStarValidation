import * as fs from 'fs';
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import { AdeoXrayInfo, LmesXrayInfo, XrayCommonFields, XrayResults } from './XrayTypes';
import { sendXrayReport } from './XrayService';
import { format } from 'date-fns/format';

/**
 * Custom reporter for XRay integration.
 */
export default class XrayReporter implements Reporter {
    private issueDescription: string | null = null;
    private executionResults: XrayResults | null = null;
    private executionInfo: XrayCommonFields | null = null;
    private isAdeo: boolean = false;
    private testSteps: string = '';

    /**
     * Initializes the reporter at the beginning of the test run.
     */
    onBegin() {
        this.issueDescription = `Playwright report at: [${process.env.GCP_PROJECT}_automated-results|${this.getReportURL()}]`;

        this.executionResults = {
            info: {
                summary: 'Execution of automated tests',
                description: this.issueDescription,
            },
            tests: [],
        };

        this.executionInfo = {
            project: {
                id: process.env.JIRA_PROJECT_ID!,
                key: process.env.JIRA_PROJECT_KEY!,
            },
            summary: 'Execution of automated tests',
            description: this.issueDescription,
            issuetype: {
                id: process.env.XRAY_TEST_EXECUTION_ISSUE_TYPE!,
            },
            labels: process.env.XRAY_TEST_EXECUTION_LABELS ? process.env.XRAY_TEST_EXECUTION_LABELS.split(',') : [],
        };

        this.isAdeo = process.env.XRAY_BASE_URL!.toLowerCase().includes('adeo.com');

        const dateString = this.formatDate(new Date());
        this.executionInfo.summary = `Execution of automated tests - ${dateString}`;
        this.executionResults.info.summary = `Execution of automated tests - ${dateString}`;
    }

    /**
     * Handles the end of each test, collecting results and evidences.
     * @param test - The test case.
     * @param result - The test result.
     */
    onTestEnd(test: TestCase, result: TestResult) {
        if (!this.executionResults) return;

        const idXray = this.extractXrayId(test.title);
        const status = this.transformResultStatus(result.status);
        const evidences = this.collectEvidences(result);
        const steps = result.steps
            .filter((step) => !step.title.includes('Before Hooks') && !step.title.includes('After Hooks'))
            .map((step) => ({
                status: this.transformResultStatus(step.error ? 'failed' : 'passed'),
                comment: `${step.error ? '🔴' : '🟢'} ${step.title} - ${step.duration}ms${step.error ? `\n${step.error.message}\n` : ''}`,
            }));
        const stepComments = steps.map((step) => step.comment).join('\n');

        if (idXray) {
            this.executionResults.tests.push({
                testKey: idXray,
                comment: stepComments,
                status: status,
                evidences: evidences,
                steps: steps,
            });
        } else {
            console.log(`XrayReporter: no Xray ID found for test '${test.title}'`);
        }

        this.buildTestSteps(test, result);
    }

    /**
     * Finalizes the reporter at the end of the test run, sending the report to XRay.
     */
    async onEnd() {
        if (!this.executionResults) return;

        if (this.executionResults.tests.length < 1) {
            console.error("No tests found. Did you name them with the jira issue in the beginning? For example 'ITLAKAA-123- Success login'");
            return;
        }

        this.writeJsonFiles();
        await sendXrayReport();
    }

    /**
     * Transforms the test result status to a format suitable for XRay.
     * @param status - The test result status.
     * @returns The transformed status.
     */
    private transformResultStatus(status: string): string {
        const statusMap: { [key: string]: string } = {
            pass: this.isAdeo ? 'PASS' : 'PASSED',
            passed: this.isAdeo ? 'PASS' : 'PASSED',
            failed: this.isAdeo ? 'FAIL' : 'FAILED',
            fail: this.isAdeo ? 'FAIL' : 'FAILED',
            timedOut: this.isAdeo ? 'ABORT' : 'ABORTED',
            skipped: this.isAdeo ? 'ABORT' : 'ABORTED',
            skip: this.isAdeo ? 'ABORT' : 'ABORTED',
            interrupted: this.isAdeo ? 'ABORT' : 'ABORTED',
            interrupt: this.isAdeo ? 'ABORT' : 'ABORTED',
        };
        return statusMap[status] || 'TODO';
    }

    /**
     * Formats a date to yyyy-MM-dd HH:mm:ss.
     * @param date - The date to format.
     * @returns The formatted date string.
     */
    private formatDate(date: Date): string {
        return format(date, 'yyyy-MM-dd HH:mm:ss');
    }

    /**
     * Collects evidences from the test result.
     * @param result - The test result.
     * @returns An array of evidences.
     */
    private collectEvidences(result: TestResult): { data: string; filename: string; contentType: string }[] {
        const evidences = [];

        if (result.error) {
            evidences.push(this.createEvidence(result.error.message || '', 'errorMessage.txt', 'text/plain'));
        }

        result.attachments.forEach((attachment) => {
            if (attachment.name === 'screenshot' && attachment.path) {
                const errorScreenshot = fs.readFileSync(attachment.path).toString('base64');
                evidences.push(this.createEvidence(errorScreenshot, 'screenshot.png', 'image/png'));
            }
        });

        if (this.testSteps.length > 0) {
            evidences.push(this.createEvidence(this.testSteps, 'testSteps.txt', 'text/plain'));
        }

        return evidences;
    }

    private createEvidence(data: string, filename: string, contentType: string) {
        return {
            data: Buffer.from(data).toString('base64'),
            filename: filename,
            contentType: contentType,
        };
    }

    /**
     * Builds test steps for the test evidences.
     * @param test - The test case.
     * @param result - The test result.
     */
    private buildTestSteps(test: TestCase, result: TestResult) {
        this.testSteps = `TEST TITLE: ${test.title}\n`;
        result.steps.forEach((step) => {
            this.testSteps += `\n# STEP: ${step.title}\n- duration: ${step.duration} ms\n`;
            if (step.error) {
                this.testSteps += `- error: \n------------------------\n${step.error.message}\n------------------------\n`;
            }
        });
    }

    /**
     * Writes execution results to JSON files.
     */
    private writeJsonFiles() {
        const jsonInfo: string = this.isAdeo ? this.getAdeoInfo() : this.getLMESInfo();
        const jsonResults = JSON.stringify(this.executionResults, null, 2);
        if (!fs.existsSync(`./reports`)) {
            fs.mkdirSync(`./reports`);
        }
        fs.writeFileSync(`./reports/info.json`, jsonInfo);
        fs.writeFileSync(`./reports/results.json`, jsonResults);
    }

    /**
     * Generates Adeo-specific information for the report.
     * @returns The Adeo-specific information as a JSON string.
     */
    private getAdeoInfo(): string {
        const data: AdeoXrayInfo = {
            fields: {
                project: this.executionInfo!.project,
                summary: this.executionInfo!.summary,
                description: this.executionInfo!.description,
                issuetype: this.executionInfo!.issuetype,
                labels: this.executionInfo!.labels,
                assignee: {
                    name: `${process.env.JIRA_TEST_ASSIGNEE}`,
                },
                customfield_10525: ['UAT1'],
                customfield_10527: [`${process.env.JIRA_TEST_PLAN_KEY}`],
            },
        };

        return JSON.stringify(data, null, 2);
    }

    /**
     * Generates LMES-specific information for the report.
     * @returns The LMES-specific information as a JSON string.
     */
    private getLMESInfo(): string {
        const data: LmesXrayInfo = {
            fields: {
                project: this.executionInfo!.project,
                summary: this.executionInfo!.summary,
                description: this.executionInfo!.description,
                issuetype: this.executionInfo!.issuetype,
                labels: this.executionInfo!.labels,
                assignee: {
                    id: `${process.env.JIRA_TEST_ASSIGNEE}`,
                },
            },
            xrayFields: {
                testPlanKey: process.env.JIRA_TEST_PLAN_KEY!,
            },
        };

        return JSON.stringify(data, null, 2);
    }

    /**
     * Constructs the report URL based on environment variables.
     * @returns The constructed report URL.
     */
    private getReportURL() {
        let extraDate: string | undefined = process.env.EXTRA_DATE;
        if (!extraDate) {
            console.log("EXTRA_DATE environment variable is not defined. This is OK if you're testing in local, but it is NOT OK if you're testing in CI/CD");
            extraDate = format(new Date(), 'yyyy-MM-dd_HH-mm-ss');
        }
        const project: string = process.env.GCP_PROJECT!;
        const appName: string = process.env.APP_NAME!;
        const bucketUrl: string = process.env.BUCKET_URL!;

        return `${bucketUrl}/${project}-qa-automated-results/${appName}/${extraDate}`;
    }

    private extractXrayId(title: string): string | null {
        const regex = new RegExp(`${process.env.JIRA_PROJECT_KEY!}-\\d+`);
        const match = title.match(regex);
        return match ? match[0] : null;
    }
}
