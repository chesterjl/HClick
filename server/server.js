// server/server.js
require('dns').setDefaultResultOrder('ipv4first');
require('dotenv').config();
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { ROLES, MANAGEMENT } = require('./app/config/constants');

// Fail fast on missing or weak secrets instead of breaking on the first login
const required = ['MONGO_URI', 'JWT_SECRET'];

if (process.env.NODE_ENV === 'production') {
  required.push(
    'FRONTEND_URL',
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET'
  );
}

for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing env var: ${key}`);
    process.exit(1);
  }
}

if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters.');
  process.exit(1);
}

const express = require('express');
const cors = require('cors');
const dbConnect = require('./app/config/database');
const { notFound, errorHandler } = require('./app/middleware/errorHandler');

const AuthRoutes = require('./app/controllers/AuthController');
const CategoryRoutes = require('./app/controllers/CategoryController');
const BrandRoutes = require('./app/controllers/BrandController');
const ProductRoutes = require('./app/controllers/ProductController');
const PurchaseRoutes = require('./app/controllers/PurchaseController');
const SaleRoutes = require('./app/controllers/SaleController');
const SupplierRoutes = require('./app/controllers/SupplierController');
const DashboardRoutes = require('./app/controllers/DashboardController');
const ReportRoutes = require('./app/controllers/ReportController');
const PreorderRoutes = require('./app/controllers/PreorderController');
const AuditRoutes = require('./app/controllers/AuditController');
const UserRoutes = require('./app/controllers/UserController');
const { validateQuery } = require('./app/middleware/validateQuery');
const schemas = require('./app/validators/schemas');
const listQuery = validateQuery(schemas.listQuery);

const { protect, authorize } = require('./app/middleware/auth');

const app = express();

app.set('trust proxy', 1);
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Too many attempts. Try again in 15 minutes.',
  },
});

dbConnect()
  .then(() => console.log('Database ready'))
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  });

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'ngrok-skip-browser-warning']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.get('/status', (req, res) => res.json({ success: true, message: 'HClick Backend is running' }));

app.use('/login', loginLimiter);
app.use('/', AuthRoutes);
app.use('/categories', protect, CategoryRoutes);
app.use('/brands', protect, BrandRoutes);
app.use('/products', protect, listQuery, ProductRoutes);
app.use('/sales', protect, listQuery, SaleRoutes);
app.use('/suppliers', protect, listQuery, SupplierRoutes);   // was owner-only; writes are guarded in the controller
app.use('/purchases', protect, authorize(...MANAGEMENT), listQuery, PurchaseRoutes);
app.use('/preorders', protect, listQuery, PreorderRoutes);
app.use('/audit-logs', protect, authorize(ROLES.OWNER), listQuery, AuditRoutes);
app.use('/dashboard', protect, DashboardRoutes);
app.use('/reports', protect, authorize(...MANAGEMENT), listQuery, ReportRoutes);
app.use('/users', protect, authorize(ROLES.OWNER), listQuery, UserRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
