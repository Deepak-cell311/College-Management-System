const { parseProfileUpload, profileImage } = require("../../lib/profile-upload");
const router = require('express').Router();
const { requireMember, ownOrAdmin, classOrAdmin } = require("../../lib/member-auth");
const {studySupport}=require("../../controllers/StudentController/study-support-controller");
const { requireAdmin } = require('../../lib/admin-auth');
const { studentRegister, studentLogIn, uploadStudentProfile, getStudents, getStudentDetail, deleteStudents, classStudents, deleteStudent, updateStudent, studentAttendance, studentAttendances, deleteStudentsByClass, updateExamResult, clearAllStudentsAttendanceBySubject, clearAllStudentsAttendance, removeStudentAttendanceBySubject, removeStudentAttendance } = require('../../controllers/StudentController/student-controller.js');

router.post('/StudentReg', requireAdmin, studentRegister);                                                        //done
router.post('/StudentLogin', studentLogIn);                                           //done
router.post('/StudentProfile', requireMember('student'), parseProfileUpload, ownOrAdmin(req => req.body.studentId), profileImage, uploadStudentProfile)                                                //done
router.get("/StudySupport", requireMember("student"), studySupport);
router.get("/Students/", requireAdmin, getStudents);                                                              //done
router.get("/Student/:id", requireMember('admin','student'), ownOrAdmin(req => req.params.id), getStudentDetail);                                                       //done
router.get("/ClassCount/:id", requireMember("student","teacher","admin"), classOrAdmin(req => req.params.id), async (req,res) => {
    try { res.json({count: await require("../../models/StudentModel/studentSchema").countDocuments({sclassName:req.params.id})}); }
    catch { res.status(503).json({message:"Class count unavailable"}); }
});
router.get("/ClassStudents/:id", requireMember('admin','teacher'), classOrAdmin(req => req.params.id), classStudents);                                                    //done
router.delete("/Students/", requireAdmin, deleteStudents);
router.delete("/StudentsClass/:id", requireAdmin, deleteStudentsByClass);
router.delete("/Student/:id", requireAdmin, deleteStudent);                                                       // done
router.put("/Student/:id", requireAdmin, updateStudent);
router.put('/UpdateExamResult/:id', requireAdmin, updateExamResult);
router.put('/StudentAttendances/', requireMember('admin','teacher'), studentAttendances);
router.put('/StudentAttendance/:id', requireAdmin, studentAttendance);
router.put('/RemoveAllStudentsSubAtten/:id', requireAdmin, clearAllStudentsAttendanceBySubject);
router.put('/RemoveAllStudentsAtten/', requireAdmin, clearAllStudentsAttendance);
router.put('/RemoveStudentSubAtten/:id', requireAdmin, removeStudentAttendanceBySubject);
router.put('/RemoveStudentAtten/:id', requireAdmin, removeStudentAttendance);

module.exports = router;
