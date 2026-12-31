const mongoose = require("mongoose")

const adminSchema = new mongoose.Schema({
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
    images: [
        {
            public_id: {
                type: String,
                required: true,
            },
            url: {
                type: String,
                required: true,
            }
        }
    ],
    role: {
        type: String,
        default: "Admin"
    }
});

adminSchema.set("toJSON", {transform: (_doc,ret) => {delete ret.password; return ret;}});

module.exports = mongoose.model("admin", adminSchema)