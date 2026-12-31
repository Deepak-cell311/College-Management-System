const { parseProfileUpload, profileImage } = require("../../lib/profile-upload");
const router = require('express').Router();
const { adminLogIn, deleteAdmin, getAdminDetail, updateAdmin, uploadProfileImage } = require('../../controllers/AdminController/admin-controller.js');

const { requireAdmin, ownAdmin } = require("../../lib/admin-auth");
const ownPath = ownAdmin(req => req.params.id);
router.post('/AdminLogin', adminLogIn);
router.get("/Admin/:id", requireAdmin, ownPath, getAdminDetail);
router.delete("/Admin/:id", requireAdmin, ownPath, deleteAdmin);
router.put("/Admin/:id", requireAdmin, ownPath, updateAdmin);
router.post("/Admin/profileImage", requireAdmin, parseProfileUpload, ownAdmin(req => req.body.adminId), profileImage, uploadProfileImage);

module.exports = router;