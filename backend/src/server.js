require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { pool } = require('./config/database');
const { notFound, errorHandler } = require('./middleware/error.middleware');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not set. Copy .env.example to .env and set it.');
  process.exit(1);
}

const app = express();
app.use(helmet());
app.use(cors({ origin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((origin) => origin.trim()).filter(Boolean), credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use('/api/uploads/products', express.static(require('./middleware/productImage.middleware').PRODUCT_DIR, {
  index: false, maxAge: '7d', setHeaders: (res) => res.set('Cross-Origin-Resource-Policy', 'cross-origin'),
}));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'database unavailable' });
  }
});

app.use('/api', require('./middleware/activity.middleware'));
app.use('/api', require('./middleware/permission.middleware').permissionGate);
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/admin', require('./routes/admin.routes'));
app.use('/api/products', require('./routes/product.routes'));
app.use('/api/customers', require('./routes/customer.routes'));
app.use('/api/orders', require('./routes/order.routes'));
app.use('/api/returns', require('./routes/return.routes'));
app.use('/api/finance', require('./routes/finance.routes'));
app.use('/api/settings', require('./routes/settings.routes'));

app.use(notFound);
app.use(errorHandler);

const port = Number(process.env.PORT || 5000);
if (require.main === module) app.listen(port, '0.0.0.0', () => console.log(`API listening on port ${port}`));

module.exports = app;
