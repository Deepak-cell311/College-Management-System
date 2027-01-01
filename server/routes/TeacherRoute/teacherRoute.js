const { parseProfileUpload, profileImage } = require("../../lib/profile-upload");
const router = require('express').Router();
const { requireAdmin } = require('../../lib/admin-auth');
const { teacherRegister, uploadTeacherProfile, teacherLogIn, getTeachers, getTeacherDetail, deleteTeachers, deleteTeachersByClass, deleteTeacher, updateTeacherSubject, teacherAttendance } = require('../../controllers/TeacherController/teacher-controller.js');
const {requireMember,ownOrAdmin} = require("../../lib/member-auth");

const {getTimetable,saveTimetable}=require("../../controllers/TeacherController/timetable-controller");
router.get("/Timetable",requireMember("teacher"),getTimetable);
router.put("/Timetable",requireMember("teacher"),saveTimetable);

router.post('/TeacherReg', requireAdmin, teacherRegister);                            //done
router.post('/TeacherLogin', teacherLogIn);                //done
router.post('/TeacherProfile', requireMember("teacher"), parseProfileUpload, ownOrAdmin(req => req.body.teacherId), profileImage, uploadTeacherProfile);                   //done
router.get("/Teachers/", requireAdmin, getTeachers);                                  //done
router.get("/Teacher/:id", requireMember("admin","teacher"), ownOrAdmin(req => req.params.id), getTeacherDetail);
router.delete("/Teachers/", requireAdmin, deleteTeachers);                            //done
router.delete("/TeachersClass/:id", requireAdmin, deleteTeachersByClass);
router.delete("/Teacher/:id", requireAdmin, deleteTeacher);                           //done
router.put("/TeacherSubject", requireAdmin, updateTeacherSubject);
router.post('/TeacherAttendance/:id', requireAdmin, teacherAttendance);               //done

module.exports = router;