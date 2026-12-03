const router = require('express').Router();
const { requireRole } = require('../middleware/auth.middleware');
const ctrl = require('../controllers/finance.controller');

router.use(requireRole('admin', 'manager')); // money pages: admins and managers only

router.get('/payments', ctrl.payments);   // every payment in and every refund out
router.get('/invoices', ctrl.invoices);   // every invoice with what's paid, owed and credited

module.exports = router;
