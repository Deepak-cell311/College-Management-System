const router = require('express').Router();
const { requireAdmin } = require('../../lib/admin-auth');
const { subjectCreate, classSubjects, deleteSubjectsByClass, getSubjectDetail, deleteSubject, freeSubjectList, allSubjects } = require('../../controllers/TeacherController/subject-controller.js');

router.post('/SubjectCreate/:id', subjectCreate);           // done
router.get('/AllSubjects', allSubjects);                    // done
router.get('/ClassSubjects/:id', classSubjects);            //done
router.get('/FreeSubjectList/:id', freeSubjectList);
router.get("/Subject/:id", getSubjectDetail);               // done
router.delete("/Subject/:id", requireAdmin, deleteSubject);               // done
router.delete("/SubjectsClass/:id", requireAdmin, deleteSubjectsByClass);

module.exports = router;