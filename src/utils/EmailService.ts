/**
 * 📧 EmailService - Production-Ready Email Notification System
 * 
 * This service handles sending email notifications to Samuel and other team members
 * after test execution completion with detailed results and analysis.
 * 
 * Features:
 * - Professional email templates with HTML formatting
 * - Test result summaries with failure analysis
 * - Business impact assessment
 * - Actionable recommendations
 * - Robust error handling and fallback mechanisms
 * - Configuration validation
 * 
 * Author: GitHub Copilot
 * Date: November 2025
 * Purpose: ITELMO-575 AllStar Integration Framework
 */

import * as nodemailer from 'nodemailer';
import { ComprehensiveValidationData } from './JiraApiClient';

interface EmailConfiguration {
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpAuth: {
    user: string;
    pass: string;
  };
  fromEmail: string;
  fromName: string;
}

interface TestExecutionSummary {
  testName: string;
  executionDate: string;
  duration: string;
  environment: string;
  store: string;
  totalProducts: number;
  successCount: number;
  failureCount: number;
  criticalIssues: number;
  majorIssues: number;
  minorIssues: number;
  overallStatus: 'PASSED' | 'FAILED' | 'WARNING';
  failureDetails?: Array<{
    sku: string;
    store: string;
    failureType: 'CRITICAL' | 'MAJOR' | 'MINOR';
    failedFields: string[];
    businessImpact: string;
    priority: string;
  }>;
}

export class EmailService {
  private transporter!: nodemailer.Transporter;
  private config: EmailConfiguration;
  private isConfigured: boolean = false;

  constructor() {
    this.config = this.loadConfiguration();
    this.initializeTransporter();
  }

  /**
   * Load and validate email configuration
   */
  private loadConfiguration(): EmailConfiguration {
    const config = {
      smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
      smtpPort: parseInt(process.env.SMTP_PORT || '587'),
      smtpSecure: process.env.SMTP_SECURE === 'true',
      smtpAuth: {
        user: process.env.SMTP_USER || process.env.EMAIL_NOTIFICATION || '',
        pass: process.env.SMTP_PASSWORD || process.env.SMTP_APP_PASSWORD || ''
      },
      fromEmail: process.env.FROM_EMAIL || process.env.EMAIL_NOTIFICATION || process.env.SMTP_USER || '',
      fromName: process.env.FROM_NAME || 'AllStar Integration Testing System'
    };

    // Validate required fields
    if (!config.smtpAuth.user || !config.smtpAuth.pass) {
      console.warn('⚠️ Email configuration incomplete. Email notifications will be disabled.');
      console.warn('💡 Configure SMTP_USER and SMTP_APP_PASSWORD to enable email notifications');
      this.isConfigured = false;
    } else {
      this.isConfigured = true;
    }

    return config;
  }

  private initializeTransporter(): void {
    if (!this.isConfigured) {
      return;
    }

    try {
      this.transporter = nodemailer.createTransport({
        host: this.config.smtpHost,
        port: this.config.smtpPort,
        secure: this.config.smtpSecure,
        auth: {
          user: this.config.smtpAuth.user,
          pass: this.config.smtpAuth.pass
        },
        tls: {
          rejectUnauthorized: false // For corporate environments
        },
        connectionTimeout: 60000, // 60 seconds
        greetingTimeout: 30000,    // 30 seconds
        socketTimeout: 60000       // 60 seconds
      });
    } catch (error) {
      console.error('❌ Failed to initialize email transporter:', error);
      this.isConfigured = false;
    }
  }

