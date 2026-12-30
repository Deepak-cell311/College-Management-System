const { requireMember, classOrAdmin } = require("../../lib/member-auth");
const router = require('express').Router();
const { requireAdmin } = require('../../lib/admin-auth');
const { subjectCreate, classSubjects, deleteSubjectsByClass, getSubjectDetail, deleteSubject, freeSubjectList, allSubjects } = require('../../controllers/TeacherController/subject-controller.js');

router.post('/SubjectCreate/:id', requireAdmin, subjectCreate);           // done
router.get('/AllSubjects', requireAdmin, allSubjects);                    // done
router.get('/ClassSubjects/:id', requireMember("admin","student","teacher"), classOrAdmin(req => req.params.id), classSubjects);            //done
router.get('/FreeSubjectList/:id', requireAdmin, freeSubjectList);
router.get("/Subject/:id", requireAdmin, getSubjectDetail);               // done
router.delete("/Subject/:id", requireAdmin, deleteSubject);               // done
router.delete("/SubjectsClass/:id", requireAdmin, deleteSubjectsByClass);

module.exports = router;