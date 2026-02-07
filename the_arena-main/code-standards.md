## Code Quality Standards

### SOLID Principles

All code must adhere to SOLID principles:

1. **Single Responsibility Principle**: Each class/component should have one reason to change
2. **Open/Closed Principle**: Open for extension, closed for modification
3. **Liskov Substitution Principle**: Subtypes must be substitutable for their base types
4. **Interface Segregation Principle**: Clients shouldn't depend on interfaces they don't use
5. **Dependency Inversion Principle**: Depend on abstractions, not concretions

### DRY Principle

- **Don't Repeat Yourself**: Eliminate code duplication
- Extract reusable components, functions, and utilities
- Create shared modules for common functionality
- Use configuration files for repeated values

## Development Workflow

### Docker-Compose First

Every operation must be executed through docker-compose:

#### Development

```bash
docker-compose up
```

#### Running Tests

```bash
docker-compose run backend pytest
docker-compose run frontend npm test
```

#### Building

```bash
docker-compose build
```

#### Database Migrations

```bash
docker-compose run backend python manage.py migrate
```

#### Installing Dependencies

```bash
docker-compose run backend pip install <package>
docker-compose run frontend npm install <package>
```

### Prohibited Commands

The following commands should NOT be used directly:

- `python manage.py ...` (use `docker-compose run backend python manage.py ...`)
- `npm ...` (use `docker-compose run frontend npm ...`)
- `node ...` (use `docker-compose run frontend node ...`)
- Bash scripts that bypass docker-compose

## Authentication & Token Management

### Token Refresh Strategy

The application implements automatic token refresh with the following features:

1. **Reactive Refresh**: When an API call receives a 401 error with `token_not_valid`, the system automatically:
   - Attempts to refresh the access token using the refresh token
   - Queues any failed requests during the refresh process
   - Retries all queued requests with the new token
   - Logs out the user if refresh fails

2. **Proactive Refresh**: The AuthContext monitors token expiration and:
   - Decodes the JWT to check expiration time
   - Automatically refreshes tokens 5 minutes before expiry
   - Checks every minute for tokens nearing expiration
   - Prevents user interruption during active sessions

3. **Logout on Failure**: If token refresh fails (expired refresh token, invalid token, etc.):
   - All auth data is cleared from localStorage
   - User is redirected to the login page
   - Queued requests are rejected

### Implementation Files

- `frontend/src/services/api.js`: Axios interceptor for reactive token refresh
- `frontend/src/contexts/AuthContext.jsx`: Proactive token refresh and auth state management

### Other Instructions

- Do not create summary files (.md) after a task is completed
