import type { FullConfig, Reporter, Suite, TestCase, TestResult } from '@playwright/test/reporter';
import chalk from 'chalk';

/**
 * Custom reporter that logs test results with timestamps.
 */
class TimestampedReporter implements Reporter {
    private passedTests: string[] = [];
    private failedTests: string[] = [];
    private timedOutTests: string[] = [];
    private interruptedTests: string[] = [];

    /**
     * Called at the beginning of the test run.
     * @param config - The full configuration object.
     * @param suite - The root suite containing all tests.
     */
    onBegin(config: FullConfig, suite: Suite) {
        console.log(`------------------------------------------------------------`);
        console.log(`[${this.getCurrentTimestamp()}] Starting the run with ${suite.allTests().length} tests`);
        console.log(`------------------------------------------------------------`);
    }

    /**
     * Called when a test begins.
     * @param test - The test case that is starting.
     */
    onTestBegin(test: TestCase) {
        console.log(`[${this.getCurrentTimestamp()}] Starting test: ${test.title}`);
    }

    /**
     * Handles standard output logs and prints precondition messages if present.
     *
     * This method is called whenever there is output to the standard output stream.
     * It checks if the output contains the keyword 'Precond' and, if so, logs the
     * message with a timestamp.
     *
     * @param chunk - The chunk of data from the standard output stream.
     */
    onStdOut(chunk: { toString: () => string }) {
        const output = chunk.toString();
        // Precondition messages
        if (output.includes('Precond')) {
            console.log(`[${this.getCurrentTimestamp()}] ${output.replace('\n', '')}`);
        }
    }

    /**
     * Called when a test ends.
     * @param test - The test case that has ended.
     * @param result - The result of the test case.
     */
    onTestEnd(test: TestCase, result: TestResult) {
        const status = result.status.toUpperCase();
        switch (result.status) {
            case 'passed':
                this.passedTests.push(test.title);
                this.logTestResult(test.title, status, chalk.green);
                break;
            case 'failed':
                this.failedTests.push(test.title);
                this.logTestResult(test.title, status, chalk.red);
                break;
            case 'timedOut':
                this.timedOutTests.push(test.title);
                this.logTestResult(test.title, status, chalk.yellow);
                break;
            case 'interrupted':
                this.interruptedTests.push(test.title);
                this.logTestResult(test.title, status, chalk.gray);
                break;
        }
    }

    /**
     * Called at the end of the test run.
     */
    onEnd() {
        console.log(`[${this.getCurrentTimestamp()}] Finished all the tests run.`);
        this.logSummary(`Tests Passed: ${this.passedTests.length}`, this.passedTests, chalk.green);
        this.logSummary(`Tests Failed: ${this.failedTests.length}`, this.failedTests, chalk.red);
        this.logSummary(`Tests Timed Out: ${this.timedOutTests.length}`, this.timedOutTests, chalk.yellow);
        this.logSummary(`Tests Interrupted: ${this.interruptedTests.length}`, this.interruptedTests, chalk.gray);
    }

    /**
     * Logs the result of a single test.
     * @param title - The title of the test.
     * @param status - The status of the test.
     * @param color - The color function to use for logging.
     */
    private logTestResult(title: string, status: string, color: chalk.Chalk) {
        console.log(`[${this.getCurrentTimestamp()}] Finished test: ${title} - ${color(status)}`);
    }

    /**
     * Logs a summary of test results.
     * @param label - The label for the summary.
     * @param tests - The list of test titles.
     * @param color - The color function to use for logging.
     */
    private logSummary(label: string, tests: string[], color: chalk.Chalk) {
        console.log(`${color(`-------------------------`)}`);
        console.log(`${color(`${label}`)}`);
        console.log(`${color(`-------------------------`)}`);
        tests.forEach((test) => console.log(`${color(test)}`));
    }

    /**
     * Gets the current timestamp in the specified format with milliseconds.
     * @returns The formatted timestamp string.
     */
    private getCurrentTimestamp(): string {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        const milliseconds = String(now.getMilliseconds()).padStart(3, '0');

        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds},${milliseconds}`;
    }
}

export default TimestampedReporter;
