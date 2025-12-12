# LMES-PDP-OFFERDISM-QABACK-UI

> [!CAUTION]
> Don't forget to configure your ".env" file with the corresponding parameters or the project will fail to run.

# <img src="./assets/playwrightLogo.svg" alt="playwrightLogo" width="50" height="50" /> Description

Repository to start your own project and automation testing with Playwright.

### Summary

- [LMES-PDP-OFFERDISM-QABACK-UI](#LMES-PDP-OFFERDISM-QABACK-UI)
- [ Description](#-description)
    - [Summary](#summary)
- [Getting started](#getting-started)
    - [Playwright installation](#playwright-installation)
    - [DevOps required](#devops-required)
    - [Defining environment variables](#defining-environment-variables)
        - [Mandatory variables](#mandatory-variables)
        - [Common variables](#common-variables)
    - [Xray integration](#xray-integration)
        - [XRay integration with LMES](#xray-integration-with-lmes)
        - [XRay integration with ADEO](#xray-integration-with-adeo)
- [Start testing](#start-testing)
    - [How to execute tests ?](#how-to-execute-tests-)
    - [🧭 Page Object Model Structure](#-page-object-model-structure)
        - [🔧 Base Class: `BasePage`](#-base-class-basepage)
        - [🏠 Example Abstract Home Page: `PartnershipPage`](#-example-abstract-home-page-partnershippage)
        - [🧩 Example Concrete Pages](#-example-concrete-pages)
    - [❌✅ Preconditions](#-preconditions)
        - [🧠 Purpose](#-purpose)
        - [🧱 Structure](#-structure)
            - [🔖 Naming Convention](#-naming-convention)
        - [🧪 Usage](#-usage)
        - [📦 Best Practices](#-best-practices)
- [Deleting your project](#deleting-your-project)

# Getting started

## Playwright installation

Installing the required packages by running this command in terminal:

```
npm install
```

Installing the required browsers for Playwright:

```
npx playwright install
```

## DevOps required

Just instantiating this starter is not enough to be able to run it in CI/CD. You need to [open an issue to DevOps](https://github.com/adeo/lmes-devops-requests/issues/new/choose) requesting them to create the needed infrastructure.
**Some** of the things they should create are:

- A Goggle Cloud project (if it doesn't exist yet)
- A _QA-only_ service account
- A _QA-only_ bucket to upload the test reports

These things are created just once per application (not per repository). If you already use those things in your project, maybe they don't need to be created again.

## Defining environment variables

In the next steps we'll be defining environment variables.
You should define them in [Vault](https://vault.factory.adeo.cloud/ui/) to be used at the GitHub workflows. A vault repository should have been created for your project when you used this starter.

However, when coding in local, you should define these variables in a `.env` file in the root folder or your project. This starter uses [dotenv](https://github.com/motdotla/dotenv) package for managing the environment variables. This means the variables you define in your `.env` file will be used, unless there is an environment variable with the same name, that will be the case when running the tests in CI/CD.

Please, be sure of never uploading your `.env` file to GitHub, as is defined by default at the `.gitignore` file.

### Mandatory variables

This variables should be defined for all projects

```dotenv
LOCAL="TRUE"
RECORD_VIDEO="TRUE"
APP_NAME="APP_NAME"
GCP_PROJECT="GCP_PROJECT"
FILE_GOOGLE_CREDENTIALS="/opt/vault_secrets/sa.json"
TESTS="@api|@ui"
EMAIL_NOTIFICATION="EMAIL_NOTIFICATION"
QA_USER_ROBOT=""
QA_PASS_ROBOT=""
REPORTER_ALLURE="FALSE"
```

`LOCAL` is a local variable to print the logs with sensitive information in your local, use this in your projects to print information that should be available in your local to validate it.

`RECORD_VIDEO` is a variable that should be set to `TRUE` if you want to record video for every UI test and attach that video to your Playwright/Allure reports.

`APP_NAME` is the name of the GitHub repository, for example `lmes-hf3p-aumtl-qatest-jb`

`GCP_PROJECT` is the name of the project at Google Cloud. It should be defined _by environment_. [More info](https://jira.adeo.com/confluence/display/RLO/Configuring+and+exploiting+automatic+reporting)

`FILE_GOOGLE_CREDENTIALS` is the path of the Google Cloud credentials files. DevOps should provide this variable, but it is usually equals to `/opt/vault_secrets/sa.json`

`TESTS` are the tags to run the tests for, separated by the pipeline character (|). The tags are [defined for each test in playwright](https://dev.to/playwright/tagging-your-playwright-tests-3omm) this way:

```typescript
test(`ITLAKAA-241- Add a new pet to the Pet Store`, { tag: ['@api', '@petStore', '@AddNewPetToStore'] }, async () => {});
```

`EMAIL_NOTIFICATION` is an email address where an email will be sent every time the (turbine's) job is started.

`REPORTER_ALLURE` is a variable that should be `TRUE` if you want to get an allure report with details for your project.

### Common variables

There are some environment variables stored in a [common repository](https://vault.factory.adeo.cloud/ui/vault/secrets/secret/kv/common-qa%2Fcommon). These variables are duplicated in each project by a DevOps process when the project is created. So these variables should exist in your project's vault, but you should not enter them manually. They should be created (duplicated) by DevOps.

- `QA_USER_ROBOT` and `QA_PASS_ROBOT` are the robot user LDAP credentials that allow you to skip the Ping ID authentication.
- `QA_LMES_XRAY_CLIENT_ID` and `QA_LMES_XRAY_CLIENT_SECRET` are the OAuth2 credentials used by LMES' XRay, so we can send the reports automatically.

When working locally, you should define them in your `.env` file. Please check their value in the [vault's common repository](https://vault.factory.adeo.cloud/ui/vault/secrets/secret/kv/common-qa%2Fcommon) instead of asking them and passing them by chat or email.

## Xray integration

In order to match the test script with the corresponding test in Jira, the Test Case ID should be added to the test description as a prefix, as shown in the
example below

```typescript
test('ITELMO-1234- Create an order in Pyxis', async () => {});
```

**Common environment variables**

These environment variables should be defined for XRAY for both LMES and ADEO XRAY/Jira.

```dotenv
REPORTER_XRAY="TRUE"
XRAY_TEST_EXECUTION_LABELS="Automation,Test,Playwright"
JIRA_PROJECT_ID=""
JIRA_PROJECT_KEY=""
JIRA_TEST_PLAN_KEY=""
JIRA_TEST_ASSIGNEE=""
BUCKET_URL="https://console.cloud.google.com/storage/browser"
```

`XRAY_ENABLE` should be `TRUE` for sending reports to XRay. It can be useful to set it `FALSE` while you start coding locally, until the tests are done.

`XRAY_TEST_EXECUTION_LABELS` are the labels to add to every test execution JIRA issue created. It's a list separated by commas. For example `Automation,Test,Playwright`

`JIRA_PROJECT_ID` is the numeric ID of your JIRA project. You can find it calling [LMES](https://leroymerlines.atlassian.net/rest/api/2/project) or
[ADEO](https://jira.adeo.com/rest/api/2/project) `/rest/api/2/project` API endpoint, and searching for your project.

`JIRA_PROJECT_KEY` is the code of your issues in Jira. For example, if your project has Jira issues called like `ITLAKAA-256`, the `JIRA_PROJECT_KEY` is `ITLAKAA`.

`JIRA_TEST_PLAN_KEY` is the code of a **test plan** you created, so all the test executions created automatically by Playwright will be linked to it. For example, `ITLAKAA-255`

`JIRA_TEST_ASSIGNEE` is the code of an **assignee** in your tests. In ADEO this value is normally your `LDAP` but in LMES this can be obtained in the URL from your JIRA profile like the following image.
<img src="./assets/jira_assignee.png" alt="jira assignee" />

`BUCKET_URL` is the base URL where the reports are uploaded. Usually it will always be `https://console.cloud.google.com/storage/browser`

> [!IMPORTANT]
> Remember to talk with your team to provide ADMIN rights to the robot user for your JIRA project. This is necessary for it to write and edit the status of your tests.

### XRay integration with LMES

These are the environment variables needed to send the XRAY Results to LMES Jira:

```dotenv
XRAY_BASE_URL="https://us.xray.cloud.getxray.app/api/"
XRAY_TEST_EXECUTION_ISSUE_TYPE="11731"
XRAY_AUTH_ENDPOINT="v1/authenticate"
XRAY_IMPORT_ENDPOINT="v1/import/execution/multipart"
QA_LMES_XRAY_CLIENT_ID="QA_LMES_XRAY_CLIENT_ID"
QA_LMES_XRAY_CLIENT_SECRET="QA_LMES_XRAY_CLIENT_SECRET"
```

`QA_LMES_XRAY_CLIENT_ID` and `QA_LMES_XRAY_CLIENT_SECRET` are also needed, but they should come from the [common variables](#common-variables).

### XRay integration with ADEO

These are the environment variables needed to send the XRAY Results to ADEO's Jira:

```dotenv
XRAY_BASE_URL="https://jira.adeo.com/rest/raven/"
XRAY_IMPORT_ENDPOINT="2.0/import/execution/multipart"
XRAY_TEST_EXECUTION_ISSUE_TYPE="10202"
JIRA_PERSONAL_TOKEN="JIRA_PERSONAL_TOKEN"
```

`JIRA_PERSONAL_TOKEN` is a token you create yourself at ADEO's Jira as described at [Atlassian documentation](https://support.atlassian.com/atlassian-account/docs/manage-api-tokens-for-your-atlassian-account/)

## Google Chat integration

If you want to get a visual text report in a Google chat, you can configure the following variables.

```dotenv
REPORTER_GOOGLE_CHAT="TRUE"
GOOGLE_CHAT_WEBHOOK=""
```

`GOOGLE_CHAT_WEBHOOK` is a webhook generated in your desired chat that would allow you to connect this project report to your desired Google chat. To create a Google chat webhook, you can follow the steps in the next gif:
<img src="./assets/google_create_webhook.gif" alt="google create webhook" />

# Start testing

## How to execute tests ?

The tests can be run in different Environments (INT/PRE).

To run the tests locally, you need to create an `.env` file in the root folder. This file is not uploaded to GitHub.
The minimal config for this file is:

```dotenv
PET_STORE_API_URL="https://petstore.swagger.io"
PET_STORE_API_VERSION="v2"
PET_STORE_API_PATH_FIND_BY_STATUS="/pet/findByStatus?status={STATUS}"
PET_STORE_API_PATH_ADD_NEW_PET="/pet"
PET_STORE_API_PATH_UPDATE_PET="/pet"
WEB_URL="https://partnership-pre.leroymerlin.es/home/orders/prepare"
```

Then you can run the following command to run your tests:

```
npm run test
```

To generate Allure Report (Remember to Install Allure Previously):

```
npm run report
```

---

> If you want to personalize which tests you want to run you can go to the "package.json" file and edit the "test" parameter and put there the TAG which you want to execute.

---

## 🧭 Page Object Model Structure

This project follows the **Page Object Model (POM)** design pattern for structuring UI tests with [Playwright](https://playwright.dev/). The goal is to provide **abstraction, reusability, and maintainability** for page interactions in automated tests.

### 🔧 Base Class: `BasePage`

The `BasePage` class serves as the **foundation** for all page classes. It encapsulates common logic such as:

- Navigation to the base application URL.
- Waiting for page load and title visibility.
- Validating that the user is on the expected page.

```ts
abstract class BasePage {
  protected page: Page;
  protected abstract mainTitle: Locator;
  protected abstract textTitle: string;
  protected abstract partialUrl: string;

  constructor(page: Page) { ... }

  baseUrl(): string { ... }

  protected async initNavigation(): Promise<void> { ... }

  abstract navigateTo(menuItem?: string): Promise<void>;

  protected async waitForTitleVisibility(): Promise<void> { ... }

  async userOnPage(throwOnError: boolean = true): Promise<boolean> { ... }
}
```

This structure enables all extending pages to inherit consistent and reliable functionality.

---

### 🏠 Example Abstract Home Page: `PartnershipPage`

`PartnershipPage` extends `BasePage` and acts as the **abstract parent class for functional areas** of the Order Application such as:

- Order History
- Prepare Order
- Supplier Management

It provides:

- Logic for navigation using the hamburger menu.
- Dynamic selection of menu options based on labels.
- Improved control flow and error handling during navigation.

```ts
abstract class PartnershipPage extends BasePage {
  private readonly hamburgerMenu: Locator;
  private readonly hamburgerMenuOption: (menuOption: string) => Locator;

  constructor(page: Page) { ... }

  getTitle(): string { ... }
  // Method to navigate to base url or navigate using application menu
  async navigateTo(menuItem?: string): Promise<void> { ... }

  async selectMenuOption(menuOption: string): Promise<void> { ... }
}
```

---

### 🧩 Example Concrete Pages

These pages extend `PartnershipPage` and implement the required abstract properties and potentially custom methods:

- `OrderHistoryPage`
- `PrepareOrderPage`
- `SupplierManagementPage`

Each of these classes will define:

- `mainTitle`: The main locator representing the page title.
- `textTitle`: The text expected to be contained in the page title
- `partialUrl`: A unique string that should be present in the URL when navigate to page.

Example usage:

```ts
export class OrderHistoryPage extends PartnershipPage {
    protected mainTitle = this.page.locator('h5');
    protected textTitle = 'Order History';
    protected partialUrl = '/order-history';

    constructor(page: Page) {
        super(page);
    }
}
```

## ❌✅ Preconditions

Preconditions are reusable setup steps used to ensure the application is in the correct state before running a test.

### 🧠 Purpose

- Ensure test environment is ready
- Prepare required data or actions
- Improve test reliability
- Add traceability and visibility in test reports (e.g., Allure)

---

### 🧱 Structure

A typical precondition:

- Has a unique `preconditionNum` related with a Jira Issue of Precondition type
- Wraps a `try/catch` block
- Reports success/failure using `preconditionMessage`

---

#### 🔖 Naming Convention

| Field            | Description                                  |
| ---------------- | -------------------------------------------- |
| `preconditionId` | Unique identifier (e.g., `MOD-001`)          |
| `message`        | Clear description of what the step validates |
| `error`          | Optional error passed to the reporter        |

### 🧪 Usage

Use preconditions at the beginning of your test flow:

```ts
test.beforeEach(async ({ preconditionsEach }) => {
    // ------------- SET ENVIRONMENT FOR TESTS -------------
    await preconditionsEach.testOnlyRunInEnv();
    // -----------------------------------------------------
    // Configure all the Allure Report Information
    await preconditionsEach.allureReportIsReady('Partnership', {
        'User LDAP': `${TestConstants.LDAP_USER}`,
        Environment: `${TestConstants.CONFIG_ENVIRONMENT}`,
    });
    await preconditionsEach.userOnPartnershipPage();
});
```

---

### 📦 Best Practices

- Keep preconditions **short and focused**
- Reuse across test cases
- Document their purpose and ID
- Always report result to `preconditionMessage`

---

# Deleting your project

You can delete this repository and all the created infrastructure automatically from the [Starter Hub](https://starterhub.priv.mutu.adeo.cloud/app/home) (VPN required).
Just click on the 3 dots (...) next to your project name and select **Delete**.
<img src="./assets/delete_project.jpg" alt="delete project dropdown" />

Currently, this procedure is failing, and the project is not fully deleted, showing this error:
<img src="./assets/delete_project_error.jpg" alt="delete project error" />

If this happens, please [open an Issue to DevOps](https://github.com/adeo/lmes-devops-requests/issues/new/choose). You can use [this example](https://github.com/adeo/lmes-devops-requests/issues/4413) as a template.

## 💡 Best Practices

We have created a Best Practices document, agreed upon by the team, to ensure our code follows recommended standards and maintains high quality. These best practices cover everything from coding guidelines and test structure to pull request (PR) recommendations.
You can see this document here: [Best Practices Documentation](./docs/best-practices.md)

## 🐺 Husky

To automate these checks as much as possible and help maintain clean code, we have added the Husky tool.
Husky allows us to add Git hooks that are triggered during certain Git commands (currently commit and push), automating various code checks to make our workflow smoother. You can find the installation and usage guide for Husky here: [Husky Documentation](./docs/using-husky.md)