  /**
   * Send test execution notification to Samuel with fallback mechanisms
   */
  async sendTestNotificationToSamuel(
    samuelEmail: string,
    testSummary: TestExecutionSummary,
    validationData?: ComprehensiveValidationData
  ): Promise<boolean> {
    if (!this.isConfigured) {
      console.log('📧 Email notifications disabled (configuration incomplete)');
      return false;
    }

    try {
      console.log(`📧 Preparing email notification for Samuel: ${samuelEmail}`);

      const emailContent = this.generateProfessionalEmailTemplate(testSummary, validationData);

      const mailOptions = {
        from: `"${this.config.fromName}" <${this.config.fromEmail}>`,
        to: samuelEmail,
        subject: this.generateEmailSubject(testSummary),
        html: emailContent.html,
        text: emailContent.text,
        priority: (testSummary.criticalIssues > 0 ? 'high' : 'normal') as 'high' | 'normal' | 'low',
        headers: {
          'X-Priority': testSummary.criticalIssues > 0 ? '1' : '3',
          'X-MSMail-Priority': testSummary.criticalIssues > 0 ? 'High' : 'Normal'
        }
      };

      const result = await this.transporter.sendMail(mailOptions);
      
      console.log(`✅ Email sent successfully to Samuel`);
      console.log(`   Message ID: ${result?.messageId || 'N/A'}`);
      console.log(`   Response: ${result?.response || 'N/A'}`);
      
      return true;
    } catch (error) {
      console.error(`❌ Failed to send email to Samuel: ${error}`);
      
      // Try fallback approach
      try {
        console.log('🔄 Attempting fallback email delivery...');
        
        const simpleMailOptions = {
          from: this.config.fromEmail,
          to: samuelEmail,
          subject: `AllStar Test Results - ${testSummary.overallStatus}`,
          text: this.generateSimpleTextEmail(testSummary)
        };
        
        await this.transporter.sendMail(simpleMailOptions);
        console.log('✅ Fallback email sent successfully');
        return true;
      } catch (fallbackError) {
        console.error(`❌ Fallback email also failed: ${fallbackError}`);
        return false;
      }
    }
  }

  /**
   * Generate email subject based on test results
   */
  private generateEmailSubject(summary: TestExecutionSummary): string {
    const statusEmoji = summary.overallStatus === 'PASSED' ? '✅' : 
                       summary.overallStatus === 'WARNING' ? '⚠️' : '❌';
    
    const issueCount = summary.criticalIssues + summary.majorIssues + summary.minorIssues;
    const issueText = issueCount > 0 ? ` - ${issueCount} Issues Found` : '';
    
    return `${statusEmoji} AllStar Integration Test Results - Store ${summary.store}${issueText} [${summary.overallStatus}]`;
  }

  /**
   * Generate professional HTML email template
   */
  private generateProfessionalEmailTemplate(
    summary: TestExecutionSummary, 
    validationData?: ComprehensiveValidationData
  ): { html: string; text: string } {
    const statusColor = summary.overallStatus === 'PASSED' ? '#28a745' : 
                       summary.overallStatus === 'WARNING' ? '#ffc107' : '#dc3545';
    
    const statusEmoji = summary.overallStatus === 'PASSED' ? '✅' : 
                       summary.overallStatus === 'WARNING' ? '⚠️' : '❌';

    const html = this.generateEnhancedHTML(summary, statusEmoji, statusColor);
    const text = this.generateTextVersion(summary);

    return { html, text };
  }

