import { Reporter, TestCase, TestResult, TestStep, FullResult } from '@playwright/test/reporter';
import axios from 'axios';
import { JiraApiClient, JiraConfig } from '../utils/JiraApiClient';

interface JiraTestExecution {
  ticketId: string;
  testResults: {
    testName: string;
    status: 'PASS' | 'FAIL' | 'SKIP';
    duration: number;
    error?: string;
    evidence?: string[];
  }[];
  summary: {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    duration: number;
    executionDate: string;
  };
}

export default class JiraReporter implements Reporter {
  private testResults: JiraTestExecution['testResults'] = [];
  private startTime: number = 0;
  private jiraClient: JiraApiClient | null = null;

  constructor() {
    console.log('🎯 JIRA Reporter initialized for ITELMO-575');
    this.initializeJiraClient();
  }

  /**
   * Initialize JIRA API client if configuration is available
   */
  private initializeJiraClient(): void {
    const jiraConfig = this.getJiraConfig();
    
    if (jiraConfig) {
      try {
        this.jiraClient = new JiraApiClient(jiraConfig);
        console.log('🔗 JIRA API client initialized for automatic posting');
      } catch (error) {
        console.warn('⚠️ Failed to initialize JIRA client:', error);
        console.log('📝 Will generate manual reports only');
      }
    } else {
      console.log('📝 JIRA API not configured - generating manual reports only');
    }
  }

  /**
   * Get JIRA configuration from environment variables
   */
  private getJiraConfig(): JiraConfig | null {
    const baseUrl = process.env.JIRA_BASE_URL;
    const username = process.env.JIRA_USERNAME;
    const apiToken = process.env.JIRA_API_TOKEN;
    const projectKey = process.env.JIRA_PROJECT_KEY || 'ITELMO';
    const ticketId = process.env.JIRA_TICKET_ID || 'ITELMO-575';

    if (!baseUrl || !username || !apiToken) {
      return null;
    }

    return {
      baseUrl,
      username,
      apiToken,
      projectKey,
      ticketId
    };
  }

  /**
   * Read the executive summary from test results
   */
  private async readExecutiveSummary(): Promise<string | null> {
    try {
      const fs = require('fs').promises;
      const path = require('path');
      const glob = require('glob');
      
      // Find the most recent executive summary file
      const summaryPattern = 'test-results/executive-summary-*.txt';
      const files = glob.sync(summaryPattern);
      
      if (files.length === 0) {
        console.log('ℹ️ No executive summary found, will use default format');
        return null;
      }
      
      // Sort by timestamp (newest first)
      files.sort().reverse();
      const latestSummary = files[0];
      
      console.log(`📄 Reading executive summary from: ${latestSummary}`);
      const content = await fs.readFile(latestSummary, 'utf8');
      
      return content;
    } catch (error) {
      console.warn('⚠️ Could not read executive summary:', error);
      return null;
    }
  }

  onBegin() {
    this.startTime = Date.now();
    console.log('🚀 Starting test execution for JIRA ticket ITELMO-575');
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const testResult = {
      testName: test.title,
      status: result.status === 'passed' ? 'PASS' as const :
              result.status === 'failed' ? 'FAIL' as const : 'SKIP' as const,
      duration: result.duration,
      error: result.error?.message,
      evidence: result.attachments?.map(att => att.path).filter((path): path is string => path !== undefined) || []
    };

    this.testResults.push(testResult);
    
    console.log(`📋 Test: ${test.title} - ${testResult.status} (${result.duration}ms)`);
  }

  async onEnd(result: FullResult) {
    const duration = Date.now() - this.startTime;
    
    const summary = {
      total: this.testResults.length,
      passed: this.testResults.filter(t => t.status === 'PASS').length,
      failed: this.testResults.filter(t => t.status === 'FAIL').length,
      skipped: this.testResults.filter(t => t.status === 'SKIP').length,
      duration,
      executionDate: new Date().toISOString()
    };

    const jiraExecution: JiraTestExecution = {
      ticketId: 'ITELMO-575',
      testResults: this.testResults,
      summary
    };

    // Generate JIRA comment
    await this.generateJiraComment(jiraExecution);
    
    // Automatically post to JIRA if configured
    await this.postToJira(jiraExecution);
    
    // Export results for manual upload if needed
    await this.exportJiraResults(jiraExecution);
    
    console.log('📊 JIRA Reporter Summary:');
    console.log(`   ✅ Passed: ${summary.passed}`);
    console.log(`   ❌ Failed: ${summary.failed}`);
    console.log(`   ⏭️ Skipped: ${summary.skipped}`);
    console.log(`   ⏱️ Duration: ${(duration / 1000).toFixed(2)}s`);
  }

