const { requireMember } = require("../../lib/member-auth");
const router = require('express').Router();
const { requireAdmin } = require('../../lib/admin-auth');
const { noticeCreate, noticeList, deleteNotices, deleteNotice, updateNotice } = require('../../controllers/AdminController/notice-controller.js');

router.post('/NoticeCreate/', requireAdmin, noticeCreate);        //done
router.get('/NoticeList/', requireMember("admin","student","teacher"), noticeList);             //done
router.delete("/Notices/", requireAdmin, deleteNotices);
router.delete("/Notice/:id", requireAdmin, deleteNotice);         //done
router.put("/Notice/:id", requireAdmin, updateNotice);

module.exports = router;