# ✅ Best Practices for Automated Testing using Playwright Starter

This document establishes best practices for creating and reviewing Pull Requests focused on E2E testing using Playwright.
This is a living document and I encourage you to contribute to it with what you think is necessary, with consensus and through a PR (of course! 😜)

---

## 🎯 Scope

This repository contains **only automated E2E / API tests**. It should not include:

- Feature development.
- Business logic (apart from test-specific logic).
- Unit tests.

---

## 📋 Pre-push Checklist

Before submitting a Pull Request, make sure that:

- [ ] There is no sensitive data (users, passwords, tokens) in the code (remember to use Vault for this data)
- [ ] The `.env` file and other secrets are in `.gitignore`
- [ ] All tests pass locally (`npx playwright test` or `npm test`)
- [ ] There are no TypeScript compilation errors (`npx tsc --noEmit`)
- [ ] There are no linting errors (`npm run lint`)
- [ ] The code is formatted (`npm run format` or `npx prettier --check .`)
- [ ] There are no unused imports (checked with ESLint or plugins like `eslint-plugin-unused-imports`)
- [ ] There are no unused variables or functions
- [ ] There is no unnecessary commented code
- [ ] Page Object Models follow best practices (getters for locators, clear methods, no business logic, you can see this more extensively below).
- [ ] Test and method names are descriptive
- [ ] Dependencies are up to date and there are no unnecessary packages
- [ ] Test reports (Allure, Xray, etc.) are generated correctly
- [ ] You have pulled from the develop branch and resolved possible conflicts
- [ ] The commit includes a clear and descriptive message (_ToDo: see if we can have a commit/push template_)

---

## 🔍 Selectors:

### ✅ Preferred (from highest to lowest robustness):

1.  **`data-testid`, `data-test`, `data-test-id` or similar**

- Ideal for automation.
- Can be defined in the Playwright configuration file `testIdAttribute: '<your-selector>'`
- **ToDo**: we should choose a unique and common selector for all teams.
- _Examples:_ `page.getByTestId('login-button')` or `locator("[data-testid='my-selector']");`

2.  **Accessible roles (`getByRole`) with filters**

- Provide good maintainability.
- Easy readability.
- Eventually you can use a `name` to give greater robustness and uniqueness to the selector.
- _Example:_ `page.getByRole('button', { name: 'Continue' })`

3.  **CSS with clear structure (stable classes, ids)**

- WARNING! Only if classes are not dynamic
- _Examples:_ `page.locator('.myclass')` or `page.locator('#myId')`.

### 🚫 Let's try to avoid:

- `.btn.btn-primary:nth-child(3)` : try to avoid indices
- `input[type="text"]` : (without context)
- **XPath:** While Playwright allows `page.locator('//xpath')`, it is recommended to **avoid XPath** except in cases where there are no reliable alternatives.
- If you use them, document **why** and make sure they are as robust as possible. It is also recommended to associate it with a "ToDo" and change them when possible.

---

## 🧱 Page Object Model (POM)

The pattern used in our tests will be the Page Object Model (POM for friends) which helps separate test logic from interaction logic.

Let's see some best practices:

✅ **Do**:

- **Encapsulate selectors and interaction logic:**  
  Use getters for locators and methods for actions and validations on the page or component.
- **Keep methods simple and reusable:**  
  Each method should perform a clear action (open a drawer, select a filter, etc.).
- **Include assertions only to validate UI state before/after an action:**  
  For example, wait for a button to be visible before clicking.
- **Avoid business logic in the POM:**  
  The POM should focus on UI interaction, not business rules.
- **Name methods and getters descriptively:**  
  Use names that clearly explain what they do (for example, openFilterDrawer, selectAndApplyDefaultFilter).
- **Make the constructor always receive the Page instance:**  
  This ensures that each POM instance operates on the correct page.
- **Group reusable helpers in the POM:**  
  If an action is repeated in many tests, turn it into a POM method.

🚫 **Don't**:

- **Don't put test logic (like business asserts) in the POM:**  
  Business checks should be in the tests, not in the POM.
- **Avoid using global variables or mutable state in the POM:**  
  Each instance should be independent and not share unexpected state.
- **Don't mix selectors and test logic in the tests:**  
  Tests should call POM methods, not interact directly with selectors.
- **Don't abuse assertions in every method:**  
  Only validate what's necessary for action robustness, don't overload the POM with unnecessary asserts.
- **Don't make methods too generic or ambiguous:**  
  Methods like `doSomething()` or `handleAction()` are not clear or maintainable.

---

## 🥋 General Recommendations

🔁 **DRY: Don't Repeat Yourself**
Apply the DRY principle to maintain clean and reusable code.

🪄 **Avoid magic numbers/strings**
Don't hardcode numbers or strings, store them in variables or constants with a clear name that clearly indicates what that value is.

🕵🏻‍♂️ **Always use typing and avoid using `any`**
One of TypeScript's pillars is typing... **use it**!! And if you find yourself "forced" to use `any`, prioritize the use of `unknown`.

✅ **Group and centralize:**
Selectors.
Common logic (navigation, login, filtering, searches).
Mocks, static data, etc.

🎭 **Use Playwright's power:**
Playwright fixtures (test.use, test.beforeEach) to prepare the environment.
Use screenshots or videos to facilitate result tracking.
Use debug mode when something fails and you can't find the "why".
Use the integrated selector locator, it works great!
Remember that Playwright has automatic waiting, don't use waiters or sleepers.

🧪 **Test Structure:**

- Each test should reflect a clear user intention.
- Use test.describe() to group related tests.
- Each test should be within a `test(<title>)`.
- Use `test.step()` for each step within each test, for greater clarity in reports and logs. It will also provide more reading clarity.
- Avoid dependencies between tests: they should be able to run individually.

### 📝 Pull Request Template

_To be defined_

### 🛠️ Recommended Tools

- Official Playwright plugin for VSCode: https://marketplace.visualstudio.com/items?itemName=ms
