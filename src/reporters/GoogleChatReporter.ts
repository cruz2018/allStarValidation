import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';

/**
 * Custom reporter that sends test results to Google Chat.
 */
class GoogleChatReporter implements Reporter {
    private testResults: {
        [tagCombination: string]: { passed: number; failed: number; timedOut: number; interrupted: number };
    } = {};
    private totalPassed = 0;
    private totalFailed = 0;
    private totalTimedOut = 0;
    private totalInterrupted = 0;

    /**
     * Called when a test ends.
     * @param test - The test case that has ended.
     * @param result - The result of the test case.
     */
    onTestEnd(test: TestCase, result: TestResult) {
        const tags = test.tags || ['NO_TAG'];
        const formattedTags = [...tags]
            .slice(0, 3)
            .map((tag) => `[${tag.replace('@', '').toUpperCase()}]`)
            .join('');
        if (!this.testResults[formattedTags]) {
            this.testResults[formattedTags] = { passed: 0, failed: 0, timedOut: 0, interrupted: 0 };
        }
        switch (result.status) {
            case 'passed':
                this.testResults[formattedTags].passed += 1;
                this.totalPassed += 1;
                break;
            case 'failed':
                this.testResults[formattedTags].failed += 1;
                this.totalFailed += 1;
                break;
            case 'timedOut':
                this.testResults[formattedTags].timedOut += 1;
                this.totalTimedOut += 1;
                break;
            case 'interrupted':
                this.testResults[formattedTags].interrupted += 1;
                this.totalInterrupted += 1;
                break;
        }
    }

    /**
     * Called at the end of the test run.
     */
    async onEnd() {
        const message = this.createGoogleChatMessage();
        await this.sendMessageToGoogleChat(message);
    }

    /**
     * Creates a Google Chat message with test results grouped by tag combinations.
     * @returns The message to send.
     */
    private createGoogleChatMessage(): object {
        const passedSections = this.formatSection('#00FF00', 'passed');
        const failedSections = this.formatSection('#FF0000', 'failed');
        const timedOutSections = this.formatSection('#FFA500', 'timedOut');
        const interruptedSections = this.formatSection('#808080', 'interrupted');
        const templatePath = path.resolve(__dirname, '../resources/jsonFiles/google/googleChatRequest.json');
        const template = JSON.parse(fs.readFileSync(templatePath, 'utf-8'));

        const sections = template.sections.map((section: any) => {
            section.widgets.forEach((widget: any) => {
                widget.textParagraph.text = widget.textParagraph.text
                    .replace('{{totalPassed}}', this.totalPassed.toString())
                    .replace('{{passedSections}}', passedSections)
                    .replace('{{totalFailed}}', this.totalFailed.toString())
                    .replace('{{failedSections}}', failedSections)
                    .replace('{{totalTimedOut}}', this.totalTimedOut.toString())
                    .replace('{{timedOutSections}}', timedOutSections)
                    .replace('{{totalInterrupted}}', this.totalInterrupted.toString())
                    .replace('{{interruptedSections}}', interruptedSections);
            });
            return section;
        });

        return {
            cardsV2: [
                {
                    card: {
                        header: template.header,
                        sections: sections,
                    },
                },
            ],
        };
    }

    /**
     * Sends a message to Google Chat.
     * @param message - The message to send.
     */
    async sendMessageToGoogleChat(message: object) {
        const webhookUrl = `${process.env.GOOGLE_CHAT_WEBHOOK}`;
        if (!process.env.GOOGLE_CHAT_WEBHOOK) {
            console.error('Google Chat webhook URL is not defined.');
            return;
        }

        await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(message),
        });
    }

    /**
     * Formats a section of the message for a specific test result status.
     * @param color - The color to use in the message (HTML hex format).
     * @param status - The test result status to filter by (e.g., 'passed', 'failed').
     * @returns A formatted string with tag combinations and their counts.
     */
    private formatSection(color: string, status: keyof (typeof this.testResults)[string]) {
        return Object.keys(this.testResults)
            .filter((tag) => this.testResults[tag][status] > 0)
            .sort()
            .map((tag) => `<font color='${color}'>${tag} - ${this.testResults[tag][status]}</font>`)
            .join('\n');
    }
}

export default GoogleChatReporter;
