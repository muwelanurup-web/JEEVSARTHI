# JEEVSARTHI Server - Backend API

Backend server for JEEVSARTHI livestock health management system built with Node.js and Express.

## 📋 Overview

RESTful API server providing endpoints for authentication, animal management, treatments, prescriptions, consultations, lab tests, MRL tracking, and blockchain integration.

## 🛠️ Technology Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB (Mongoose ODM)
- **Authentication**: JWT, Firebase, DID Auth
- **Real-time**: Socket.io
- **Video**: Agora, VideoSDK
- **AI Integration**: Google Generative AI
- **File Upload**: Cloudinary, Multer
- **Security**: Helmet, CORS, Rate Limiting

## 📁 Directory Structure

```
server/
├── src/
│   ├── app.js              # Express app configuration
│   ├── server.js           # Server entry point
│   ├── config/             # Configuration files
│   │   ├── db.js           # MongoDB connection
│   │   ├── blockchain.js   # Blockchain configuration
│   │   └── logger.js       # Winston logger setup
│   ├── models/             # Mongoose models
│   ├── controllers/        # Route controllers
│   ├── routes/             # API routes
│   ├── middleware/         # Custom middleware
│   ├── services/           # Business logic services
│   ├── sockets/            # Socket.io handlers
│   ├── utils/              # Utility functions
│   └── scripts/            # Utility scripts
├── scripts/                # Database seeding scripts
└── package.json
```

## 🚀 Getting Started

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env` file in the server directory:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/jeevsarthi

# JWT
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d

# Firebase
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_PRIVATE_KEY=your_private_key
FIREBASE_CLIENT_EMAIL=your_client_email

# Cloudinary (for file uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Agora Video SDK
AGORA_APP_ID=your_agora_app_id
AGORA_APP_CERTIFICATE=your_agora_certificate

# VideoSDK
VIDEOSDK_API_KEY=your_videosdk_api_key

# Twilio (SMS)
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=your_phone_number

# AI Services
GOOGLE_AI_API_KEY=your_google_ai_api_key

# ML Model APIs
ML_MODEL_API_URL=http://localhost:8001
ML_MODEL_API_KEY=your_ml_api_key
MILK_MODEL_API_URL=http://localhost:8002
MILK_MODEL_API_KEY=your_milk_api_key

# Face Recognition Service
FACE_SERVICE_URL=http://localhost:8000

# Frontend URL (for CORS)
CLIENT_URL=http://localhost:5173
MOBILE_URL=*
```

### Running the Server

**Development Mode:**
```bash
npm run dev
```

**Production Mode:**
```bash
npm start
```

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/firebase-phone` - Firebase phone authentication
- `POST /api/auth/google` - Google OAuth
- `POST /api/auth/did` - DID authentication
- `POST /api/auth/refresh` - Refresh token

### Animals
- `GET /api/animals` - Get all animals
- `POST /api/animals` - Create new animal
- `GET /api/animals/:id` - Get animal details
- `PUT /api/animals/:id` - Update animal
- `DELETE /api/animals/:id` - Delete animal
- `GET /api/animals/:id/treatments` - Get animal treatments

### Treatments
- `GET /api/treatments` - Get all treatments
- `POST /api/treatments` - Create new treatment
- `GET /api/treatments/:id` - Get treatment details
- `PUT /api/treatments/:id` - Update treatment
- `DELETE /api/treatments/:id` - Delete treatment

### Consultations
- `GET /api/consultations` - Get consultations
- `POST /api/consultations` - Create consultation request
- `GET /api/consultations/:id` - Get consultation details
- `PUT /api/consultations/:id` - Update consultation
- `POST /api/consultations/:id/message` - Send message in consultation

### Prescriptions
- `GET /api/prescriptions` - Get prescriptions
- `POST /api/prescriptions` - Create prescription
- `GET /api/prescriptions/:id` - Get prescription details
- `PUT /api/prescriptions/:id` - Update prescription

### Lab Tests
- `GET /api/lab-tests` - Get lab tests
- `POST /api/lab-tests` - Create lab test order
- `GET /api/lab-tests/:id` - Get lab test details
- `PUT /api/lab-tests/:id` - Update lab test results

### MRL (Maximum Residue Limit)
- `GET /api/mrl` - Get MRL data
- `POST /api/mrl` - Create MRL record
- `GET /api/mrl/compliance` - Check compliance

### Admin & Regulator
- `GET /api/admin/dashboard` - Admin dashboard data
- `GET /api/admin/analytics` - Analytics data
- `GET /api/regulator/compliance` - Compliance monitoring

## 🔧 Scripts

```bash
# Create super admin user
npm run create-super-admin

# Create admin/regulator
npm run create-admin

# Seed drugs database
npm run seed-drugs

# Seed admin dashboard data
npm run seed-admin-dashboard

# Update vet locations
npm run update-vet-location
```

## 🔒 Security Features

- JWT authentication with refresh tokens
- Role-based access control (RBAC)
- Rate limiting on all endpoints
- Helmet.js for security headers
- Input validation with express-validator and Joi
- CORS configuration
- MongoDB injection protection

## 📊 Database Models

- User, Vet, FarmerProfile
- Animal, AnimalHealthCard
- Treatment, Prescription
- Consultation, Message
- LabTest, LabReport
- Drug, MRLData
- Alert, Notification
- BlockchainRecord

## 🧪 Testing

```bash
npm test
```

## 📝 Logging

Logs are stored in `logs/` directory:
- `combined.log` - All logs
- `error.log` - Error logs only

Uses Winston logger for structured logging.

## 🔄 Real-time Features

Socket.io is used for:
- Consultation chat
- Real-time alerts
- Notification updates

## 🌐 Deployment

The server can be deployed on:
- Render
- Railway
- Heroku
- AWS EC2
- Any Node.js hosting platform

Ensure environment variables are properly configured in production.

