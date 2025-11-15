import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import admin from 'firebase-admin';
import authRoutes from './routes/auth';
import apiRoutes from './routes/api';
import reportRoutes from './routes/reports';
import { errorHandler } from './middleware/errorHandler';
import { validateFirebaseToken } from './middleware/auth';
// Load environment variables
dotenv.config();
// Initialize Firebase Admin: prefer a local `serviceAccountKey.json`, fall back to env vars
const keyFilePath = path.resolve(__dirname, '..', 'serviceAccountKey.json');
let serviceAccount: any = null;

if (fs.existsSync(keyFilePath)) {
  try {
    const raw = fs.readFileSync(keyFilePath, 'utf8');
    const parsed = JSON.parse(raw);
    serviceAccount = {
      projectId: parsed.project_id,
      clientEmail: parsed.client_email,
      privateKey: parsed.private_key,
      databaseURL: parsed.database_url || process.env.FIREBASE_DATABASE_URL || "https://arecacropmonitoring-default-rtdb.firebaseio.com"
    };
    console.log(`Loaded Firebase service account from ${keyFilePath}`);
  } catch (err) {
    console.error('Failed to read or parse serviceAccountKey.json:', err);
  }
}

if (!serviceAccount) {
  const firebasePrivateKey = process.env.FIREBASE_PRIVATE_KEY
    ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
    : undefined;
  if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && firebasePrivateKey) {
    serviceAccount = {
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: firebasePrivateKey,
      databaseURL: process.env.FIREBASE_DATABASE_URL || "https://arecacropmonitoring-default-rtdb.firebaseio.com"
    };
    console.log('Loaded Firebase service account from environment variables');
  }
}

if (serviceAccount) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
      databaseURL: serviceAccount.databaseURL
    });
    console.log('Firebase Admin initialized successfully');
  } catch (error) {
    console.error('Firebase Admin initialization error:', error);
  }
} else {
  console.log('Firebase credentials not found or incomplete - skipping Firebase initialization');
}
const app = express();
const PORT = process.env.PORT || 5000;
// Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});
// Routes
app.use('/api/auth', authRoutes);
app.use('/api', validateFirebaseToken, apiRoutes);
app.use('/api/reports', validateFirebaseToken, reportRoutes);
// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found'
  });
});
// Error handling middleware
app.use(errorHandler);
// Start server
app.listen(PORT, () => {
  console.log(`🚀 Areca Crop Monitoring API Server running on port ${PORT}`);
  console.log(`📊 Dashboard available at: http://localhost:${PORT}/health`);
  console.log(`🔥 Firebase connected: ${admin.apps.length > 0 ? 'Yes' : 'No'}`);
});
export default app;