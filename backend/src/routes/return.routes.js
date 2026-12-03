const router = require('express').Router();
const { authenticate, requireRole, ownerOnly } = require('../middleware/auth.middleware');
const { returnPhotoUpload } = require('../middleware/returnPhoto.middleware');
const ctrl = require('../controllers/return.controller');

const managers = requireRole('admin', 'manager'); // reviewing returns is for admins and managers only

// Pharmacy owners
router.get('/returnable/:orderId', ownerOnly, ctrl.returnable);
router.post('/', ownerOnly, returnPhotoUpload, ctrl.create);
router.get('/mine', ownerOnly, ctrl.mine);

// Admins and managers
router.get('/', managers, ctrl.list);
router.get('/quarantine', managers, ctrl.quarantine);
router.patch('/:id/approve', managers, ctrl.approve);
router.patch('/:id/reject', managers, ctrl.reject);
router.post('/:id/receive', managers, ctrl.receive);
router.post('/:id/resolve', managers, ctrl.resolve);

// Either side (the controller makes sure a pharmacy only sees its own)
router.get('/:id', authenticate, ctrl.get);
router.get('/:id/photos/:photoId', authenticate, ctrl.photo);

module.exports = router;
