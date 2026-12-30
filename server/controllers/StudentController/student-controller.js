const dotenv = require("dotenv")
dotenv.config()
const bcrypt = require('bcryptjs');
const Student = require('../../models/StudentModel/studentSchema.js');
const Subject = require('../../models/TeacherModel/subjectSchema.js');
const Sclass = require('../../models/StudentModel/sclassSchema.js');
const cloudinary = require('cloudinary').v2
const jwt = require("jsonwebtoken")

const {validId} = require("../../lib/member-auth");
const scalar = (v,max=120) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const validRoll = v => (typeof v === "number" || (typeof v === "string" && /^\d+$/.test(v))) && Number.isSafeInteger(Number(v)) && Number(v)>0;

const studentRegister = async (req, res) => {
    try {
        const {name, rollNum, password, course} = req.body || {};
        if (!scalar(name) || !validRoll(rollNum) || !scalar(password,72) || password.length < 8 || Buffer.byteLength(password)>72 || !scalar(course)) return res.status(400).json({message:"Invalid registration details"});
        const sclassobj = await Sclass.findOne({ sclassName: course });
        if (!sclassobj) {
            return res.status(400).json({ message: 'Class not exists' });
        }
        const existingStudent = await Student.findOne({
            rollNum: req.body.rollNum,
            sclassName: sclassobj._id,
        });
        if (existingStudent) {
            return res.status(409).json({ message: 'Roll Number already exists' });
        }
        const salt = await bcrypt.genSalt(10);
        const hashedPass = await bcrypt.hash(req.body.password, salt);
        const student = new Student({
            name:name.trim(), rollNum:Number(rollNum), role:"Student",
            password: hashedPass,
            sclassName: sclassobj._id,
        });
        let result = await student.save();
        // result.password = undefined;
        res.send(result);
    } catch (err) {
        res.status(500).json(err);
    }
};

const studentLogIn = async (req, res) => {
    const {name, rollNum, password} = req.body || {};
    res.set("Cache-Control","no-store");
    if (!scalar(name) || !validRoll(rollNum) || !scalar(password,72) || Buffer.byteLength(password)>72) return res.status(400).json({message:"Invalid credentials"});
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) return res.status(503).json({message:"Authentication unavailable"});
    try {
        const candidates = await Student.find({rollNum:Number(rollNum),name:name.trim()}).limit(2);
        if (candidates.length !== 1 || !await bcrypt.compare(password,candidates[0].password)) return res.status(401).json({message:"Invalid credentials"});
        const student = await candidates[0].populate("sclassName","sclassName");
        const safeStudent = student.toJSON();
        delete safeStudent.examResult;
        delete safeStudent.attendance;
        const token = jwt.sign({sub:String(student._id),role:"student"},secret,{algorithm:"HS256",expiresIn:"1h"});
        return res.status(200).json({message:"Login successful",student:safeStudent,token});
    } catch {
        return res.status(503).json({message:"Authentication unavailable"});
    }
};

const getStudents = async (req, res) => {
    try {
        // 1. Setup Pagination
        const page = Math.max(1,Math.min(10000,parseInt(req.query.page)||1))
        const limit = Math.max(1,Math.min(100,parseInt(req.query.limit)||10))

        // Skip pages
        const skipPage = (page - 1) * limit

        // 2. If cache data is not present
        const [students, total] = await Promise.all([
            Student.find().populate("sclassName", "sclassName").skip(skipPage).limit(limit),
            Student.countDocuments()
        ])

        if (students.length > 0) {
            let modifiedStudents = students.map((student) => {
                return { ...student._doc, password: undefined };
            });
            const responseData = {
                modifiedStudents,
                page,
                total,
                totalPage: Math.ceil(total / limit)
            }

            return res.send(responseData);
        } else {
            return res.send({ message: "No students found" });
        }
    } catch (err) {
        return res.status(500).json(err);
    }
};

