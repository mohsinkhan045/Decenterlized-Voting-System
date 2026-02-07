# E-Voting System Backend API

This is the backend API for the E-Voting System DApp with PostgreSQL database integration.

## Features

- User Authentication (Login/Signup) with PostgreSQL
- JWT Token-based Authorization
- User Profile Management
- Support for Admin, Candidate, and Voter roles
- Database initialization with default users
- Proper error handling and validation

## Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## Database Setup

1. **Install PostgreSQL** on your system
2. **Create a database**:
   ```sql
   CREATE DATABASE evoting_system;
   ```
3. **Create environment file**:
   Copy the example environment file and update with your database credentials:
   ```bash
   cp .env.example .env
   ```
   Update the `.env` file with your PostgreSQL credentials:
   ```
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=evoting_system
   DB_USER=postgres
   DB_PASSWORD=your_password_here
   JWT_SECRET=your-super-secret-jwt-key-change-in-production
   PORT=5000
   ```

## Installation

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Initialize database**:
   ```bash
   npm run init-db
   ```

3. **Start the server**:
   ```bash
   npm start
   ```

   For development with auto-restart:
   ```bash
   npm run dev
   ```

## API Endpoints

### Authentication

#### POST `/api/login`
Login user with email and password.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": 1,
      "name": "User Name",
      "email": "user@example.com",
      "userType": "voter",
      "cnic": "12345-1234567-1",
      "phone": "+92-300-1234567"
    },
    "token": "jwt-token-here"
  }
}
```

#### POST `/api/signup`
Register a new user.

**Request Body:**
```json
{
  "name": "Full Name",
  "email": "user@example.com",
  "password": "password123",
  "confirmPassword": "password123",
  "userType": "voter",
  "cnic": "12345-1234567-1",
  "phone": "+92-300-1234567"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Signup successful",
  "data": {
    "user": {
      "id": 1,
      "name": "Full Name",
      "email": "user@example.com",
      "userType": "voter",
      "cnic": "12345-1234567-1",
      "phone": "+92-300-1234567"
    },
    "token": "jwt-token-here"
  }
}
```

#### GET `/api/profile`
Get user profile (requires authentication).

**Headers:**
```
Authorization: Bearer <jwt-token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "name": "User Name",
      "email": "user@example.com",
      "userType": "voter",
      "cnic": "12345-1234567-1",
      "phone": "+92-300-1234567",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

#### GET `/api/health`
Health check endpoint.

**Response:**
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Default Test Users

The system automatically creates these test users on initialization:

- **Admin**: admin@example.com / admin123
- **Candidate**: candidate@example.com / candidate123  
- **Voter**: voter@example.com / voter123

## Database Schema

### Users Table
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  user_type VARCHAR(50) NOT NULL CHECK (user_type IN ('admin', 'candidate', 'voter')),
  cnic VARCHAR(20) UNIQUE NOT NULL,
  phone VARCHAR(20) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Environment Variables

- `DB_HOST`: PostgreSQL host (default: localhost)
- `DB_PORT`: PostgreSQL port (default: 5432)
- `DB_NAME`: Database name (default: evoting_system)
- `DB_USER`: Database username (default: postgres)
- `DB_PASSWORD`: Database password
- `JWT_SECRET`: Secret key for JWT tokens
- `PORT`: Server port (default: 5000)
- `NODE_ENV`: Environment (development/production)

## Security Features

- Passwords are hashed using bcrypt with salt rounds
- JWT tokens expire after 24 hours
- CORS is enabled for frontend integration
- Input validation is implemented for all endpoints
- Unique constraints on email and CNIC
- SQL injection protection with parameterized queries

## User Types

- **admin**: System administrator
- **candidate**: Election candidate
- **voter**: Regular voter

## Error Handling

The API provides comprehensive error handling:

- **400**: Bad Request (validation errors)
- **401**: Unauthorized (invalid credentials/token)
- **404**: Not Found (user not found)
- **409**: Conflict (duplicate email/CNIC)
- **500**: Internal Server Error

## Development

For development, use:
```bash
npm run dev
```

This will start the server with nodemon for automatic restarts on file changes.

## Production Deployment

1. Set `NODE_ENV=production` in your environment
2. Use a strong `JWT_SECRET`
3. Configure proper database credentials
4. Use a process manager like PM2
5. Set up proper logging and monitoring