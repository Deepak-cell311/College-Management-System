const dotenv = require('dotenv');
dotenv.config();
const bcrypt = require('bcryptjs');
const Admin = require('../../models/AdminModel/adminSchema.js');
const Sclass = require('../../models/StudentModel/sclassSchema.js');
const Student = require('../../models/StudentModel/studentSchema.js');
const Teacher = require('../../models/TeacherModel/teacherSchema.js');
const Subject = require('../../models/TeacherModel/subjectSchema.js');
const Notice = require('../../models/AdminModel/noticeSchema.js');
const Complain = require('../../models/StudentModel/complainSchema.js');
const cloudinary = require('cloudinary').v2;
const jwt = require("jsonwebtoken");

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

const adminLogIn = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (typeof email !== "string" || typeof password !== "string" ||
            !email.trim() || email.length > 254 || !password || password.length > 128) {
            return res.status(400).json({ message: "Email and password are required" });
        }
        const secret = process.env.JWT_SECRET;
        if (!secret || secret.length < 32) return res.status(503).json({ message: "Authentication unavailable" });
        const admin = await Admin.findOne({ email: email.trim() });
        if (!admin || !await bcrypt.compare(password, admin.password)) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
        admin.password = undefined;
        const token = jwt.sign(
            { sub: String(admin._id), role: "admin" },
            secret,
            { algorithm: "HS256", expiresIn: "1h" }
        );
        return res.status(200).json({ admin, token });
    } catch (error) {
        return res.status(500).json({ message: "Server error" });
    }
}
const getAdminDetail = async (req, res) => {
    try {
        const admin = await Admin.findById(req.params.id);
        if (admin) {
            admin.password = undefined;
            return res.send(admin);
        }
        else {
            return res.send({ message: "No admin found" });
        }
    } catch (err) {
        return res.status(500).json(err);
    }
};

const deleteAdmin = async (req, res) => {
    try {
        const adminId = req.params.id;
        const [admin] = await Promise.all([
            Admin.findByIdAndDelete(adminId),
            Sclass.deleteMany({ college: adminId }),
            Student.deleteMany({ college: adminId }),
            Teacher.deleteMany({ college: adminId }),
            Subject.deleteMany({ college: adminId }),
            Notice.deleteMany({ college: adminId }),
            Complain.deleteMany({ college: adminId }),
        ])
        if (admin) admin.password = undefined;
        return res.send(admin)
    } catch (err) {
        return res.status(500).json(err);
    }
};

const updateAdmin = async (req, res) => {
    try {
        const { name } = req.body;
        if (typeof name !== "string" || !name.trim() || name.trim().length > 100 ||
            Object.keys(req.body).some(key => key !== "name")) {
            return res.status(400).json({ message: "Only a valid profile name may be changed" });
        }
        let result = await Admin.findByIdAndUpdate(req.params.id,
            { $set: { name: name.trim() } },
            { new: true, runValidators: true })
        if (!result) return res.status(404).json({ message: "Admin not found" });
        result.password = undefined;
        return res.send(result)
    } catch (err) {
        return res.status(500).json(err);
    }
};

const uploadProfileImage = async (req, res) => {
    try {
        // Ensure admin ID is provided
        const { adminId } = req.body;
        if (!adminId) {
            return res.status(400).json({ message: "Admin ID is required" });
        }

        // Ensure file is uploaded
        if (!req.files || !req.files.image) {
            return res.status(400).json({ message: "No file uploaded" });
        }

        const file = req.files.image;
        if (Array.isArray(file) || file.size > 5 * 1024 * 1024 ||
            !["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
            return res.status(400).json({ message: "Only JPEG, PNG or WebP up to 5 MB permitted" });
        }

        // Upload file to Cloudinary
        const result = await cloudinary.uploader.upload(file.tempFilePath, {
            folder: "profileImages", resource_type: "image"
        });

        // Save image details to MongoDB
        const updatedAdmin = await Admin.findByIdAndUpdate(
            adminId,
            {
                $push: { images: { public_id: result.public_id, url: result.secure_url } }
            },
            { new: true }
        );

        if (!updatedAdmin) {
            return res.status(404).json({ message: "Admin not found" });
        }

        updatedAdmin.password = undefined;
        return res.status(200).json({
            message: "Image uploaded successfully",
            imageUrl: result.secure_url,
            admin: updatedAdmin
        });

    } catch (error) {
        console.error("Image Upload Error:", error);
        return res.status(500).json({ message: "Image upload failed", error: error.message });
    }
};



module.exports = { adminLogIn, getAdminDetail, deleteAdmin, updateAdmin, uploadProfileImage };