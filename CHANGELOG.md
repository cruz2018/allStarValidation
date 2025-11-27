# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- New API preconditions check to verify browser readiness.

### Changed

- Refactored `ApiService` to support basic authentication.
- Updated `PetStoreApi` to use a constructor with separate URL, version, and path.

## [1.0.0] - 2025-04-29

### Added

- Application of Page Object Model.
- BasePage and PartnershipPage hierarchy for modular navigation.
- Change string reference to elements on Pages to Locator
- Environment configuration support with separated main urls and paths for API endpoints.

## [1.0.1] - 2025-06-13

### Added

- Add new Google Chat Reporter
- Update base Partnership page navigation to work properly
- Change string reference to elements on Pages to Locator
- Change all the Reporters location to a proper file called "reporters"
- Update "playwright.config.ts" file to include only the reports the user enables
- Update the "XrayReporter.ts" to include in tests reports the steps and the proper error if it fails
- Update the TestContext to allow the "addCustomParameter" function to admit any kind of parameter, not only strings
- Fix "ApiService.ts" class to proper match the eslint requirements
- Update the "playwright.config.ts" to enable the "fullyParallel" option only on local
- Update the "playwright.config.ts" to set ui tests default resolution in "1920x1080"

## [1.0.2] - 2025-07-24

### Added

- Husky integration for automated git hooks (pre-commit/pre-push) (`docs/using-husky.md`)
- Best Practices documentation (`docs/best-practices.md`)
- ESLint + Prettier configuration with TypeScript support
- lint-staged for selective file linting and formatting

### Changed

- Updated ESLint to 9.15.0 with TypeScript-ESLint 8.17.0
- Implemented mixed versioning strategy (exact for dev tools, caret for dependencies) to avoid conflicts and gain stability
- Enhanced development workflow with automated code quality checks

### Fixed

- Resolved ESLint peer dependency conflicts
- Fixed lint-staged configuration to handle different file types properly
- Cleaned up package-lock.json inconsistencies
