# Professional Test Automation Framework Creation Prompt

## 🎯 Project Overview
Create a comprehensive enterprise-grade test automation framework using Playwright with TypeScript for API, UI, and integration testing, including advanced reporting, multi-environment support, and third-party integrations (Jira, Xray, Google Chat, Email notifications).

---

## 📋 Core Framework Requirements

### 1. Technology Stack
- **Testing Framework**: Playwright (latest version)
- **Language**: TypeScript
- **Node Version**: 18+ or 20+
- **Package Manager**: npm
- **Test Runner**: Playwright Test Runner

### 2. Project Structure
```
project-root/
├── .env                          # Environment variables (DO NOT COMMIT)
├── .env.template                 # Template for environment variables
├── .github/                      # GitHub Actions workflows
│   └── workflows/
│       ├── ci.yml               # Continuous Integration
│       └── scheduled.yml        # Scheduled test runs
├── .husky/                       # Git hooks for pre-commit
├── src/
│   ├── allstar-integration/     # Integration test services
│   │   ├── services/
│   │   │   ├── AllStarApiService.ts       # Main API service
│   │   │   ├── LocusApiService.ts         # Secondary API service
│   │   │   ├── MongoDbService.ts          # Database service
│   │   │   ├── ProductComparisonService.ts # Comparison logic
│   │   └── utils/
│   │       ├── ConfigService.ts           # Configuration manager
│   │       ├── DataComparisonService.ts   # Data comparison utilities
│   │       ├── DataExportService.ts       # Export JSON/CSV reports
│   │       ├── ExecutiveSummaryService.ts # Summary generation
│   │       └── ReportGeneratorService.ts  # Report builder
│   ├── apis/                    # API client implementations
│   │   └── petStore/           # Example API (replace with your APIs)
│   │       └── PetStoreApi.ts
│   ├── pages/                   # Page Object Model (POM)
│   │   ├── BasePage.ts         # Abstract base page class
│   │   ├── Preconditions.ts    # Test precondition utilities
│   │   └── ldapAuthentication/
│   │       └── LDAPLoginPage.ts
│   ├── reporters/               # Custom Playwright reporters
│   │   ├── GoogleChatNotificationService.ts
│   │   ├── GoogleChatReporter.ts
│   │   ├── JiraReporter.ts
│   │   ├── TimestampedReporter.ts
│   │   ├── XrayReporter.ts
│   │   ├── XrayService.ts
│   │   └── XrayTypes.ts
│   ├── resources/               # Test data and resources
│   │   └── jsonFiles/
│   │       └── google/
│   │           └── googleChatRequest.json
│   └── utils/                   # Shared utilities
│       ├── ApiService.ts       # Generic API service
│       ├── EmailService.ts     # Email notification service
│       ├── Fixtures.ts         # Custom Playwright fixtures
│       ├── JiraApiClient.ts    # Jira API integration
│       ├── JsonReader.ts       # JSON file reader
│       ├── TestConstants.ts    # Test constants
│       └── TestContext.ts      # Test context management
├── tests/                       # Test specifications
│   ├── allstar-integration/
│   │   ├── allstar-dev-only.spec.ts
│   │   ├── allstar-integration.spec.ts
│   │   └── same-product-comparison.spec.ts
│   ├── api/                    # API tests
│   ├── ui/                     # UI tests
│   └── e2e/                    # End-to-end tests
├── test-results/               # Test execution results
├── playwright-report/          # Playwright HTML reports
├── allure-results/             # Allure report data
├── docs/                       # Documentation
│   ├── best-practices.md
│   └── using-husky.md
├── assets/                     # Images and assets
├── playwright.config.ts        # Playwright configuration
├── tsconfig.json              # TypeScript configuration
├── eslint.config.mjs          # ESLint configuration
├── .prettierrc.json           # Prettier configuration
├── package.json               # Dependencies and scripts
├── README.md                  # Main documentation
└── Dockerfile                 # Docker containerization

```

---

## 🔧 Technical Implementation Details