  private async generateJiraComment(execution: JiraTestExecution): Promise<void> {
    const { summary, testResults } = execution;
    
    const passRate = ((summary.passed / summary.total) * 100).toFixed(1);
    const statusEmoji = summary.failed === 0 ? '✅' : summary.failed <= 2 ? '⚠️' : '❌';
    
    // Try to read executive summary from test results
    const executiveSummary = await this.readExecutiveSummary();
    
    const jiraComment = executiveSummary ? `
${executiveSummary}

---
## ${statusEmoji} Additional Test Execution Metadata

**Ticket:** [ITELMO-575](https://leroymerlines.atlassian.net/browse/ITELMO-575)
**Branch:** \`feature/ITELMO-535-hanshow-integration-framework\`
**Execution Date:** ${new Date(execution.summary.executionDate).toLocaleString()}
` : `
## ${statusEmoji} Hanshow Integration Framework - Test Execution Results

**Ticket:** [ITELMO-575](https://leroymerlines.atlassian.net/browse/ITELMO-575)
**Branch:** \`feature/ITELMO-535-hanshow-integration-framework\`
**Execution Date:** ${new Date(execution.summary.executionDate).toLocaleString()}

### 📊 Summary
| Metric | Value |
|--------|--------|
| **Total Tests** | ${summary.total} |
| **✅ Passed** | ${summary.passed} |
| **❌ Failed** | ${summary.failed} |
| **⏭️ Skipped** | ${summary.skipped} |
| **📈 Pass Rate** | ${passRate}% |
| **⏱️ Duration** | ${(summary.duration / 1000).toFixed(2)}s |

### 🧪 Test Results Details

${testResults.map(test => `
**${test.testName}**
- Status: ${test.status === 'PASS' ? '✅ PASSED' : test.status === 'FAIL' ? '❌ FAILED' : '⏭️ SKIPPED'}
- Duration: ${test.duration}ms
${test.error ? `- Error: \`${test.error}\`` : ''}
`).join('\n')}

### 🎯 Framework Status
${summary.failed === 0 
  ? '🟢 **READY FOR PRODUCTION** - All tests passing, framework is production-ready' 
  : summary.failed <= 2 
    ? '🟡 **MINOR ISSUES** - Most tests passing, minor fixes needed'
    : '🔴 **NEEDS ATTENTION** - Multiple test failures, review required'
}

### 📋 Next Steps
${summary.failed === 0 
  ? '- ✅ Framework validation complete\n- ✅ Ready for code review\n- ✅ Ready for merge to develop'
  : '- 🔧 Fix failing tests\n- 🧪 Re-run validation\n- 📝 Update implementation'
}

---
*Generated automatically by Hanshow Integration Framework Test Suite*
*Execution ID: ${Date.now()}*
`;

    // Save comment to file for manual copy-paste to JIRA
    const fs = require('fs').promises;
    const path = require('path');
    
    const outputDir = './test-results/jira-integration';
    await fs.mkdir(outputDir, { recursive: true });
    
    const commentFile = path.join(outputDir, `jira-comment-${Date.now()}.md`);
    await fs.writeFile(commentFile, jiraComment, 'utf8');
    
    console.log(`📝 JIRA comment generated: ${commentFile}`);
    console.log('📋 Copy the content and paste it in JIRA ticket ITELMO-575');
  }

