const { requireMember, classOrAdmin } = require("../../lib/member-auth");
const router = require('express').Router();
const { requireAdmin } = require('../../lib/admin-auth');
const { sclassCreate, sclassList, deleteSclass, deleteSclasses, getSclassDetail, getSclassStudents } = require('../../controllers/StudentController/sclass-controller.js');

router.post('/SclassCreate', requireAdmin, sclassCreate);
router.get('/SclassList/', requireMember("admin","student","teacher"), sclassList);
router.get("/Sclass/:id", requireMember("admin","student","teacher"), classOrAdmin(req => req.params.id), getSclassDetail);
router.get("/Sclass/Students/:id", requireAdmin, getSclassStudents);
router.delete("/Sclasses/", requireAdmin, deleteSclasses);
router.delete("/Sclass/:id", requireAdmin, deleteSclass);

module.exports = router;