### 3. Package.json Configuration
```json
{
  "name": "your-project-name",
  "version": "1.0.0",
  "scripts": {
    "test": "playwright test --grep \"@api | @ui\" --grep-invert \"@ignored\"",
    "test:headed": "playwright test --headed",
    "test:api": "playwright test --grep @api",
    "test:ui": "playwright test --grep @ui",
    "test:integration": "playwright test tests/integration",
    "test:debug": "playwright test --debug",
    "report": "playwright show-report",
    "allure:generate": "allure generate --clean",
    "allure:open": "allure open",
    "lint": "eslint",
    "format": "prettier --write .",
    "prepare": "husky"
  },
  "devDependencies": {
    "@eslint/js": "^9.15.0",
    "@types/node": "^22.12.0",
    "@typescript-eslint/eslint-plugin": "^8.17.0",
    "@typescript-eslint/parser": "^8.17.0",
    "allure-commandline": "^2.34.1",
    "allure-playwright": "^3.3.0",
    "eslint": "^9.15.0",
    "eslint-config-prettier": "^10.1.8",
    "eslint-plugin-prettier": "^5.5.1",
    "eslint-plugin-unused-imports": "^4.1.4",
    "globals": "^16.3.0",
    "husky": "^9.1.7",
    "lint-staged": "^15.4.3",
    "prettier": "^3.6.2",
    "typescript": "^5.8.3",
    "typescript-eslint": "^8.17.0"
  },
  "dependencies": {
    "@playwright/test": "^1.54.1",
    "axios": "^1.11.0",
    "date-fns": "^4.1.0",
    "dotenv": "^17.0.1",
    "json5": "^2.2.3",
    "node-fetch": "^3.3.2"
  },
  "lint-staged": {
    "*.{js,jsx,ts,tsx}": ["eslint --fix", "prettier --write"],
    "*.{json,css,scss,md,yaml,yml}": ["prettier --write"]
  }
}
```

### 4. Playwright Configuration (playwright.config.ts)
```typescript
import { defineConfig, devices } from '@playwright/test';
import * as os from 'node:os';
import { Status } from 'allure-js-commons';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();
dotenv.config({ path: `.env.${process.env.NODE_ENV || 'DEV'}` });

function addReporters() {
  const reporters: any[] = [];
  
  // Always add timestamped reporter
  reporters.push(['./src/reporters/TimestampedReporter.ts']);
  
  // Always add HTML reporter
  reporters.push(['html', { open: 'never' }]);
  
  // Conditional reporters based on environment variables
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
        detail: true,
        suiteTitle: false,
        categories: [
          { name: 'Successful Tests', matchedStatuses: [Status.PASSED] },
          { name: 'Ignored Tests', matchedStatuses: [Status.SKIPPED] },
          { name: 'Failed Tests', matchedStatuses: [Status.FAILED] },
          { name: 'Outdated Tests', matchedStatuses: [Status.BROKEN] }
        ],
        environmentInfo: {
          'OS Platform': `${os.platform()} ${os.arch()}`,
          'OS Version': os.version(),
          'Node Version': process.version
        }
      }
    ]);
  }
  
  return reporters;
}

export default defineConfig({
  timeout: 60000,
  testDir: './tests',
  fullyParallel: !process.env.LOCAL,
  forbidOnly: true,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.LOCAL ? undefined : 1,
  reporter: addReporters(),
  use: {
    actionTimeout: 10000,
    locale: 'es-ES', // Adjust to your locale
    headless: true,
    trace: 'on-first-retry',
    video: process.env.RECORD_VIDEO === 'TRUE' ? 'on' : 'off',
    screenshot: 'only-on-failure'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] }
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] }
    }
  ]
});
```