  /**
   * Automatically post results to JIRA
   */
  private async postToJira(execution: JiraTestExecution): Promise<void> {
    if (!this.jiraClient) {
      console.log('⚠️ JIRA API not configured - skipping automatic posting');
      console.log('💡 To enable automatic posting, configure:');
      console.log('   JIRA_BASE_URL=https://leroymerlines.atlassian.net');
      console.log('   JIRA_USERNAME=your.email@leroymerlin.com');
      console.log('   JIRA_API_TOKEN=your_api_token');
      return;
    }

    try {
      console.log('🚀 Posting test results to JIRA automatically...');
      
      // Test connection first
      const connectionOk = await this.jiraClient.testConnection();
      if (!connectionOk) {
        console.error('❌ JIRA connection failed - cannot post automatically');
        return;
      }

      // Create formatted comment
      const commentContent = this.jiraClient.createTestResultComment(execution);
      
      // Post comment to JIRA
      const success = await this.jiraClient.addComment({
        ticketId: execution.ticketId,
        content: commentContent
      });

      if (success) {
        console.log('✅ Test results posted to JIRA successfully!');
        console.log(`🔗 Check ticket: https://leroymerlines.atlassian.net/browse/${execution.ticketId}`);
        
        // Update ticket status based on test results
        await this.updateTicketStatus(execution);
      } else {
        console.error('❌ Failed to post results to JIRA');
      }
    } catch (error) {
      console.error('❌ Error posting to JIRA:', error);
      console.log('📝 Manual report still available in test-results/jira-integration/');
    }
  }

  /**
   * Update JIRA ticket status based on test results
   */
  private async updateTicketStatus(execution: JiraTestExecution): Promise<void> {
    if (!this.jiraClient) return;

    try {
      const { summary } = execution;
      const passRate = (summary.passed / summary.total) * 100;
      
      // Get available transitions
      const transitions = await this.jiraClient.getAvailableTransitions(execution.ticketId);
      
      if (transitions.length === 0) {
        console.log('⚠️ No transitions available for this ticket');
        return;
      }

      // Determine appropriate transition based on test results
      let targetTransition = null;
      
      if (passRate === 100) {
        // All tests passed - move to "Done" or "Ready for Review"
        targetTransition = transitions.find((t: any) => 
          t.name.toLowerCase().includes('done') || 
          t.name.toLowerCase().includes('ready') ||
          t.name.toLowerCase().includes('complete')
        );
      } else if (passRate >= 80) {
        // Most tests passed - move to "In Progress" or "Testing"
        targetTransition = transitions.find((t: any) => 
          t.name.toLowerCase().includes('progress') || 
          t.name.toLowerCase().includes('testing') ||
          t.name.toLowerCase().includes('review')
        );
      } else {
        // Many failures - move to "To Do" or "Blocked"
        targetTransition = transitions.find((t: any) => 
          t.name.toLowerCase().includes('todo') || 
          t.name.toLowerCase().includes('blocked') ||
          t.name.toLowerCase().includes('open')
        );
      }

      if (targetTransition) {
        console.log(`🔄 Updating ticket status to: ${targetTransition.name}`);
        
        const success = await this.jiraClient.transitionTicket({
          ticketId: execution.ticketId,
          transitionId: targetTransition.id,
          comment: `Status updated automatically based on test results: ${passRate.toFixed(1)}% pass rate`
        });

        if (success) {
          console.log('✅ Ticket status updated successfully');
        } else {
          console.warn('⚠️ Failed to update ticket status');
        }
      } else {
        console.log('⚠️ No appropriate status transition found');
        console.log(`📋 Available transitions: ${transitions.map((t: any) => t.name).join(', ')}`);
      }
    } catch (error) {
      console.error('❌ Error updating ticket status:', error);
    }
  }

  private async exportJiraResults(execution: JiraTestExecution): Promise<void> {
    const fs = require('fs').promises;
    const path = require('path');
    
    const outputDir = './test-results/jira-integration';
    await fs.mkdir(outputDir, { recursive: true });
    
    // Export detailed JSON results
    const jsonFile = path.join(outputDir, `test-execution-${Date.now()}.json`);
    await fs.writeFile(jsonFile, JSON.stringify(execution, null, 2), 'utf8');
    
    // Export CSV summary for stakeholders
    const csvContent = [
      'Test Name,Status,Duration (ms),Error',
      ...execution.testResults.map(test => 
        `"${test.testName}","${test.status}",${test.duration},"${test.error || ''}"`
      )
    ].join('\n');
    
    const csvFile = path.join(outputDir, `test-summary-${Date.now()}.csv`);
    await fs.writeFile(csvFile, csvContent, 'utf8');
    
    console.log(`📊 Test results exported:`);
    console.log(`   - JSON: ${jsonFile}`);
    console.log(`   - CSV: ${csvFile}`);
  }
}