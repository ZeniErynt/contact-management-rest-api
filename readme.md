# Contacts Management API
It provides user registration and cookie-based JWT authentication, profile management, and per-user contact and address management (CRUD, contact search with pagination). Every contact and address is scoped to its owner, so users can only read or modify their own data.

## Key Features

### User Management API
- **Register:** Register a new user. New passwords need 8 to 72 characters with a letter and a number.
- **Login:** Authenticate a user and receive a JWT in an httpOnly cookie that expires with the token.
- **Get Profile:** Retrieve the current user's profile.
- **Update Profile:** Update the current user's name and/or password (changing the password requires the old password).
- **Logout:** Clear the login cookie.

### Contact Management API
- **Create Contact:** Create a new contact.
- **Get Contact:** Retrieve a contact by its ID.
- **Update Contact:** Update a contact's details.
- **Delete Contact:** Delete a contact by its ID, together with its addresses, and return the deleted contact.
- **Search Contacts:** Search contacts by name, email, or phone, with pagination.

### Address Management API
- **Create Address:** Add a new address to a contact.
- **Get Address:** Retrieve an address of a contact by its ID.
- **Update Address:** Update an address's details.
- **Delete Address:** Delete an address by its ID and return the deleted address.
- **List Addresses:** Retrieve all addresses of a contact.

The full request and response contracts are in the OpenAPI specs: [`doc/user-management.json`](doc/user-management.json), [`doc/contact-management.json`](doc/contact-management.json) and [`doc/address-management.json`](doc/address-management.json).

## How to Run

### With Docker

```bash
# Requires Docker with Docker Compose v2.

# Clone the repository
git clone https://github.com/ZeniErynt/contact-management-rest-api.git
cd contact-management-rest-api

# Create the environment file from the template
cp .env.example .env

# Generate a secret key, then paste it as TOKEN_SECRET_KEY in .env
openssl rand -hex 32

# Start MySQL, run the database migrations, and start the API on http://localhost:3000
# (set PORT in .env to use another port)
# DATABASE_URL is set by docker-compose.yml, no need to change it in .env
docker compose up -d --build

# Follow the API logs
docker compose logs -f app

# Stop all services (add -v to also delete the database volume)
docker compose down
```

### Without Docker

```bash
# Requires Node.js 26 and a running MySQL 8 instance.

# Clone the repository
git clone https://github.com/ZeniErynt/contact-management-rest-api.git
cd contact-management-rest-api

# Create the environment file from the template
cp .env.example .env

# Generate a secret key, then paste it as TOKEN_SECRET_KEY in .env
openssl rand -hex 32

# Point DATABASE_URL in .env to your MySQL database, for example:
# DATABASE_URL="mysql://<user>:<password>@localhost:3306/contact_management"

# Install the dependencies
npm install

# Apply the database migrations and generate the Prisma client
npx prisma migrate deploy
npx prisma generate

# Compile the project and start the server on http://localhost:3000
# (set HOST and PORT in .env to change where it listens)
npm run build
npm run start
```

## How to Test

### Unit Tests

#### With Docker

```bash
# Requires Docker with Docker Compose v2.

# Clone the repository
git clone https://github.com/ZeniErynt/contact-management-rest-api.git
cd contact-management-rest-api

# Build the test image and run the unit tests, no database or .env needed
docker compose run --rm unit-test
```

#### Without Docker

```bash
# Requires Node.js 26, no database needed.

# Clone the repository
git clone https://github.com/ZeniErynt/contact-management-rest-api.git
cd contact-management-rest-api

# Install the dependencies
npm install

# Generate the Prisma client
npx prisma generate

# Run the unit tests
npm run test:unit
```

### Integration Tests

#### With Docker

```bash
# Requires Docker with Docker Compose v2.

# Clone the repository
git clone https://github.com/ZeniErynt/contact-management-rest-api.git
cd contact-management-rest-api

# Start MySQL, migrate a separate contact_management_test database and run the integration tests
# DATABASE_URL and TOKEN_SECRET_KEY are set by docker-compose.yml, no .env needed
docker compose run --rm integration-test

# Stop MySQL (add -v to also delete the database volume)
docker compose down
```

#### Without Docker

```bash
# Requires Node.js 26 and a running MySQL 8 instance.

# Clone the repository
git clone https://github.com/ZeniErynt/contact-management-rest-api.git
cd contact-management-rest-api

# Create the environment file from the template
cp .env.example .env

# Generate a secret key, then paste it as TOKEN_SECRET_KEY in .env
openssl rand -hex 32

# Point DATABASE_URL in .env to a MySQL database used only for testing, for example:
# DATABASE_URL="mysql://<user>:<password>@localhost:3306/contact_management_test"
# The tests create and delete their own users, contacts and addresses,
# so do not use a database that holds data you care about

# Install the dependencies
npm install

# Apply the database migrations and generate the Prisma client
npx prisma migrate deploy
npx prisma generate

# Run the integration tests
npm run test:integration
```

### All Tests and Coverage

```bash
# With Docker: run both groups one after another
docker compose run --rm unit-test
docker compose run --rm integration-test

# Without Docker (after the integration test setup above):
# run unit and integration tests together
npm test

# Run all tests with a coverage report, also written to the coverage folder
npm run test:coverage

# Run a single test file
npx jest test/unit/service/user-service.test.ts
```

### Type Check

```bash
# Jest only strips the types, so type errors in src/ and test/ are checked separately
npm run typecheck
```
