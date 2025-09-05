const mongoose = require("mongoose");

const professorSchema = new mongoose.Schema({
    professor_name: {
        type: String,
        required: true,
    },
    professor_id: {
        type: Number,
        unique: true,
    },
    // NEW: Add a unique email field for logging in
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
    },
    dep_id: {
        type: Number,
        required: true,
        ref: 'Department',
    },
    password: {
        type: String,
        required: true,
    },
    // NEW: Add a role field for consistency
    role: {
        type: String,
        default: 'professor'
    }
}, { timestamps: true });

module.exports = mongoose.model("Professor", professorSchema);