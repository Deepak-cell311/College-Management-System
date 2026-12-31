const mongoose = require("mongoose")

const teacherSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        unique: true,
        required: true,
    },
    password: {
        type: String,
        required: true,
    },
    role: {
        type: String,
        default: "Teacher"
    },
    teachSubject: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'subject'
    },
    teachSclass: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'sclass'
    },
    attendance: [{
        date: {
            type: Date,
            required: true
        },
        status: {
            type: String,
            enum: ['Present', 'Absent'],
            required: true
        }
    }],
    images: [{
        public_id: { type: String, required: true },
        url: { type: String, url: true }
    }]
}, { timestamps: true });

teacherSchema.set("toJSON", {transform: (_doc,ret) => {delete ret.password; return ret;}});

module.exports = mongoose.model("teacher", teacherSchema)