### 5. Environment Variables (.env.template)
```bash
# ===== ENVIRONMENT CONFIGURATION =====
NODE_ENV=DEV
LOCAL=TRUE
TESTS=@api|@ui|@others

# ===== PROJECT INFORMATION =====
JIRA_PROJECT_KEY=PROJECTKEY
JIRA_TICKET_ID=PROJECTKEY-123
APP_NAME=your-app-name

# ===== REPORTERS CONFIGURATION =====
REPORTER_GOOGLE_CHAT=FALSE
REPORTER_JIRA=FALSE
REPORTER_XRAY=FALSE
REPORTER_ALLURE=TRUE
RECORD_VIDEO=FALSE

# ===== JIRA INTEGRATION =====
JIRA_BASE_URL=https://yourcompany.atlassian.net
JIRA_USERNAME=your.email@company.com
JIRA_API_TOKEN=your_jira_api_token_here

# ===== XRAY INTEGRATION =====
QA_XRAY_CLIENT_ID=your_xray_client_id
QA_XRAY_CLIENT_SECRET=your_xray_client_secret

# ===== GOOGLE CLOUD CONFIGURATION =====
GCP_PROJECT=your-gcp-project-id
FILE_GOOGLE_CREDENTIALS=/path/to/service-account.json

# ===== GOOGLE CHAT WEBHOOK =====
GOOGLE_CHAT_WEBHOOK=https://chat.googleapis.com/v1/spaces/XXXXX/messages?key=XXXXX&token=XXXXX

# ===== EMAIL NOTIFICATION =====
EMAIL_NOTIFICATION=qa-team@company.com
SENDINBLUE_API_KEY=your_sendinblue_api_key

# ===== APPLICATION CREDENTIALS =====
QA_USER_ROBOT=test_user
QA_PASS_ROBOT=test_password

# ===== LAB ENVIRONMENT APIs =====
LAB_API_URL=https://lab-api.yourcompany.com
LAB_API_USERNAME=lab_admin
LAB_API_PASSWORD=lab_password

# ===== PRODUCTION ENVIRONMENT APIs =====
PROD_API_URL=https://prod-api.yourcompany.com
PROD_API_USERNAME=prod_admin
PROD_API_PASSWORD=prod_password

# ===== DATABASE CONFIGURATION =====
# LAB_MONGO_URI=mongodb://username:password@host:port/database_lab
# LAB_MONGO_DB=database_lab
# PROD_MONGO_URI=mongodb://username:password@host:port/database_prod
# PROD_MONGO_DB=database_prod

# ===== TEST CONFIGURATION =====
SKIP_MONGODB=false
API_ONLY_MODE=false
TARGET_STORE=001
```

---

## 🏗️ Architecture & Design Patterns

### 6. Page Object Model (POM)
**BasePage.ts** - Abstract base class for all pages:
```typescript
import { Locator, Page } from '@playwright/test';

export abstract class BasePage {
  protected page: Page;
  protected abstract mainTitle: Locator;
  protected abstract textTitle: string;
  protected abstract partialUrl: string;

  constructor(page: Page) {
    this.page = page;
  }

  baseUrl(): string {
    return String(process.env.WEB_URL);
  }

  protected async initNavigation(): Promise<void> {
    const url = this.baseUrl();
    console.log(`Navigating to: ${url}`);
    await this.page.goto(url, {
      timeout: 30000,
      waitUntil: 'load'
    });
  }

  abstract navigateTo(menuItem?: string): Promise<void>;

  protected async waitForTitleVisibility(): Promise<void> {
    await Promise.all([
      this.page.waitForLoadState('load'),
      this.mainTitle.waitFor({ state: 'visible' })
    ]);
  }

  async userOnPage(throwOnError: boolean = true): Promise<boolean> {
    const currentUrl = this.page.url();
    const isOnPage = currentUrl.includes(this.partialUrl);
    
    if (!isOnPage && throwOnError) {
      throw new Error(`Expected to be on ${this.partialUrl} but was on ${currentUrl}`);
    }
    
    return isOnPage;
  }
}
```

### 7. Service Layer Pattern
**AllStarApiService.ts** - Example API service:
```typescript
import { APIRequestContext, request } from '@playwright/test';

export interface Product {
  id: string;
  sku: number;
  name: string;
  price: number;
  stock: number;
}

export class AllStarApiService {
  private apiContext: APIRequestContext | null = null;
  private authToken: string | null = null;
  private baseUrl: string;
  private environment: 'LAB' | 'PROD';

  constructor(environment: 'LAB' | 'PROD') {
    this.environment = environment;
    this.baseUrl = process.env[`${environment}_API_URL`] || '';
    
    if (!this.baseUrl) {
      throw new Error(`${environment}_API_URL not configured`);
    }
  }

  async initialize(): Promise<void> {
    this.apiContext = await request.newContext({
      baseURL: this.baseUrl,
      extraHTTPHeaders: {
        'Content-Type': 'application/json'
      }
    });
    
    await this.authenticate();
  }

  private async authenticate(): Promise<void> {
    const username = process.env[`${this.environment}_API_USERNAME`];
    const password = process.env[`${this.environment}_API_PASSWORD`];
    
    const response = await this.apiContext!.post('/auth/login', {
      data: { username, password }
    });
    
    const data = await response.json();
    this.authToken = data.token;
  }

  async getProducts(storeId: string): Promise<Product[]> {
    const response = await this.apiContext!.get(`/stores/${storeId}/products`, {
      headers: {
        'Authorization': `Bearer ${this.authToken}`
      }
    });
    
    return await response.json();
  }

  async dispose(): Promise<void> {
    await this.apiContext?.dispose();
  }
}
```

