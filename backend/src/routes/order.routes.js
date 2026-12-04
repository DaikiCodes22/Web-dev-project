const router = require('express').Router();
const ctrl = require('../controllers/order.controller');
const { authenticate, adminOnly, ownerOnly } = require('../middleware/auth.middleware');
const { deliveryPhotoUpload } = require('../middleware/deliveryPhoto.middleware');

router.post('/', ownerOnly, ctrl.create);
router.get('/', authenticate, ctrl.list);
router.get('/:id', authenticate, ctrl.get);
router.get('/:id/delivery-proof', authenticate, ctrl.deliveryProof);
router.patch('/:id/status', adminOnly, deliveryPhotoUpload, ctrl.updateStatus);

module.exports = router;