  /**
   * Generate enhanced HTML email content
   */
  private generateEnhancedHTML(summary: TestExecutionSummary, statusEmoji: string, statusColor: string): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AllStar Integration Test Results</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px; background-color: #f5f5f5; }
        .container { max-width: 900px; margin: 0 auto; background: white; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); overflow: hidden; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
        .header h1 { margin: 0; font-size: 28px; font-weight: 300; }
        .header .status { font-size: 48px; margin: 10px 0; }
        .content { padding: 30px; }
        .status-badge { display: inline-block; padding: 8px 16px; border-radius: 20px; color: white; font-weight: bold; font-size: 14px; }
        .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin: 30px 0; }
        .metric-card { background: #f8f9fa; padding: 20px; border-radius: 12px; text-align: center; border-left: 4px solid #007bff; }
        .metric-value { font-size: 32px; font-weight: bold; color: #007bff; margin-bottom: 5px; }
        .metric-label { color: #666; font-size: 14px; font-weight: 500; }
        .metric-subtitle { color: #999; font-size: 12px; margin-top: 5px; }
        .section { margin: 40px 0; }
        .section-title { font-size: 22px; font-weight: 600; color: #333; margin-bottom: 20px; border-bottom: 2px solid #eee; padding-bottom: 10px; }
        .issue-breakdown { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin: 20px 0; }
        .issue-card { padding: 20px; border-radius: 12px; text-align: center; }
        .issue-card.critical { background: #fee; border-left: 5px solid #dc3545; }
        .issue-card.major { background: #fff8e1; border-left: 5px solid #ffc107; }
        .issue-card.minor { background: #e3f2fd; border-left: 5px solid #17a2b8; }
        .issue-number { font-size: 36px; font-weight: bold; margin-bottom: 10px; }
        .issue-number.critical { color: #dc3545; }
        .issue-number.major { color: #ffc107; }
        .issue-number.minor { color: #17a2b8; }
        .execution-details { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .execution-details .detail-row { display: flex; justify-content: space-between; margin-bottom: 10px; }
        .execution-details .label { font-weight: 600; color: #666; }
        .execution-details .value { color: #333; }
        .recommendations { background: #f0f8f0; border: 1px solid #d4edda; border-radius: 12px; padding: 25px; margin: 25px 0; }
        .footer { background: #f8f9fa; padding: 25px; text-align: center; border-top: 1px solid #eee; }
        .footer a { color: #007bff; text-decoration: none; }
        @media (max-width: 600px) {
            .metrics { grid-template-columns: 1fr; }
            .issue-breakdown { grid-template-columns: 1fr; }
            .content { padding: 20px; }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="status">${statusEmoji}</div>
            <h1>AllStar Integration Test Results</h1>
            <div class="status-badge" style="background-color: ${statusColor};">
                ${summary.overallStatus}
            </div>
        </div>

        <div class="content">
            <div class="execution-details">
                <div class="detail-row">
                    <span class="label">Test Name:</span>
                    <span class="value">${summary.testName}</span>
                </div>
                <div class="detail-row">
                    <span class="label">Execution Date:</span>
                    <span class="value">${new Date(summary.executionDate).toLocaleString()}</span>
                </div>
                <div class="detail-row">
                    <span class="label">Duration:</span>
                    <span class="value">${summary.duration}</span>
                </div>
                <div class="detail-row">
                    <span class="label">Environment:</span>
                    <span class="value">${summary.environment}</span>
                </div>
                <div class="detail-row">
                    <span class="label">Target Store:</span>
                    <span class="value">${summary.store}</span>
                </div>
            </div>

            <div class="section">
                <h2 class="section-title">📊 Test Results Overview</h2>
                <div class="metrics">
                    <div class="metric-card">
                        <div class="metric-value">${summary.totalProducts.toLocaleString()}</div>
                        <div class="metric-label">Products Analyzed</div>
                        <div class="metric-subtitle">LAB vs PROD Comparison</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value" style="color: #28a745;">${summary.successCount.toLocaleString()}</div>
                        <div class="metric-label">Perfect Matches</div>
                        <div class="metric-subtitle">All fields identical</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value" style="color: #dc3545;">${summary.failureCount.toLocaleString()}</div>
                        <div class="metric-label">With Discrepancies</div>
                        <div class="metric-subtitle">Require attention</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value" style="color: ${((summary.successCount / summary.totalProducts) * 100) >= 95 ? '#28a745' : ((summary.successCount / summary.totalProducts) * 100) >= 85 ? '#ffc107' : '#dc3545'};">
                            ${((summary.successCount / summary.totalProducts) * 100).toFixed(1)}%
                        </div>
                        <div class="metric-label">Success Rate</div>
                        <div class="metric-subtitle">Data consistency</div>
                    </div>
                </div>
            </div>

            <div class="section">
                <h2 class="section-title">🚨 Issue Breakdown by Severity</h2>
                <div class="issue-breakdown">
                    <div class="issue-card critical">
                        <div class="issue-number critical">${summary.criticalIssues}</div>
                        <div class="metric-label">Critical Issues</div>
                        <div class="metric-subtitle">Pricing & Inventory Mismatches</div>
                        <div style="margin-top: 10px; font-size: 12px; color: #721c24;">Immediate action required</div>
                    </div>
                    <div class="issue-card major">
                        <div class="issue-number major">${summary.majorIssues}</div>
                        <div class="metric-label">Major Issues</div>
                        <div class="metric-subtitle">Product Information Differences</div>
                        <div style="margin-top: 10px; font-size: 12px; color: #856404;">Review within 24 hours</div>
                    </div>
                    <div class="issue-card minor">
                        <div class="issue-number minor">${summary.minorIssues}</div>
                        <div class="metric-label">Minor Issues</div>
                        <div class="metric-subtitle">Categories & Metadata</div>
                        <div style="margin-top: 10px; font-size: 12px; color: #0c5460;">Schedule for review</div>
                    </div>
                </div>
            </div>

            ${summary.failureDetails && summary.failureDetails.length > 0 ? this.generateFailureDetailsSection(summary.failureDetails) : ''}

            ${this.generateRecommendationsSection(summary)}

            <div class="footer">
                <p><strong>Generated by:</strong> AllStar Integration Testing Framework v1.0</p>
                <p><strong>JIRA Ticket:</strong> <a href="https://leroymerlines.atlassian.net/browse/ITELMO-575">ITELMO-575</a></p>
                <p><strong>Framework Repository:</strong> lmes-pdp-elmo-allstar-ms</p>
                <p style="margin-top: 20px; font-size: 12px; color: #666;">
                    This email was automatically generated after test execution completion.<br>
                    For technical details, check the JIRA ticket or contact the QA team.
                </p>
            </div>
        </div>
    </div>
</body>
</html>`;
  }

  /**
   * Generate failure details section for email
   */
  private generateFailureDetailsSection(failureDetails: TestExecutionSummary['failureDetails']): string {
    if (!failureDetails || failureDetails.length === 0) return '';

    const criticalFailures = failureDetails.filter(f => f.failureType === 'CRITICAL');
    const majorFailures = failureDetails.filter(f => f.failureType === 'MAJOR');

    let html = '<div class="section"><h2 class="section-title">🔍 Detailed Failure Analysis</h2>';

    if (criticalFailures.length > 0) {
      html += '<div style="background: #fee; border: 1px solid #ffebee; border-radius: 12px; padding: 25px; margin: 25px 0;">';
      html += '<h3 style="color: #721c24; margin-top: 0;">🚨 Critical Failures (Urgent Action Required)</h3>';
      criticalFailures.slice(0, 5).forEach(failure => {
        html += `
        <div style="margin-bottom: 20px; padding: 15px; background: white; border-radius: 8px; border-left: 4px solid #dc3545;">
            <div style="font-weight: bold; font-size: 16px; color: #333;">📦 SKU ${failure.sku} - Store ${failure.store}</div>
            <div style="margin-top: 8px; font-size: 14px; color: #666;">
                <strong>Failed Fields:</strong> ${failure.failedFields.join(', ')}<br>
                <strong>Business Impact:</strong> ${failure.businessImpact}<br>
                <strong>Priority:</strong> <span style="color: #dc3545; font-weight: bold;">${failure.priority}</span>
            </div>
        </div>`;
      });
      if (criticalFailures.length > 5) {
        html += `<p style="text-align: center; font-style: italic;">... and ${criticalFailures.length - 5} more critical failures</p>`;
      }
      html += '</div>';
    }

    html += '</div>';
    return html;
  }

  /**
   * Generate comprehensive recommendations section
   */
  private generateRecommendationsSection(summary: TestExecutionSummary): string {
    const successRate = (summary.successCount / summary.totalProducts) * 100;
    
    let recommendations = '<div style="background: #f0f8f0; border: 1px solid #d4edda; border-radius: 12px; padding: 25px; margin: 25px 0;">';
    recommendations += '<h3 style="color: #155724; margin-top: 0;">💡 Recommended Actions & Next Steps</h3>';
    
    if (summary.criticalIssues > 0) {
      recommendations += `
        <div style="background: #f8d7da; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
          <strong>🚨 URGENT ACTIONS REQUIRED</strong>
          <ul style="margin: 10px 0;">
            <li><strong>HIGH PRIORITY:</strong> Fix ${summary.criticalIssues} pricing/inventory discrepancies immediately</li>
            <li><strong>INVESTIGATE:</strong> Root cause of LAB vs PROD synchronization issues</li>
            <li><strong>MONITOR:</strong> Run additional tests to validate fixes</li>
          </ul>
        </div>`;
    }

    if (successRate >= 95) {
      recommendations += `
        <div style="background: #d4edda; padding: 15px; border-radius: 8px;">
          <strong>📈 EXCELLENT QUALITY (${successRate.toFixed(1)}%)</strong>
          <p style="margin: 10px 0;">Systems performing optimally. Continue monitoring schedule.</p>
        </div>`;
    }

    recommendations += `
      <div style="background: #e2e3e5; padding: 15px; border-radius: 8px; margin-top: 20px;">
        <strong>📋 Standard Actions:</strong>
        <ul style="margin: 10px 0;">
          <li>Monitor <a href="https://leroymerlines.atlassian.net/browse/ITELMO-575">ITELMO-575</a> for technical details</li>
          <li>Schedule next automated test execution</li>
          <li>Track metrics trends for pattern analysis</li>
        </ul>
      </div>
    </div>`;

    return recommendations;
  }

  /**
   * Generate simple text version for fallback
   */
  private generateSimpleTextEmail(summary: TestExecutionSummary): string {
    return `
AllStar Integration Test Results

Test: ${summary.testName}
Date: ${new Date(summary.executionDate).toLocaleString()}
Duration: ${summary.duration}
Store: ${summary.store}
Status: ${summary.overallStatus}

RESULTS:
- Products Analyzed: ${summary.totalProducts}
- Perfect Matches: ${summary.successCount}
- With Discrepancies: ${summary.failureCount}
- Success Rate: ${((summary.successCount / summary.totalProducts) * 100).toFixed(1)}%

ISSUES:
- Critical: ${summary.criticalIssues}
- Major: ${summary.majorIssues}
- Minor: ${summary.minorIssues}

JIRA: https://leroymerlines.atlassian.net/browse/ITELMO-575

This is an automated notification from AllStar Integration Testing Framework.
`;
  }

  /**
   * Generate plain text version of email
   */
  private generateTextVersion(summary: TestExecutionSummary): string {
    return this.generateSimpleTextEmail(summary);
  }

  /**
   * Test email configuration with comprehensive validation
   */
  async testEmailConfiguration(): Promise<boolean> {
    if (!this.isConfigured) {
      console.log('❌ Email configuration incomplete');
      return false;
    }

    try {
      await this.transporter.verify();
      console.log('✅ Email configuration is valid');
      return true;
    } catch (error) {
      console.error(`❌ Email configuration test failed: ${error}`);
      return false;
    }
  }

  /**
   * Send test email to verify setup
   */
  async sendTestEmail(recipientEmail: string): Promise<boolean> {
    if (!this.isConfigured) {
      console.log('❌ Email system not configured');
      return false;
    }

    try {
      const testSummary: TestExecutionSummary = {
        testName: 'Email Configuration Test',
        executionDate: new Date().toISOString(),
        duration: '< 1 minute',
        environment: 'TEST',
        store: 'ALL',
        totalProducts: 100,
        successCount: 95,
        failureCount: 5,
        criticalIssues: 1,
        majorIssues: 2,
        minorIssues: 2,
        overallStatus: 'WARNING'
      };

      return await this.sendTestNotificationToSamuel(recipientEmail, testSummary);
    } catch (error) {
      console.error(`❌ Test email failed: ${error}`);
      return false;
    }
  }
}

export { TestExecutionSummary, EmailConfiguration };