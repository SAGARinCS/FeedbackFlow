# FeedbackFlow — Contributing Guide

> **Thank you for your interest in contributing to FeedbackFlow!**
> We welcome bug reports, feature discussions, documentation improvements, and pull requests from the community.

---

## Table of Contents

1. [Code of Conduct](#code-of-conduct)
2. [Getting Started](#getting-started)
3. [Development Workflow](#development-workflow)
4. [Branching Strategy](#branching-strategy)
5. [Commit Message Convention](#commit-message-convention)
6. [Testing](#testing)
7. [Submitting a Pull Request](#submitting-a-pull-request)
8. [Reporting Issues](#reporting-issues)

---

## Code of Conduct

All contributors are expected to uphold our commitment to an inclusive, respectful, and collaborative environment. Harassment or discriminatory behaviour of any kind will not be tolerated.

---

## Getting Started

### Prerequisites
- **Node.js** ≥ 18.x
- **npm** ≥ 9.x
- (Optional) A **Groq API key** from [console.groq.com](https://console.groq.com)
- (Optional) A **Supabase** project for live database testing

### Local Setup

```bash
# 1. Fork and clone the repository
git clone https://github.com/your-org/feedbackflow.git
cd feedbackflow

# 2. Install dependencies
npm install --legacy-peer-deps

# 3. Configure environment variables
cp .env.example .env.local
# Fill in GROQ_API_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY

# 4. Start development server
npm run dev
```

The application runs on **http://localhost:3000** by default.

---

## Development Workflow

```
1. Pick an open GitHub Issue or create one describing the change.
2. Create a feature branch from `main` (see Branching Strategy).
3. Write your changes with clear, documented TypeScript.
4. Run `npm run build` to verify a clean production compile.
5. Submit a Pull Request with a clear description.
```

---

## Branching Strategy

| Branch pattern            | Purpose                                  |
|---------------------------|------------------------------------------|
| `main`                    | Production-stable code                   |
| `feat/<short-description>`| New features                             |
| `fix/<short-description>` | Bug fixes                                |
| `docs/<short-description>`| Documentation-only changes               |
| `refactor/<description>`  | Code refactoring without behaviour change|

```bash
# Example
git checkout -b feat/csv-column-auto-detect
```

---

## Commit Message Convention

We follow the **Conventional Commits** specification:

```
<type>(<scope>): <short summary>

[optional body]

[optional footer(s)]
```

**Types:**

| Type       | When to use                                        |
|------------|----------------------------------------------------|
| `feat`     | New feature                                        |
| `fix`      | Bug fix                                            |
| `docs`     | Documentation changes                              |
| `refactor` | Code change that neither fixes a bug nor adds a feature |
| `test`     | Adding or updating tests                           |
| `chore`    | Build process or dependency updates                |
| `perf`     | Performance improvement                            |

**Examples:**

```
feat(ai): add negation-context processing to NLP engine
fix(table): correct CSV export encoding for UTF-8 characters
docs(readme): update Supabase schema with new status_type enum
```

---

## Testing

Before submitting, verify the build passes:

```bash
# TypeScript compile + static analysis
npm run build

# Local development check
npm run dev
```

**Manual AI Engine Testing** — use the test prompts listed in `docs/AI_ENGINE.md` to verify classification quality after any changes to `lib/ai.ts`.

---

## Submitting a Pull Request

1. Ensure `npm run build` exits with code `0`.
2. Fill in the PR template, linking the related Issue.
3. Request a review from a maintainer.
4. Address review comments promptly.
5. A maintainer will merge once all checks pass.

---

## Reporting Issues

When filing a bug report, please include:

- **Environment**: OS, Node.js version, browser.
- **Steps to Reproduce**: Minimal, numbered steps.
- **Expected Behaviour**: What should happen.
- **Actual Behaviour**: What actually happens.
- **Screenshots / Logs**: If applicable.

For feature requests, describe the use case and the proposed solution.
