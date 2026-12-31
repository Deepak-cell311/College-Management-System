const { requireMember, classOrAdmin } = require("../../lib/member-auth");
const { requireAdmin } = require("../../lib/admin-auth");
const express = require('express')
const {FeeDataCreation, ShowFees} = require("../../controllers/StudentController/fees-controller")
const router = express.Router()
const {getDemoFees,recordDemoFee}=require("../../controllers/StudentController/demo-fee-controller");
router.get("/demo",requireMember("student"),getDemoFees);
router.post("/demo",requireMember("student"),recordDemoFee);

router.post('/Fee/', requireAdmin, FeeDataCreation)
router.get('/get-fees/:courseId', requireMember("admin","student"), classOrAdmin(req => req.params.courseId), ShowFees)

module.exports = router