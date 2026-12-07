# Contacts Management API
It provides user registration and cookie-based JWT authentication, profile management, and per-user contact and address management (CRUD, contact search with pagination). Every contact and address is scoped to its owner, so users can only read or modify their own data.

## Key Features

### User Management API
- **Register:** Register a new user.
- **Login:** Authenticate a user and receive a JWT in an httpOnly cookie.
- **Get Profile:** Retrieve the current user's profile.
- **Update Profile:** Update the current user's name and/or password (changing the password requires the old password).
- **Logout:** Clear the auth cookie and revoke the token.

### Contact Management API
- **Create Contact:** Create a new contact.
- **Get Contact:** Retrieve a contact by its ID.
- **Update Contact:** Update a contact's details.
- **Delete Contact:** Delete a contact by its ID, together with its addresses.
- **Search Contacts:** Search contacts by name, email, or phone, with pagination.

### Address Management API
- **Create Address:** Add a new address to a contact.
- **Get Address:** Retrieve an address of a contact by its ID.
- **Update Address:** Update an address's details.
- **Delete Address:** Delete an address by its ID.
- **List Addresses:** Retrieve all addresses of a contact.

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
npm run build
npm run start
```

### Running Tests

```bash
# Unit tests mock the repositories and Prisma, so they run without a database
npm run test:unit

# Integration tests need the migrated MySQL database from DATABASE_URL,
# for example the one from docker compose
docker compose up -d db migrate
npm run test:integration

# Or run everything
npm test
```
