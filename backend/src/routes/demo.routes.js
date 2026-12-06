const express = require("express");
const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const multer = require("multer");
const { authenticate, authorizeRoles } = require("../middlewares");

const router = express.Router();
const uploadsDirectory = path.join(__dirname, "..", "..", "uploads");
const adminOnly = [authenticate, authorizeRoles("admin")];

const demoUpload = multer({
    storage: multer.diskStorage({
        destination: (req, file, callback) => {
            fs.mkdir(uploadsDirectory, { recursive: true }, (error) => {
                callback(error, uploadsDirectory);
            });
        },
        filename: (req, file, callback) => {
            callback(null, randomUUID());
        },
    }),
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 10,
        fields: 50,
        parts: 60,
    },
});

const serializeFile = (file) => ({
    originalName: file.originalname,
    filename: file.filename,
    mimeType: file.mimetype,
    size: file.size,
    url: `/uploads/${file.filename}`,
});

const uploadedFiles = (req) => {
    if (req.file) return [req.file];
    if (Array.isArray(req.files)) return req.files;
    return Object.values(req.files || {}).flat();
};

const sendUploadResult = (req, res) => {
    console.log(req.file, "req.files:", req.files, req.body); // Debugging line to check uploaded files
    const files = uploadedFiles(req);
    if (!files.length) {
        return res.status(400).json({ message: "At least one file is required" });
    }

    return res.status(201).json({
        message: "File uploaded successfully",
        files: files.map(serializeFile),
        fields: req.body,
    });
};

router.post("/upload", ...adminOnly, demoUpload.single("file"), sendUploadResult);
router.post("/upload/array", ...adminOnly, demoUpload.array("files", 5), sendUploadResult);
router.post(
    "/upload/fields",
    ...adminOnly,
    demoUpload.fields([
        { name: "avatar", maxCount: 1 },
        { name: "gallery", maxCount: 5 },
    ]),
    sendUploadResult,
);
router.post("/upload/any", ...adminOnly, demoUpload.any(), sendUploadResult);
router.post("/upload/none", ...adminOnly, demoUpload.none(), (req, res) => {
    res.status(200).json({ message: "No files accepted", fields: req.body });
});

module.exports = router;