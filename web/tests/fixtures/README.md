# Test Fixtures

This directory contains shared seed data and test constants used across all test types (usability, unit, integration, accessibility).

## Purpose

- **Seed data**: Canonical test records (project names, client names, team member names) that workflow scripts reference when interacting with the live app.
- **Constants**: Shared selectors, expected values, and configuration used in multiple test files.

## Usage

Import from individual fixture files:

```js
import { TEST_PROJECT_NAME, TEST_CLIENT_NAME } from '../fixtures/pipeline.mjs';
```

## Notes

Fixtures describe *what data should exist* in the database before running tests. They do not create the data themselves — that is handled by `scripts/seed.ts`. Run `npm run db:seed` before running usability tests.
