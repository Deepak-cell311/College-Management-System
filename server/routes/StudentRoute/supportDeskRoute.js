const router=require("express").Router();
const {requireMember}=require("../../lib/member-auth");
const {studentList,studentCreate,adminList,adminResolve}=require("../../controllers/StudentController/support-desk-controller");
router.get("/mine",requireMember("student"),studentList);
router.post("/mine",requireMember("student"),studentCreate);
router.get("/admin",requireMember("admin"),adminList);
router.put("/admin/:studentId/:id",requireMember("admin"),adminResolve);
module.exports=router;
