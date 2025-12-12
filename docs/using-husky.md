# Husky Pre-commit and Pre-push Hooks Manual

## Overview

This repository includes **Husky Git hooks** configured to enhance code quality and maintain development workflow standards. The hooks are pre-configured and will automatically validate your code before commits and pushes, working in conjunction with ESLint configuration to ensure comprehensive quality gates and with Prettier to ensure to have the same Code Style accross the team.

## 🛠️ Initial Setup

### 1. Install Dependencies

After cloning this repository template, install the required dependencies:

```bash
npm install
```

### 2. Initialize Husky

Husky needs to be initialized in your new repository:

```bash
# Initialize Husky hooks
npx husky init

# Or run the prepare script
npm run prepare
```

### 3. Verify Installation

Check that hooks are properly installed:

```bash
# Verify Husky directory exists
ls -la .husky/

# Should show:
-rwxr-xr-x
# as file rights on both files (`pre-commit` and `pre-push`)
```

## 📦 Dependencies Explained

Core dependencies

### 1. Husky (`^9.1.7`)

- **Purpose**: Git hooks management.
- **Function**: Executes scripts before git operations (commit, push, etc.).
- **Configuration**: Hooks located in `.husky` directory.

### 2. lint-staged (`^15.4.3`)

- **Purpose**: Run linters only on staged files.
- **Function**: Applies ESLint and Prettier only to files being committed.
- **Performance**: Faster than running on entire code.

### 3. ESLint (`^9.30.1`)

- **Purpose**: JavaScript/TypeScript code linting.
- **Function**: Identifies and fixes code quality issues.
- **Configuration**: eslint.config.js

### 4. Prettier (`^3.6.2`)

- **Purpose**: Code formatting.
- **Function**: Ensures consistent code style accross the team.
- **Integration**: Works with ESLint via `eslint-plugin-prettier`.

ESLint related dependencies

### @typescript-eslint/eslint-plugin (`^8.37.0`)

- **Purpose**: TypeScript-specific ESLint rules.
- **Function**: Provides type-aware linting for TypeScript files.

### @typescript-eslint/parser (`^8.35.1`)

- **Purpose**: TypeScript parser for ESLint.
- **Function**: Enables ESLint to understand TypeScript syntax.

### eslint-plugin-prettier (`^5.5.1`)

- **Purpose**: Integrates Prettier with ESLint.
- **Function**: Shows Prettier formatting issues as ESLint errors.

### eslint-plugin-unused-imports (`^4.1.4`)

- **Purpose**: Detects and removes unused imports.
- **Function**: Automatically cleans up unnecessary import statements.

### eslint-config-prettier (`^10.1.8`)

- **Purpose**: Disables ESLint formatting rules.
- **Function**: Prevents conflicts between ESLint and Prettier formatting.

## ⚙️ ESLint Configuration

The ESLint configuration implements multiple quality gates that work together with the Husky hooks. Check them on [`eslint.config.mjs`](../eslint.config.mjs) file.
Here you have more info about that:

### 1. Code Quality Rules

- **`no-console`**: Warns about console statements (aligns with pre-commit sensitive data check).
- **`no-debugger`**: Prevents debugger statements in production code.
- **`@typescript-eslint/no-explicit-any`**: Encourages proper typing.

### 2. Import Management

- **`unused-imports/no-unused-imports`**: Automatically removes unused imports.
- **`unused-imports/no-unused-vars`**: Warns about unused variables.
- **Disabled standard unused-vars rules**: Prevents conflicts with unused-imports plugin.

### 3. Formatting Integration

- **`prettier/prettier`**: Shows Prettier issues as ESLint errors.
- **Disabled conflicting rules**: Prevents ESLint formatting conflicts with Prettier.

### 4. TypeScript Specific

- **TypeScript parser**: Enables type-aware linting
- **Recommended TypeScript rules**: Provides TypeScript best practices.
- **Module boundary types**: Flexible configuration for project needs

## 🔍 Pre-commit Hook

**File:** [`pre-commit`](../.husky/pre-commit)

### What it does:

1. **Sensitive Data Detection**
    - Scans staged files for passwords, tokens, and API keys
    - Works in conjunction with the `no-console` ESLint rule
    - Blocks commit if sensitive data is found
    - Excludes configuration files from scanning

2. **File Protection**
    - Ensures `.env` files are included in `.gitignore`
    - Prevents accidental exposure of environment variables

3. **Commented Code Detection**
    - Identifies commented-out code blocks
    - Prompts the user to clean up unnecessary comments
    - Helps maintain code cleanliness standards

4. **Lint-staged Execution**
    - Runs ESLint with the `unused-imports` plugin
    - Executes Prettier for code formatting
    - Applies auto-fixes for:
        - Unused import removal
        - Code formatting
        - Basic linting issues

5. **TypeScript Validation**
    - Executes `tsc --noEmit` to perform type checking
    - Works with `@typescript-eslint` configuration
    - Prevents commits with type errors

## 🚀 Pre-push Hook

**File:** [`pre-push`](../.husky/pre-push)

### What it does:

1. **Branch Synchronization Check**
    - Compares the current branch with `origin/develop`
    - Warns if the branch is behind `develop`
    - Prompts the user for confirmation before continuing

2. **Playwright Test Execution**
    - Detects all test files (`*.spec.ts`, `*.spec.js`)
    - Runs the full Playwright test suite on clean, linted code
    - Blocks the push if any tests fail
    - Ensures tests run against a properly formatted codebase

### 🔒 Integration with Quality Gates

The pre-push hook is executed **after** all ESLint and formatting checks applied by the pre-commit hook, ensuring that:

- Tests run against clean, formatted code
- No unused imports interfere with test execution
- TypeScript types are validated before tests are executed