### 8. Custom Fixtures
**Fixtures.ts** - Extend Playwright with custom fixtures:
```typescript
import { test as base } from '@playwright/test';
import { LDAPLoginPage } from '../pages/ldapAuthentication/LDAPLoginPage';
import { PetStoreApi } from '../apis/petStore/PetStoreApi';

export interface PageInstances {
  ldapLoginPage: LDAPLoginPage;
}

export interface ServiceInstances {
  petStoreApi: PetStoreApi;
}

export const test = base.extend<PageInstances & ServiceInstances>({
  page: async ({ page }, use) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await use(page);
  },
  
  ldapLoginPage: async ({ page }, use) => {
    const loginPage = new LDAPLoginPage(page);
    await use(loginPage);
  },
  
  petStoreApi: async ({}, use) => {
    const api = new PetStoreApi();
    await use(api);
    await api.dispose();
  }
});

export { expect } from '@playwright/test';
```

---

## 📊 Reporting & Integrations

### 9. Custom Reporter - JiraReporter.ts
```typescript
import { Reporter, TestCase, TestResult, FullResult } from '@playwright/test/reporter';
import { JiraApiClient } from '../utils/JiraApiClient';

export default class JiraReporter implements Reporter {
  private testResults: any[] = [];
  private jiraClient: JiraApiClient | null = null;

  constructor() {
    console.log('🎯 JIRA Reporter initialized');
    this.initializeJiraClient();
  }

  private initializeJiraClient(): void {
    const config = {
      baseUrl: process.env.JIRA_BASE_URL!,
      username: process.env.JIRA_USERNAME!,
      apiToken: process.env.JIRA_API_TOKEN!,
      projectKey: process.env.JIRA_PROJECT_KEY!,
      ticketId: process.env.JIRA_TICKET_ID!
    };
    
    if (config.baseUrl && config.username && config.apiToken) {
      this.jiraClient = new JiraApiClient(config);
    }
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    this.testResults.push({
      testName: test.title,
      status: result.status.toUpperCase(),
      duration: result.duration,
      error: result.error?.message
    });
  }

  async onEnd(result: FullResult): Promise<void> {
    if (!this.jiraClient) {
      console.log('⚠️ JIRA client not configured');
      return;
    }

    const summary = {
      total: this.testResults.length,
      passed: this.testResults.filter(t => t.status === 'PASSED').length,
      failed: this.testResults.filter(t => t.status === 'FAILED').length,
      executionDate: new Date().toISOString()
    };

    await this.jiraClient.postTestResults(summary, this.testResults);
    console.log('✅ Test results posted to JIRA');
  }
}
```

### 10. Google Chat Notification Service
```typescript
import axios from 'axios';

export class GoogleChatNotificationService {
  private webhookUrl: string;

  constructor() {
    this.webhookUrl = process.env.GOOGLE_CHAT_WEBHOOK || '';
  }

  async sendNotification(summary: any): Promise<void> {
    if (!this.webhookUrl) {
      console.log('⚠️ Google Chat webhook not configured');
      return;
    }

    const message = {
      text: `🧪 *Test Execution Summary*\n` +
            `✅ Passed: ${summary.passed}\n` +
            `❌ Failed: ${summary.failed}\n` +
            `⏭️ Skipped: ${summary.skipped}\n` +
            `📊 Total: ${summary.total}`
    };

    await axios.post(this.webhookUrl, message);
    console.log('✅ Notification sent to Google Chat');
  }
}
```

---

## 🧪 Test Structure & Best Practices

### 11. Test Example - Integration Test
```typescript
import { test, expect } from '@playwright/test';
import { AllStarApiService } from '../../src/services/AllStarApiService';
import { DataComparisonService } from '../../src/utils/DataComparisonService';

test.describe('AllStar Integration Tests', () => {
  let labApiService: AllStarApiService;
  let prodApiService: AllStarApiService;
  let comparisonService: DataComparisonService;

  test.beforeAll(async () => {
    console.log('🚀 Initializing services...');
    
    labApiService = new AllStarApiService('LAB');
    prodApiService = new AllStarApiService('PROD');
    comparisonService = new DataComparisonService();
    
    await Promise.all([
      labApiService.initialize(),
      prodApiService.initialize()
    ]);
    
    console.log('✅ Services initialized');
  });

  test.afterAll(async () => {
    await Promise.all([
      labApiService.dispose(),
      prodApiService.dispose()
    ]);
  });

  test('TC01 - Compare LAB vs PROD products', {
    tag: ['@integration', '@comparison']
  }, async () => {
    const storeId = process.env.TARGET_STORE || '001';
    
    const [labProducts, prodProducts] = await Promise.all([
      labApiService.getProducts(storeId),
      prodApiService.getProducts(storeId)
    ]);

    const comparison = comparisonService.compare(labProducts, prodProducts);
    
    expect(comparison.mismatches).toHaveLength(0);
    expect(comparison.missingInProd).toHaveLength(0);
  });
});
```

