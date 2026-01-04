# Contributing Guide

Thank you for considering contributing to the Daily AI Social Media Platform! This guide will help you get started.

## Table of Contents

1. [Code of Conduct](#code-of-conduct)
2. [How Can I Contribute?](#how-can-i-contribute)
3. [Development Setup](#development-setup)
4. [Coding Standards](#coding-standards)
5. [Pull Request Process](#pull-request-process)
6. [Reporting Bugs](#reporting-bugs)
7. [Suggesting Features](#suggesting-features)

---

## Code of Conduct

### Our Pledge

We are committed to providing a welcoming and inclusive environment for everyone, regardless of:
- Age, body size, disability, ethnicity
- Gender identity and expression
- Level of experience
- Nationality, personal appearance, race
- Religion, sexual identity and orientation

### Our Standards

**Positive behavior includes:**
- Using welcoming and inclusive language
- Being respectful of differing viewpoints
- Gracefully accepting constructive criticism
- Focusing on what is best for the community
- Showing empathy towards others

**Unacceptable behavior includes:**
- Trolling, insulting/derogatory comments, personal/political attacks
- Public or private harassment
- Publishing others' private information without permission
- Other conduct which could reasonably be considered inappropriate

---

## How Can I Contribute?

### 1. Reporting Bugs

Found a bug? Please report it!

**Before submitting:**
- Check [existing issues](https://github.com/yourusername/repo/issues)
- Check [troubleshooting guide](./Troubleshooting.md)
- Verify it's reproducible

**How to report:**
```markdown
**Bug Description:**
Clear and concise description of the bug.

**To Reproduce:**
1. Go to '...'
2. Click on '...'
3. Scroll down to '...'
4. See error

**Expected Behavior:**
What you expected to happen.

**Screenshots:**
If applicable, add screenshots.

**Environment:**
- OS: [e.g., Ubuntu 22.04]
- Node.js: [e.g., 20.10.0]
- Database: [e.g., PostgreSQL 15]
- Browser: [e.g., Chrome 120]

**Logs:**
```
Paste relevant logs here
```

**Additional Context:**
Any other information about the problem.
```

### 2. Suggesting Features

Have an idea? We'd love to hear it!

**Before suggesting:**
- Check [existing issues](https://github.com/yourusername/repo/issues)
- Check [roadmap](./Home.md#roadmap)
- Consider if it fits the project scope

**How to suggest:**
```markdown
**Feature Description:**
Clear and concise description of the feature.

**Problem It Solves:**
What problem does this feature solve?

**Proposed Solution:**
How would you implement this feature?

**Alternatives Considered:**
What other solutions have you considered?

**Additional Context:**
Mockups, examples, or related features.
```

### 3. Code Contributions

Ready to code? Great!

**What to contribute:**
- Bug fixes
- Feature implementations
- Documentation improvements
- Test coverage
- Performance optimizations
- Code refactoring

---

## Development Setup

### 1. Fork & Clone

```bash
# Fork the repository on GitHub
# Then clone your fork
git clone https://github.com/YOUR-USERNAME/social-media-platform.git
cd social-media-platform

# Add upstream remote
git remote add upstream https://github.com/ORIGINAL-OWNER/social-media-platform.git
```

### 2. Install Dependencies

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### 3. Setup Environment

```bash
# Copy environment template
cp .env.example .env

# Configure your environment
nano .env
```

### 4. Setup Database

```bash
# Start PostgreSQL and Redis
sudo systemctl start postgresql
sudo systemctl start redis-server

# Create database
sudo -u postgres psql
CREATE DATABASE social_media_db_dev;
CREATE USER dev_user WITH PASSWORD 'dev_password';
GRANT ALL PRIVILEGES ON DATABASE social_media_db_dev TO dev_user;
\q

# Run migrations
npm run migration:run
```

### 5. Start Development Server

```bash
# Terminal 1: Start backend
npm run start:dev

# Terminal 2: Start frontend
cd frontend
npm run dev
```

### 6. Verify Setup

```bash
# Check backend
curl http://localhost:3002/api/health

# Check frontend
curl http://localhost:3001
```

---

## Coding Standards

### TypeScript Style

Follow the existing code style. We use ESLint and Prettier.

**Naming Conventions:**
```typescript
// Classes: PascalCase
class UserService {}

// Interfaces: PascalCase with 'I' prefix (optional)
interface IUserData {}

// Functions/Methods: camelCase
function getUserById() {}

// Constants: UPPER_SNAKE_CASE
const MAX_RETRY_ATTEMPTS = 3;

// Private properties: camelCase with underscore prefix
private _userData: UserData;
```

**Code Structure:**
```typescript
// 1. Imports
import { Injectable } from '@nestjs/common';
import { UserEntity } from './entities/user.entity';

// 2. Decorators
@Injectable()
export class UserService {
  // 3. Private properties
  private readonly logger = new Logger(UserService.name);

  // 4. Constructor
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  // 5. Public methods
  async findAll(): Promise<UserEntity[]> {
    return this.userRepository.find();
  }

  // 6. Private methods
  private async validateUser(user: UserEntity): Promise<boolean> {
    // Implementation
  }
}
```

### File Structure

```
src/
├── modules/
│   ├── users/
│   │   ├── dto/
│   │   │   ├── create-user.dto.ts
│   │   │   └── update-user.dto.ts
│   │   ├── entities/
│   │   │   └── user.entity.ts
│   │   ├── interfaces/
│   │   │   └── user.interface.ts
│   │   ├── users.controller.ts
│   │   ├── users.service.ts
│   │   ├── users.service.spec.ts
│   │   └── users.module.ts
```

### Comments & Documentation

```typescript
/**
 * Creates a new user account with encrypted credentials
 * 
 * @param createUserDto - User registration data
 * @returns Created user entity with JWT token
 * @throws BadRequestException if email already exists
 * @throws InternalServerErrorException if database operation fails
 * 
 * @example
 * const user = await userService.create({
 *   email: 'user@example.com',
 *   password: 'SecurePass123',
 *   firstName: 'John',
 *   lastName: 'Doe'
 * });
 */
async create(createUserDto: CreateUserDto): Promise<UserEntity> {
  // Implementation
}
```

### Testing

**Write tests for:**
- All public methods
- Edge cases
- Error handling
- Integration points

**Test structure:**
```typescript
describe('UserService', () => {
  let service: UserService;
  let repository: Repository<UserEntity>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: getRepositoryToken(UserEntity),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
    repository = module.get<Repository<UserEntity>>(getRepositoryToken(UserEntity));
  });

  describe('create', () => {
    it('should create a new user', async () => {
      const createDto = { email: 'test@example.com', password: 'pass' };
      const result = await service.create(createDto);
      expect(result).toBeDefined();
      expect(result.email).toBe(createDto.email);
    });

    it('should throw if email exists', async () => {
      await expect(service.create(duplicateDto)).rejects.toThrow();
    });
  });
});
```

### Git Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```bash
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**
- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation
- `style:` Formatting, missing semicolons, etc.
- `refactor:` Code restructuring
- `perf:` Performance improvement
- `test:` Adding tests
- `chore:` Maintenance

**Examples:**
```bash
feat(auth): add JWT refresh token support

Implemented refresh token mechanism to allow users to stay
logged in without re-authenticating.

- Added RefreshToken entity
- Created refresh endpoint
- Updated authentication flow
- Added tests for refresh logic

Closes #123

---

fix(publisher): handle rate limit errors correctly

The publisher was not properly catching rate limit errors from
social platforms, causing jobs to fail permanently.

Fixes #456

---

docs: update API documentation for analytics endpoints

Updated all analytics endpoint examples and response formats.
Added missing query parameters.
```

---

## Pull Request Process

### 1. Create a Branch

```bash
# Update your fork
git fetch upstream
git checkout main
git merge upstream/main

# Create feature branch
git checkout -b feat/your-feature-name
# or
git checkout -b fix/bug-description
```

### 2. Make Changes

```bash
# Make your changes
# Write/update tests
# Update documentation
```

### 3. Test Your Changes

```bash
# Run all tests
npm run test

# Run e2e tests
npm run test:e2e

# Check linting
npm run lint

# Check formatting
npm run format:check

# Build project
npm run build
```

### 4. Commit Your Changes

```bash
# Stage changes
git add .

# Commit with conventional commit message
git commit -m "feat(module): add new feature

Detailed description of what changed and why.

Closes #123"
```

### 5. Push & Create PR

```bash
# Push to your fork
git push origin feat/your-feature-name
```

Then create a Pull Request on GitHub.

### PR Template

```markdown
## Description
Brief description of changes.

## Type of Change
- [ ] Bug fix (non-breaking change which fixes an issue)
- [ ] New feature (non-breaking change which adds functionality)
- [ ] Breaking change (fix or feature that would cause existing functionality to not work as expected)
- [ ] Documentation update

## Related Issue
Closes #(issue number)

## How Has This Been Tested?
Description of testing done.

## Checklist
- [ ] My code follows the style guidelines
- [ ] I have performed a self-review
- [ ] I have commented my code, particularly in hard-to-understand areas
- [ ] I have made corresponding changes to the documentation
- [ ] My changes generate no new warnings
- [ ] I have added tests that prove my fix is effective or that my feature works
- [ ] New and existing unit tests pass locally
- [ ] Any dependent changes have been merged and published

## Screenshots (if applicable)
Add screenshots to demonstrate changes.
```

### Review Process

1. **Automated Checks:** CI/CD runs tests
2. **Code Review:** Maintainer reviews code
3. **Feedback:** Address any comments
4. **Approval:** PR approved
5. **Merge:** Squash and merge to main

---

## Development Best Practices

### Security

- **Never commit secrets** to repository
- Use environment variables
- Validate all inputs
- Sanitize outputs
- Use parameterized queries
- Implement rate limiting

### Performance

- Use caching where appropriate
- Optimize database queries
- Implement pagination
- Lazy load resources
- Monitor resource usage

### Error Handling

```typescript
try {
  // Operation
} catch (error) {
  this.logger.error(`Error in operation: ${error.message}`, error.stack);
  throw new InternalServerErrorException('Operation failed');
}
```

### Logging

```typescript
// Use appropriate log levels
this.logger.error('Critical error occurred');
this.logger.warn('Something unexpected happened');
this.logger.log('Normal operation');
this.logger.debug('Detailed debug information');
this.logger.verbose('Very detailed information');
```

---

## Questions?

- **General Questions:** [Discussions](https://github.com/yourusername/repo/discussions)
- **Bug Reports:** [Issues](https://github.com/yourusername/repo/issues)
- **Security Issues:** Email security@example.com (do not create public issue)

---

Thank you for contributing! 🎉

**Last Updated:** January 3, 2026
