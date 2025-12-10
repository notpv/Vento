# Contributing to VENTO

Thank you for your interest in contributing to VENTO! We welcome contributions from the community.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [How to Contribute](#how-to-contribute)
- [Development Setup](#development-setup)
- [Coding Standards](#coding-standards)
- [Commit Guidelines](#commit-guidelines)
- [Pull Request Process](#pull-request-process)

---

## Code of Conduct

### Our Pledge

We are committed to providing a welcoming and inclusive environment for all contributors.

### Expected Behavior

- Be respectful and professional
- Welcome newcomers and help them get started
- Accept constructive criticism gracefully
- Focus on what's best for the project

### Unacceptable Behavior

- Harassment, discrimination, or offensive comments
- Trolling or personal attacks
- Spam or self-promotion
- Violation of privacy

---

## How to Contribute

### Reporting Bugs

1. Check if the bug has already been reported in [Issues](https://github.com/DTC-Interns/Vento/issues)
2. If not, create a new issue with:
   - Clear title and description
   - Steps to reproduce
   - Expected vs actual behavior
   - Screenshots (if applicable)
   - Environment details (OS, browser, Node version)

### Suggesting Features

1. Check [Issues](https://github.com/DTC-Interns/Vento/issues) for similar suggestions
2. Create a new issue with:
   - Clear feature description
   - Use case and benefits
   - Possible implementation approach
   - Any relevant examples or mockups

### Code Contributions

We welcome:
- Bug fixes
- New features
- Performance improvements
- Documentation improvements
- Test coverage improvements

---

## Development Setup

### Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- Git

### Fork and Clone

```bash
# Fork the repo on GitHub, then clone your fork
git clone https://github.com/YOUR_USERNAME/Vento.git
cd Vento

# Add upstream remote
git remote add upstream https://github.com/DTC-Interns/Vento.git
```

### Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### Set Up Environment

Follow the [Setup Guide](./SETUP.md) to configure your `.env` files.

### Create a Branch

```bash
# Update main branch
git checkout main
git pull upstream main

# Create feature branch
git checkout -b feature/your-feature-name
```

---

## Coding Standards

### TypeScript

- Use TypeScript for all new code
- Define proper types (avoid `any`)
- Use interfaces for object shapes
- Export types from `types/index.ts`

### Code Style

We use ESLint and Prettier for code formatting.

```bash
# Format code
npm run format

# Lint code
npm run lint

# Auto-fix linting issues
npm run lint:fix
```

### Naming Conventions

- **Files**: `camelCase.tsx` or `PascalCase.tsx` for components
- **Components**: `PascalCase`
- **Functions**: `camelCase`
- **Constants**: `UPPER_SNAKE_CASE`
- **Interfaces**: `PascalCase` (prefix with `I` for clarity if needed)

### File Organization

```
src/
├── components/
│   └── Feature/
│       ├── Component.tsx      # Component file
│       ├── Component.test.tsx # Tests
│       └── index.ts           # Barrel export
├── pages/
├── lib/
├── types/
└── utils/
```

### Comments

- Write self-documenting code
- Add comments for complex logic
- Use JSDoc for public APIs

```typescript
/**
 * Creates a booking for an event
 * @param eventId - The event UUID
 * @param ticketId - The ticket tier UUID
 * @param quantity - Number of tickets
 * @returns Promise with booking details
 */
async function createBooking(eventId: string, ticketId: string, quantity: number) {
  // Implementation
}
```

---

## Commit Guidelines

### Commit Message Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- **feat**: New feature
- **fix**: Bug fix
- **docs**: Documentation changes
- **style**: Code style changes (formatting, missing semicolons)
- **refactor**: Code refactoring
- **perf**: Performance improvements
- **test**: Adding or updating tests
- **chore**: Maintenance tasks

### Examples

```bash
feat(events): add AI-powered event generation

Implemented OpenRouter integration for generating event descriptions,
titles, and tags using natural language prompts.

Closes #123
```

```bash
fix(booking): prevent double booking on concurrent requests

Added database transaction and row-level locking to prevent race
conditions when multiple users book the last available ticket.

Fixes #456
```

### Rules

- Use present tense ("add feature" not "added feature")
- Use imperative mood ("move cursor to..." not "moves cursor to...")
- First line max 72 characters
- Reference issues and PRs in footer

---

## Pull Request Process

### Before Submitting

1. **Test your changes**
   ```bash
   npm run test
   npm run build
   ```

2. **Lint your code**
   ```bash
   npm run lint:fix
   ```

3. **Update documentation** if needed

4. **Add tests** for new features

### Submitting PR

1. Push to your fork
   ```bash
   git push origin feature/your-feature-name
   ```

2. Go to the [Vento repository](https://github.com/DTC-Interns/Vento)

3. Click **"New Pull Request"**

4. Select your branch

5. Fill in the PR template:
   - **Title**: Clear, descriptive title
   - **Description**: What changes were made and why
   - **Related Issues**: Link issues with `Closes #123`
   - **Screenshots**: For UI changes
   - **Checklist**: Confirm all items

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Related Issues
Closes #123

## Screenshots (if applicable)
[Add screenshots here]

## Checklist
- [ ] Code follows project style guidelines
- [ ] Self-reviewed code
- [ ] Commented complex code
- [ ] Updated documentation
- [ ] No new warnings
- [ ] Added tests
- [ ] All tests pass
```

### Review Process

1. **Automated Checks**: CI/CD will run tests and linting
2. **Code Review**: Maintainers will review your code
3. **Changes Requested**: Address feedback and push updates
4. **Approval**: Once approved, your PR will be merged

### After Merge

1. Delete your branch
   ```bash
   git branch -d feature/your-feature-name
   git push origin --delete feature/your-feature-name
   ```

2. Update your fork
   ```bash
   git checkout main
   git pull upstream main
   git push origin main
   ```

---

## Development Workflow

### Working on a Feature

```bash
# 1. Create branch
git checkout -b feature/amazing-feature

# 2. Make changes and commit regularly
git add .
git commit -m "feat: add amazing feature"

# 3. Keep branch updated
git fetch upstream
git rebase upstream/main

# 4. Push to your fork
git push origin feature/amazing-feature

# 5. Create PR on GitHub
```

### Testing

```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Debugging

```bash
# Backend debugging
cd backend
npm run dev

# Frontend debugging
cd frontend
npm run dev
```

Enable VS Code debugger:
1. Set breakpoints in code
2. Press F5
3. Select "Node.js" or "Chrome"

---

## Project Structure

```
Vento/
├── backend/               # Express API server
│   ├── src/
│   │   ├── config/       # Configuration files
│   │   ├── middleware/   # Express middleware
│   │   ├── routes/       # API endpoints
│   │   ├── services/     # Business logic
│   │   ├── types/        # TypeScript types
│   │   └── index.ts      # Entry point
│   └── package.json
│
├── frontend/             # React application
│   ├── src/
│   │   ├── components/   # Reusable components
│   │   ├── pages/        # Page components
│   │   ├── lib/          # Utilities
│   │   ├── store/        # State management
│   │   ├── types/        # TypeScript types
│   │   └── App.tsx       # Root component
│   └── package.json
│
├── database/             # Database files
│   └── schema.sql
│
├── docs/                 # Documentation
│   ├── API.md
│   ├── SETUP.md
│   └── FEATURES.md
│
└── README.md
```

---

## Technologies

### Frontend
- React 18 with TypeScript
- Vite for build tooling
- Tailwind CSS for styling
- Zustand for state management
- React Router for navigation

### Backend
- Node.js + Express
- TypeScript
- Supabase (PostgreSQL)
- OpenRouter AI
- JWT authentication

---

## Getting Help

- 📖 Read the [Documentation](./README.md)
- 💬 Join our [Discord](#) (coming soon)
- 🐛 Check [Issues](https://github.com/DTC-Interns/Vento/issues)
- 📧 Email: support@vento.com

---

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

## Recognition

All contributors will be recognized in our [Contributors](https://github.com/DTC-Interns/Vento/graphs/contributors) page.

Thank you for contributing to VENTO! 🎉