### 12. Test Tags & Organization
Use tags for filtering and organizing tests:
```typescript
test('Test name', { tag: ['@api', '@smoke', '@critical'] }, async () => {
  // Test implementation
});
```

Run tests by tags:
```bash
# Run only API tests
npx playwright test --grep @api

# Run smoke tests
npx playwright test --grep @smoke

# Exclude flaky tests
npx playwright test --grep-invert @flaky
```

---

## 🚀 CI/CD Integration

### 13. GitHub Actions Workflow
**.github/workflows/ci.yml**:
```yaml
name: Playwright Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]
  schedule:
    - cron: '0 2 * * 1-5'  # Run at 2 AM on weekdays

jobs:
  test:
    timeout-minutes: 60
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Install Playwright Browsers
        run: npx playwright install --with-deps
      
      - name: Run Playwright tests
        env:
          JIRA_API_TOKEN: ${{ secrets.JIRA_API_TOKEN }}
          GOOGLE_CHAT_WEBHOOK: ${{ secrets.GOOGLE_CHAT_WEBHOOK }}
          LAB_API_PASSWORD: ${{ secrets.LAB_API_PASSWORD }}
          PROD_API_PASSWORD: ${{ secrets.PROD_API_PASSWORD }}
        run: npm test
      
      - name: Upload Playwright Report
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 30
      
      - name: Generate Allure Report
        if: always()
        run: npm run allure:generate
      
      - name: Upload Allure Report
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: allure-report
          path: allure-report/
```

---

## 📚 Documentation Requirements

### 14. Essential Documentation Files

**README.md** - Main documentation with:
- Project description and purpose
- Installation instructions
- Environment setup guide
- How to run tests
- Project structure overview
- Contributing guidelines
- Troubleshooting section

**QA-HANDOVER-GUIDE.md** - For team transitions:
- Framework architecture explanation
- Key design patterns used
- How to add new tests
- How to add new services
- Reporting system overview
- Common issues and solutions

**TEAM-CREDENTIALS-SETUP.md** - Credential management:
- How to get Jira API tokens
- How to set up Google Chat webhooks
- How to configure Xray integration
- Environment variable reference

**QUICK-REFERENCE.md** - Common commands:
```markdown
# Common Commands

## Run all tests
npm test

## Run specific tag
npx playwright test --grep @api

## Run in headed mode
npx playwright test --headed

## Debug mode
npx playwright test --debug

## Generate report
npm run report

## Lint code
npm run lint

## Format code
npm run format
```

---

## 🔒 Security & Best Practices

### 15. Security Considerations
1. **Never commit sensitive data**:
   - Add `.env` to `.gitignore`
   - Use `.env.template` for documentation
   - Store secrets in CI/CD secrets or vault

2. **Use environment variables for all credentials**

3. **Implement proper error handling**:
```typescript
try {
  await apiService.getData();
} catch (error) {
  console.error('Failed to fetch data:', error.message);
  throw error;
}
```

4. **Validate configuration on startup**:
```typescript
class ConfigService {
  validateConfig(): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (!process.env.LAB_API_URL) {
      errors.push('LAB_API_URL is required');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}
```

### 16. Code Quality Tools
- **ESLint**: Code linting
- **Prettier**: Code formatting
- **Husky**: Git hooks for pre-commit checks
- **lint-staged**: Run linters on staged files only

**.eslintrc.json**:
```json
{
  "parser": "@typescript-eslint/parser",
  "extends": [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "prettier"
  ],
  "rules": {
    "no-console": "off",
    "@typescript-eslint/no-explicit-any": "warn",
    "@typescript-eslint/explicit-function-return-type": "off"
  }
}
```

---

## 🎓 Implementation Steps

### 17. Step-by-Step Setup Guide

