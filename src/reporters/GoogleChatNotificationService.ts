import fetch from 'node-fetch';

export interface GoogleChatNotification {
  testId: string;
  store: string;
  status: 'PASSED' | 'FAILED' | 'WARNING';
  duration: string;
  totalProducts: number;
  perfectMatches: number;
  withDiscrepancies: number;
  criticalIssues: number;
  majorIssues: number;
  minorIssues: number;
  qualityScore: string;
  csvReportPath?: string;
  jiraTicketUrl?: string;
  confluenceUrl?: string;
}

export class GoogleChatNotificationService {
  private webhookUrl: string;

  constructor(webhookUrl: string) {
    this.webhookUrl = webhookUrl;
  }

  /**
   * Send test execution summary to Google Chat
   */
  async sendTestSummary(notification: GoogleChatNotification): Promise<boolean> {
    try {
      console.log('📱 Sending notification to Google Chat...');

      const message = this.createCardMessage(notification);

      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=UTF-8',
        },
        body: JSON.stringify(message),
      });

      if (response.ok) {
        console.log('✅ Google Chat notification sent successfully');
        return true;
      } else {
        const errorText = await response.text();
        console.error(`❌ Failed to send Google Chat notification: ${response.status}`, errorText);
        return false;
      }
    } catch (error) {
      console.error('❌ Error sending Google Chat notification:', error);
      return false;
    }
  }

  /**
   * Send simple text message
   */
  async sendSimpleMessage(text: string): Promise<boolean> {
    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=UTF-8',
        },
        body: JSON.stringify({ text }),
      });

      return response.ok;
    } catch (error) {
      console.error('❌ Error sending simple message:', error);
      return false;
    }
  }

  /**
   * Create formatted card message for test results
   */
  private createCardMessage(notification: GoogleChatNotification): any {
    const statusEmoji = notification.status === 'PASSED' ? '✅' : 
                       notification.status === 'FAILED' ? '❌' : '⚠️';
    
    const statusColor = notification.status === 'PASSED' ? '#34A853' : 
                       notification.status === 'FAILED' ? '#EA4335' : '#FBBC04';

    const qualityScore = parseFloat(notification.qualityScore);
    const qualityEmoji = qualityScore >= 90 ? '🟢' : qualityScore >= 70 ? '🟡' : '🔴';

    const card = {
      cardsV2: [{
        cardId: `test-result-${Date.now()}`,
        card: {
          header: {
            title: `${statusEmoji} AllStar Test Execution - Store ${notification.store}`,
            subtitle: `${notification.testId} | ${notification.duration}`,
            imageUrl: 'https://www.gstatic.com/images/branding/product/2x/tasks_48dp.png',
            imageType: 'CIRCLE',
          },
          sections: [
            {
              header: '📊 Validation Summary',
              widgets: [
                {
                  decoratedText: {
                    topLabel: 'Products Compared',
                    text: `<b>${notification.totalProducts}</b>`,
                    startIcon: {
                      knownIcon: 'BOOKMARK',
                    },
                  },
                },
                {
                  decoratedText: {
                    topLabel: 'Perfect Matches',
                    text: `<b>${notification.perfectMatches}</b> <font color="#34A853">(${((notification.perfectMatches / notification.totalProducts) * 100).toFixed(1)}%)</font>`,
                    startIcon: {
                      knownIcon: 'STAR',
                    },
                  },
                },
                {
                  decoratedText: {
                    topLabel: 'With Discrepancies',
                    text: `<b>${notification.withDiscrepancies}</b> <font color="#FBBC04">(${((notification.withDiscrepancies / notification.totalProducts) * 100).toFixed(1)}%)</font>`,
                    startIcon: {
                      knownIcon: 'DESCRIPTION',
                    },
                  },
                },
              ],
            },
            {
              header: '🚨 Issues Detected',
              collapsible: true,
              widgets: [
                {
                  decoratedText: {
                    topLabel: 'Critical Issues',
                    text: `<font color="#EA4335"><b>${notification.criticalIssues}</b> issues</font>`,
                    bottomLabel: 'Prices & Inventory',
                  },
                },
                {
                  decoratedText: {
                    topLabel: 'Major Issues',
                    text: `<font color="#FBBC04"><b>${notification.majorIssues}</b> issues</font>`,
                    bottomLabel: 'Product Information',
                  },
                },
                {
                  decoratedText: {
                    topLabel: 'Minor Issues',
                    text: `<b>${notification.minorIssues}</b> issues`,
                    bottomLabel: 'Categories & Metadata',
                  },
                },
              ],
            },
            {
              header: `${qualityEmoji} Data Quality Score`,
              widgets: [
                {
                  decoratedText: {
                    text: `<font color="${statusColor}"><b>${notification.qualityScore}</b></font>`,
                    bottomLabel: 'PROD ↔ LAB Synchronization',
                  },
                },
              ],
            },
            {
              header: '📎 Resources',
              widgets: [
                ...(notification.csvReportPath ? [{
                  decoratedText: {
                    topLabel: 'CSV Report',
                    text: `<font color="#1A73E8">${notification.csvReportPath}</font>`,
                    startIcon: {
                      knownIcon: 'DESCRIPTION',
                    },
                  },
                }] : []),
                ...(notification.jiraTicketUrl ? [{
                  buttonList: {
                    buttons: [{
                      text: 'View JIRA Ticket',
                      onClick: {
                        openLink: {
                          url: notification.jiraTicketUrl,
                        },
                      },
                    }],
                  },
                }] : []),
                ...(notification.confluenceUrl ? [{
                  buttonList: {
                    buttons: [{
                      text: 'View Confluence Report',
                      onClick: {
                        openLink: {
                          url: notification.confluenceUrl,
                        },
                      },
                    }],
                  },
                }] : []),
              ],
            },
          ],
        },
      }],
    };

    return card;
  }

  /**
   * Send price discrepancy alert
   */
  async sendPriceDiscrepancyAlert(priceDiscrepancyCount: number, store: string, csvPath: string): Promise<boolean> {
    const message = {
      text: `💰 *Price Discrepancy Alert* for Store ${store}\n\n` +
            `Found ${priceDiscrepancyCount} products with price differences between PROD and LAB.\n\n` +
            `📁 Detailed report: \`${csvPath}\`\n\n` +
            `Please review and take action if needed.`,
    };

    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=UTF-8',
        },
        body: JSON.stringify(message),
      });

      return response.ok;
    } catch (error) {
      console.error('❌ Error sending price alert:', error);
      return false;
    }
  }
}
