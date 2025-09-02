# Railway Track Fittings Management System

A comprehensive mobile and web application for managing railway track fittings with QR code scanning, quality inspection, inventory management, and AI-powered analytics for Indian Railways.

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [API Documentation](#api-documentation)
- [Database Schema](#database-schema)
- [Mobile App](#mobile-app)
- [AI/ML Services](#ai-ml-services)
- [Contributing](#contributing)
- [License](#license)

## 🚂 Overview

The Railway Track Fittings Management System is designed to digitize and streamline the management of railway track components including elastic clips, liners, rail pads, and sleepers. The system provides real-time tracking, quality inspection workflows, inventory management, and predictive analytics to ensure railway safety and operational efficiency.

### Key Objectives

- **Digital Transformation**: Replace manual processes with digital workflows
- **Quality Assurance**: Ensure track fittings meet safety standards
- **Inventory Optimization**: Maintain optimal stock levels across depots
- **Predictive Maintenance**: Use AI to predict maintenance requirements
- **Integration**: Seamless integration with UDM and TMS portals

## ✨ Features

### 🔍 QR Code Management
- Real-time QR code scanning with camera integration
- Bulk scanning capabilities for batch operations
- Offline QR code validation and processing
- Manual entry fallback for damaged codes
- GPS location tagging for all scans

### 🔬 Quality Inspection
- Digital inspection forms with photo documentation
- AI-powered defect detection and classification
- Quality scoring algorithms
- Compliance tracking with safety standards
- Automated rejection workflows

### 📦 Inventory Management
- Real-time stock level monitoring
- Location-based inventory tracking
- Automated reorder point notifications
- Inter-depot transfer management
- Stock movement audit trails

### 📊 Analytics & Reporting
- Performance dashboards with KPI visualization
- Vendor performance analytics
- Quality trend analysis
- Predictive maintenance scheduling
- Custom report generation

### 🔐 Security & Authentication
- Multi-factor authentication (OTP + Biometric)
- Role-based access control
- JWT token management
- Audit logging for all activities
- Device binding for security

### 🌐 Integration
- UDM Portal (ireps.gov.in) synchronization
- TMS Portal (irecept.gov.in) integration
- Real-time data exchange
- API-based vendor management

## 🛠 Technology Stack

### Frontend (Mobile App)
- **Framework**: React Native 0.72.6
- **Navigation**: React Navigation 6.x
- **State Management**: Redux Toolkit
- **QR Scanner**: React Native QR Code Scanner
- **Camera**: React Native Camera
- **Maps**: React Native Maps
- **Storage**: SQLite + Encrypted Storage

### Backend (API Server)
- **Runtime**: Node.js 16+
- **Framework**: Express.js 4.x
- **Database**: PostgreSQL 14+
- **Cache**: Redis 6+
- **Authentication**: JWT + Passport.js
- **File Upload**: Multer + Sharp
- **Documentation**: Swagger/OpenAPI

### AI/ML Services
- **Framework**: TensorFlow 2.x / PyTorch
- **On-Device**: TensorFlow Lite
- **Computer Vision**: OpenCV
- **Model Serving**: TensorFlow Serving
- **Language**: Python 3.9+

### DevOps & Infrastructure
- **Containerization**: Docker
- **Orchestration**: Kubernetes / Docker Compose
- **Cloud**: AWS / Azure
- **CI/CD**: GitHub Actions
- **Monitoring**: Prometheus + Grafana

## 📁 Project Structure

```
railway-track-fittings/
├── mobile-app/                 # React Native mobile application
│   ├── src/
│   │   ├── components/         # Reusable UI components
│   │   ├── screens/           # Application screens
│   │   ├── services/          # API and business logic
│   │   ├── utils/             # Helper functions
│   │   ├── store/             # Redux store configuration
│   │   └── assets/            # Images, fonts, etc.
│   ├── android/               # Android specific code
│   ├── ios/                   # iOS specific code
│   └── package.json
├── backend/                   # Node.js API server
│   ├── routes/                # API route definitions
│   ├── models/                # Database models
│   ├── services/              # Business logic services
│   ├── middleware/            # Express middleware
│   ├── config/                # Configuration files
│   ├── migrations/            # Database migrations
│   └── server.js              # Main server file
├── database/                  # Database schemas and scripts
│   ├── schema.sql             # PostgreSQL schema
│   ├── migrations/            # Migration scripts
│   └── seeds/                 # Sample data
├── ai-services/               # AI/ML microservices
│   ├── quality-analysis/      # Image analysis for quality
│   ├── predictive-maintenance/ # Maintenance prediction
│   └── anomaly-detection/     # Anomaly detection
├── docs/                      # Documentation
│   ├── api/                   # API documentation
│   ├── deployment/            # Deployment guides
│   └── user-guides/           # User manuals
└── docker-compose.yml         # Multi-service setup
```

## 🚀 Installation

### Prerequisites

- Node.js 16+ and npm/yarn
- PostgreSQL 14+
- Redis 6+
- React Native development environment
- Android Studio / Xcode (for mobile development)
- Python 3.9+ (for AI services)

### 1. Clone the Repository

```bash
git clone https://github.com/your-org/railway-track-fittings.git
cd railway-track-fittings
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment configuration
cp .env.example .env

# Edit .env file with your configuration
nano .env

# Create database and run migrations
createdb railway_track_fittings
npm run migrate

# Seed initial data
npm run seed

# Start development server
npm run dev
```

### 3. Mobile App Setup

```bash
cd mobile-app

# Install dependencies
npm install

# Install iOS dependencies (macOS only)
cd ios && pod install && cd ..

# Start Metro bundler
npm start

# Run on Android (in new terminal)
npm run android

# Run on iOS (in new terminal, macOS only)
npm run ios
```

### 4. Database Setup

```bash
# Create PostgreSQL database
createdb railway_track_fittings

# Run schema creation
psql -d railway_track_fittings -f database/schema.sql

# Optional: Import sample data
psql -d railway_track_fittings -f database/seeds/sample_data.sql
```

### 5. AI Services Setup (Optional)

```bash
cd ai-services

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start AI services
python app.py
```

## ⚙️ Configuration

### Environment Variables

Copy `.env.example` to `.env` and configure the following:

#### Database Configuration
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=railway_track_fittings
DB_USER=your_db_user
DB_PASSWORD=your_db_password
```

#### Authentication
```env
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=24h
BCRYPT_ROUNDS=12
```

#### External Integrations
```env
UDM_PORTAL_URL=https://ireps.gov.in/api
UDM_PORTAL_API_KEY=your_api_key
TMS_PORTAL_URL=https://irecept.gov.in/api
TMS_PORTAL_API_KEY=your_api_key
```

### Mobile App Configuration

Edit `mobile-app/src/config/app.config.js`:

```javascript
export const AppConfig = {
  API_BASE_URL: 'http://localhost:3000/api/v1',
  ENABLE_OFFLINE_MODE: true,
  SYNC_INTERVAL: 15000, // 15 seconds
  MAX_PHOTO_SIZE: 5 * 1024 * 1024, // 5MB
};
```

## 📱 Mobile App Usage

### 1. Authentication
- Launch the app and login with your credentials
- Enable biometric authentication for quick access
- Set up two-factor authentication if required

### 2. QR Code Scanning
- Tap "SCAN QR CODE" on the dashboard
- Position QR code within the camera frame
- View fitting details and inspection history
- Use bulk scan mode for multiple items

### 3. Quality Inspection
- Select fitting from scan results
- Fill out digital inspection form
- Capture photos from multiple angles
- Submit inspection with quality score

### 4. Inventory Management
- View real-time stock levels
- Check location-based inventory
- Process stock transfers between depots
- Receive low stock alerts

### 5. Analytics & Reports
- View performance dashboards
- Generate quality trend reports
- Analyze vendor performance
- Export custom reports

## 🔌 API Documentation

The API documentation is available at `/api-docs` when running in development mode.

### Authentication Endpoints

```
POST /api/v1/auth/login
POST /api/v1/auth/verify-otp
POST /api/v1/auth/refresh-token
POST /api/v1/auth/logout
```

### QR Scanning Endpoints

```
POST /api/v1/scan/qr-code
GET  /api/v1/fittings/{fitting_id}
PUT  /api/v1/fittings/{fitting_id}
POST /api/v1/scans/bulk
```

### Inspection Endpoints

```
POST /api/v1/inspections
GET  /api/v1/inspections/{fitting_id}
PUT  /api/v1/inspections/{inspection_id}
POST /api/v1/inspections/{inspection_id}/photos
```

## 💾 Database Schema

The database consists of the following main tables:

- **track_fittings**: Core fitting information
- **inspections**: Quality inspection records
- **inventory**: Stock management
- **users**: User accounts and permissions
- **vendors**: Vendor information
- **qr_scan_logs**: Scan audit trail
- **maintenance_schedules**: Maintenance planning

See `database/schema.sql` for complete schema definition.

## 🤖 AI/ML Features

### Quality Analysis
- Automated defect detection from photos
- Quality score calculation
- Pattern recognition for common issues

### Predictive Maintenance
- Failure prediction algorithms
- Optimal maintenance scheduling
- Resource requirement forecasting

### Anomaly Detection
- Unusual quality pattern identification
- Performance benchmark analysis
- Early warning systems

## 🔧 Development

### Running Tests

```bash
# Backend tests
cd backend
npm test

# Mobile app tests
cd mobile-app
npm test

# AI services tests
cd ai-services
python -m pytest
```

### Code Quality

```bash
# Linting
npm run lint

# Formatting
npm run format

# Type checking (if using TypeScript)
npm run type-check
```

### Building for Production

```bash
# Backend
npm run build

# Mobile app
npm run build:android
npm run build:ios
```

## 📋 Deployment

### Docker Deployment

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Production Deployment

1. Set `NODE_ENV=production`
2. Configure production database
3. Set up SSL certificates
4. Configure load balancer
5. Set up monitoring and logging

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

For support and questions:

- Email: support@railway-fittings.gov.in
- Documentation: https://docs.railway-fittings.gov.in
- Issues: GitHub Issues

## 🎯 Roadmap

- [ ] Advanced AI-powered quality analysis
- [ ] Integration with more railway systems
- [ ] Real-time collaboration features
- [ ] Advanced reporting and analytics
- [ ] Mobile app for iOS
- [ ] Web dashboard for administrators
- [ ] API for third-party integrations

---

**Built for Indian Railways** 🇮🇳 | **Version 1.0.0** | **Last Updated: September 2025**