const getStudentDetail = async (req, res) => {
    try {
        let student = await Student.findById(req.params.id)
            .populate("sclassName", "sclassName");
        if (student) {
            student.password = undefined;
            res.send(student);
        }
        else {
            res.send({ message: "No student found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const classStudents = async (req, res) => {
    try {
        let student = await Student.find({ sclassName: req.params.id }).select("name rollNum sclassName attendance examResult");
        if (req.member.role === "teacher") student = student.map(item => ({_id:item._id,name:item.name,rollNum:item.rollNum,attendance:[]}));
        if (student.length > 0) {
            res.send(student)
        } else {
            res.send({ message: "No student found" });
        }
    } catch (err) {
        res.status(500).json({ message: "An error occured", err: err.message });
    }
};

const deleteStudent = async (req, res) => {
    try {
        const result = await Student.findByIdAndDelete(req.params.id)
        res.send(result)
    } catch (err) {
        res.status(500).json(err);
    }
};

const deleteStudents = async (req, res) => {
    try {
        const result = await Student.deleteMany({})
        if (result.deletedCount === 0) {
            res.send({ message: "No students found to delete" })
        } else {
            res.send(result)
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const deleteStudentsByClass = async (req, res) => {
    try {
        const result = await Student.deleteMany({ sclassName: req.params.id })
        if (result.deletedCount === 0) {
            res.send({ message: "No students found to delete" })
        } else {
            res.send(result)
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const updateStudent = async (req, res) => {
    try {
        if (req.body.password) {
            const salt = await bcrypt.genSalt(10)
            req.body.password = await bcrypt.hash(req.body.password, salt)
        }
        let result = await Student.findByIdAndUpdate(req.params.id,
            { $set: req.body },
            { new: true })
        result.password = undefined;
        res.send(result)
    } catch (err) {
        res.status(500).json(err);
    }
};

const updateExamResult = async (req, res) => {
    const { subName, marksObtained } = req.body;
    try {
        const student = await Student.findById(req.params.id);
        if (!student) {
            return res.send({ message: 'Student not found' });
        }
        const existingResult = student.examResult.find(
            (result) => result.subName.toString() === subName
        );
        if (existingResult) {
            existingResult.marksObtained = marksObtained;
        } else {
            student.examResult.push({ subName, marksObtained });
        }
        const result = await student.save();
        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const studentAttendance = async (req, res) => {
    const { subName, status, date } = req.body;
    try {
        const student = await Student.findById(req.params.id);
        if (!student) {
            return res.send({ message: 'Student not found' });
        }
        const subject = await Subject.findOne({ subName: subName });
        const existingAttendance = student.attendance.find(
            (a) => a.date.toDateString() === new Date(date).toDateString() && a.subName.toString() === subName
        );
        if (existingAttendance) {
            existingAttendance.status = status;
        } else {
            const attendedSessions = student.attendance.filter(
                (a) => a.subName.toString() === subName
            ).length;
            if (attendedSessions >= subject.sessions) {
                return res.send({ message: 'Maximum attendance limit reached' });
            }
            student.attendance.push({ date, status, subName });
        }
        const result = await student.save();
        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const studentAttendances = async (req,res) => {
    const {subjectId,attendanceData} = req.body || {};
    if (!validId(subjectId) || !Array.isArray(attendanceData) || !attendanceData.length || attendanceData.length>100) return res.status(400).json({message:"Invalid attendance batch"});
    const ids = new Set();
    for (const row of attendanceData) {
        if (!row || !validId(row.studentId) || ids.has(row.studentId.toLowerCase()) || !["Present","Absent"].includes(row.status) || typeof row.date !== "string" || !Number.isFinite(Date.parse(row.date))) return res.status(400).json({message:"Invalid attendance entry"});
        ids.add(row.studentId.toLowerCase());
    }
    try {
        const subject = await Subject.findById(subjectId);
        if (!subject) return res.status(404).json({message:"Subject not found"});
        const classId = String(subject.sclassName);
        const member = req.member;
        if (member.role === "teacher" && (member.subjectId !== subjectId.toLowerCase() || member.classId !== classId || String(subject.teacher) !== member.id)) return res.status(403).json({message:"Access denied"});
        const students = await Student.find({_id:{$in:[...ids]},sclassName:classId});
        if (students.length !== ids.size) return res.status(403).json({message:"Attendance batch contains an unavailable or out-of-class student"});
        const byId = new Map(students.map(item=>[String(item._id),item]));
        for (const row of attendanceData) {
            const student = byId.get(row.studentId.toLowerCase());
            const date = new Date(row.date);
            const key = date.toISOString().slice(0,10);
            const existing = student.attendance.find(a=>a.date.toISOString().slice(0,10)===key && a.subName===subject.subName);
            if (existing) existing.status=row.status;
            else student.attendance.push({date,status:row.status,subName:subject.subName});
        }
        // Validate the entire batch before saving. Sequential saves are not transactional.
        await Promise.all(students.map(item=>item.validate()));
        for (const student of students) await student.save();
        return res.json({success:true,marked:students.length});
    } catch {
        return res.status(503).json({message:"Attendance save unavailable; refresh records before retrying"});
    }
};

const clearAllStudentsAttendanceBySubject = async (req, res) => {
    const sub = await Subject.findById(req.params.id);
    try {
        const subName = sub.subName;
        const result = await Student.updateMany(
            { 'attendance.subName': subName },
            { $pull: { attendance: { subName } } }
        );
        return res.send(result);
    } catch (err) {
        res.status(500).json(err);
    }
};

const clearAllStudentsAttendance = async (req, res) => {
    try {
        const result = await Student.updateMany(
            { $set: { attendance: [] } }
        );
        return res.send(result);
    } catch (err) {
        res.status(500).json(err);
    }
};

const removeStudentAttendanceBySubject = async (req, res) => {
    const studentId = req.params.id;
    try {
        const subName = req.body.subName;
        const result = await Student.updateOne(
            { _id: studentId },
            { $pull: { attendance: { subName: subName } } }
        );
        return res.send(result);
    } catch (err) {
        res.status(500).json(err);
    }
};

const removeStudentAttendance = async (req, res) => {
    const studentId = req.params.id;
    try {
        const result = await Student.updateOne(
            { _id: studentId },
            { $set: { attendance: [] } }
        );
        return res.send(result);
    } catch (err) {
        res.status(500).json(err);
    }
};

const uploadStudentProfile = async (req, res) => {
    try {
        // console.log("Response data : ", localStorage.getItem('Student'))

        //  Extracting the id of an student --------> use local storage
        const { studentId } = req.body;
        if (!studentId) {
            return res.status(400).json({ message: "Student ID is required" })
        }

        // Check file uploaded or not
        if (!req.files || !req.files.image) {
            return res.status(400).json({ message: 'File is not uploaded yet' })
        }

        const file = req.files.image;

        // Uploading image in cloudinary
        const result = await cloudinary.uploader.upload(file.tempFilePath, {
            folder: "studentProfile"         // Make this on cloudinary
        })

        // Save image details to MongoDB
        const updatingStudent = await Student.findByIdAndUpdate(
            studentId,
            { $push: { images: { public_id: result.public_id, url: result.secure_url } } },
            { new: true }
        )

        if (!updatingStudent) { return res.status(400).json({ message: "Student not found" }) }

        res.status(200).json({
            message: "Image upload successfully",
            imageUrl: result.secure_url,
            student: updatingStudent
        })

    } catch (error) {
        console.error("Image upload failed", error)
        res.status(500).json({ message: "Image upload failed", error: error.message })
    }
}
module.exports = { studentRegister, studentLogIn, getStudents, getStudentDetail, deleteStudents, classStudents, deleteStudent, updateStudent, studentAttendance, studentAttendances, deleteStudentsByClass, updateExamResult, clearAllStudentsAttendanceBySubject, clearAllStudentsAttendance, removeStudentAttendanceBySubject, removeStudentAttendance, uploadStudentProfile };
