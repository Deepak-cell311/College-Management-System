const fileUpload = require("express-fileupload");
const cloudinary = require("cloudinary").v2;

// Install after identity authentication. Memory-backed, one bounded file; no temp files.
const parseProfileUpload = fileUpload({
    abortOnLimit: true, uploadTimeout: 10000,
    limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 2, fieldSize: 1024, parts: 3 }
});
function profileImage(req, res, next) {
    const file = req.files?.image;
    const data = file?.data;
    if (!file || Array.isArray(file) || file.truncated || !Buffer.isBuffer(data) || data.length < 12 || data.length > 5 * 1024 * 1024) {
        return res.status(400).json({ message: "One JPEG, PNG or WebP image up to 5 MB required" });
    }
    const valid = (file.mimetype === "image/jpeg" && data[0] === 255 && data[1] === 216 && data[2] === 255) ||
        (file.mimetype === "image/png" && data.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) ||
        (file.mimetype === "image/webp" && data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP");
    if (!valid) return res.status(400).json({ message: "Invalid image format" });
    next();
}
function uploadProfile(file, folder) {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ folder, resource_type: "image", allowed_formats: ["jpg", "jpeg", "png", "webp"], timeout: 15000 }, (err, result) => err ? reject(err) : resolve(result));
        stream.on("error", reject);
        stream.end(file.data);
    });
}
module.exports = { parseProfileUpload, profileImage, uploadProfile };