1. **Initialize Project**:
```bash
mkdir your-project-name && cd your-project-name
npm init -y
npm install --save-dev @playwright/test typescript @types/node
npm install dotenv axios date-fns
npx playwright install
```

2. **Configure TypeScript**:
```bash
npx tsc --init
```

3. **Create folder structure**:
```bash
mkdir -p src/{pages,apis,reporters,utils,resources}
mkdir -p tests/{api,ui,integration}
mkdir -p .github/workflows
```

4. **Install dev dependencies**:
```bash
npm install --save-dev eslint prettier husky lint-staged
npm install --save-dev @typescript-eslint/parser @typescript-eslint/eslint-plugin
npm install --save-dev allure-playwright allure-commandline
```

5. **Configure git hooks**:
```bash
npx husky init
echo "npm run lint && npm run format" > .husky/pre-commit
```

6. **Create configuration files**:
- playwright.config.ts
- tsconfig.json
- eslint.config.mjs
- .prettierrc.json
- .env.template

7. **Implement base classes**:
- BasePage.ts
- ApiService.ts
- Fixtures.ts

8. **Create reporters**:
- TimestampedReporter.ts
- JiraReporter.ts
- GoogleChatReporter.ts

9. **Write first test**:
```typescript
import { test, expect } from '@playwright/test';

test('smoke test', async ({ page }) => {
  await page.goto('https://example.com');
  await expect(page).toHaveTitle(/Example/);
});
```

10. **Run tests**:
```bash
npx playwright test
npx playwright show-report
```

---

## 📈 Advanced Features

### 18. Data-Driven Testing
```typescript
const testData = [
  { store: '001', expected: 100 },
  { store: '002', expected: 150 },
  { store: '003', expected: 200 }
];

for (const data of testData) {
  test(`Validate store ${data.store}`, async () => {
    const products = await api.getProducts(data.store);
    expect(products.length).toBe(data.expected);
  });
}
```

### 19. Parallel Execution Control
```typescript
// Run tests in serial
test.describe.configure({ mode: 'serial' });

// Run with specific workers
// In playwright.config.ts
workers: process.env.CI ? 4 : undefined
```

### 20. Visual Regression Testing
```typescript
test('visual test', async ({ page }) => {
  await page.goto('https://example.com');
  await expect(page).toHaveScreenshot('homepage.png');
});
```

---

## 🎯 Key Deliverables Checklist

### 21. Must-Have Components
- ✅ Playwright configuration with multiple reporters
- ✅ TypeScript configuration
- ✅ Page Object Model structure
- ✅ Service layer for APIs
- ✅ Custom fixtures
- ✅ At least 3 custom reporters (Jira, Google Chat, Timestamped)
- ✅ Environment variable management
- ✅ CI/CD pipeline (GitHub Actions)
- ✅ Comprehensive README
- ✅ Code quality tools (ESLint, Prettier, Husky)
- ✅ Test tagging system
- ✅ Multi-environment support (LAB, PROD)
- ✅ Data export utilities (JSON, CSV)
- ✅ Error handling and logging
- ✅ Docker support (Dockerfile)

### 22. Optional Enhancements
- Allure reporting
- Xray integration
- Email notifications
- MongoDB integration
- API mocking
- Performance testing
- Accessibility testing
- Visual regression testing
- Test data generation
- Database utilities

---

## 📞 Support & Maintenance

### 23. Maintenance Guidelines
- Keep Playwright and dependencies updated
- Review and refactor tests quarterly
- Monitor test execution times
- Archive old test results
- Update documentation with changes
- Review and optimize CI/CD pipelines
- Regular security audits of dependencies

---

## 🔗 Useful Resources
- [Playwright Documentation](https://playwright.dev)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [Allure Reports](https://docs.qameta.io/allure/)
- [Jira REST API](https://developer.atlassian.com/cloud/jira/platform/rest/v3/)
- [Google Chat API](https://developers.google.com/chat)

---

## 💡 Final Notes

This prompt provides a complete blueprint for building an enterprise-grade test automation framework. Customize it based on your company's specific needs:

- Replace API endpoints with your application's APIs
- Adjust environment configurations
- Modify reporting integrations
- Add company-specific utilities
- Implement domain-specific test patterns

**Remember**: Start small, iterate, and gradually add complexity as the team becomes comfortable with the framework.

---

**Prompt Version**: 1.0  
**Last Updated**: December 2025  
**Complexity Level**: Enterprise/Advanced  
**Estimated Setup Time**: 2-4 weeks for complete implementation
