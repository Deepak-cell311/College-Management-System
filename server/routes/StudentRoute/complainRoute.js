const { requireAdmin } = require("../../lib/admin-auth");
const router = require('express').Router();
const { complainCreate, complainList } = require('../../controllers/StudentController/complain-controller.js');

router.post('/ComplainCreate/', requireAdmin, complainCreate);
router.get('/ComplainList/', requireAdmin, complainList);

module.exports = router;