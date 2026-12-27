const router = require('express').Router();
const { requireAdmin } = require('../../lib/admin-auth');
const { studentRegister, studentLogIn, uploadStudentProfile, getStudents, getStudentDetail, deleteStudents, classStudents, deleteStudent, updateStudent, studentAttendance, studentAttendances, deleteStudentsByClass, updateExamResult, clearAllStudentsAttendanceBySubject, clearAllStudentsAttendance, removeStudentAttendanceBySubject, removeStudentAttendance } = require('../../controllers/StudentController/student-controller.js');

router.post('/StudentReg', studentRegister);                                                        //done
router.post('/StudentLogin', studentLogIn);                                           //done
router.post('/StudentProfile', uploadStudentProfile)                                                //done
router.get("/Students/", getStudents);                                                              //done
router.get("/Student/:id", getStudentDetail);                                                       //done
router.get("/ClassStudents/:id", classStudents);                                                    //done
router.delete("/Students/", requireAdmin, deleteStudents);
router.delete("/StudentsClass/:id", requireAdmin, deleteStudentsByClass);
router.delete("/Student/:id", requireAdmin, deleteStudent);                                                       // done
router.put("/Student/:id", updateStudent);
router.put('/UpdateExamResult/:id', updateExamResult);
router.put('/StudentAttendances/', studentAttendances);
router.put('/StudentAttendance/:id', studentAttendance);
router.put('/RemoveAllStudentsSubAtten/:id', requireAdmin, clearAllStudentsAttendanceBySubject);
router.put('/RemoveAllStudentsAtten/', requireAdmin, clearAllStudentsAttendance);
router.put('/RemoveStudentSubAtten/:id', requireAdmin, removeStudentAttendanceBySubject);
router.put('/RemoveStudentAtten/:id', requireAdmin, removeStudentAttendance);

module.exports = router;
