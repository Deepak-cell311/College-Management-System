const router = require('express').Router();
const { requireAdmin } = require('../../lib/admin-auth');
const { teacherRegister, uploadTeacherProfile, teacherLogIn, getTeachers, getTeacherDetail, deleteTeachers, deleteTeachersByClass, deleteTeacher, updateTeacherSubject, teacherAttendance } = require('../../controllers/TeacherController/teacher-controller.js');
const {requireMember,ownOrAdmin} = require("../../lib/member-auth");

router.post('/TeacherReg', requireAdmin, teacherRegister);                            //done
router.post('/TeacherLogin', teacherLogIn);                //done
router.post('/TeacherProfile', requireMember("teacher"), ownOrAdmin(req => req.body.teacherId), uploadTeacherProfile);                   //done
router.get("/Teachers/", requireAdmin, getTeachers);                                  //done
router.get("/Teacher/:id", requireMember("admin","teacher"), ownOrAdmin(req => req.params.id), getTeacherDetail);
router.delete("/Teachers/", requireAdmin, deleteTeachers);                            //done
router.delete("/TeachersClass/:id", requireAdmin, deleteTeachersByClass);
router.delete("/Teacher/:id", requireAdmin, deleteTeacher);                           //done
router.put("/TeacherSubject", requireAdmin, updateTeacherSubject);
router.post('/TeacherAttendance/:id', requireAdmin, teacherAttendance);               //done

module.exports = router;