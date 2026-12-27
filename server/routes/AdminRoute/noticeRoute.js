const router = require('express').Router();
const { requireAdmin } = require('../../lib/admin-auth');
const { noticeCreate, noticeList, deleteNotices, deleteNotice, updateNotice } = require('../../controllers/AdminController/notice-controller.js');

router.post('/NoticeCreate/', noticeCreate);        //done
router.get('/NoticeList/', noticeList);             //done
router.delete("/Notices/", requireAdmin, deleteNotices);
router.delete("/Notice/:id", requireAdmin, deleteNotice);         //done
router.put("/Notice/:id", updateNotice);

module.exports = router;