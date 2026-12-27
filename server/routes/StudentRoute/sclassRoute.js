const router = require('express').Router();
const { requireAdmin } = require('../../lib/admin-auth');
const { sclassCreate, sclassList, deleteSclass, deleteSclasses, getSclassDetail, getSclassStudents } = require('../../controllers/StudentController/sclass-controller.js');

router.post('/SclassCreate', sclassCreate);
router.get('/SclassList/', sclassList);
router.get("/Sclass/:id", getSclassDetail);
router.get("/Sclass/Students/:id", getSclassStudents);
router.delete("/Sclasses/", requireAdmin, deleteSclasses);
router.delete("/Sclass/:id", requireAdmin, deleteSclass);

module.exports = router;