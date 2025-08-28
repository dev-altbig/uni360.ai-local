// backend/models/Invention.js
const mongoose = require("mongoose");

const InventionSchema = new mongoose.Schema(
  {
    // === CORE PROJECT DETAILS ===
    project_id: {
      type: Number,
      required: true,
      unique: true,
    },
    u_id: {
      type: Number,
      required: true,
      ref: 'Registration' // BEST PRACTICE: Reference the user model
    },
    pdf_text: {
      type: String,
      required: true,
    },
    project_title: {
      type: String,
      required: true,
      default: "Untitled Project",
    },
    // BEST PRACTICE: Normalize department data by referencing the Department model
    department: {
      dep_id: {
        type: Number,
        required: [true, "Department ID is required"],
        ref: 'Department' 
      },
      dep_name: {
        type: String,
        required: [true, "Department name is required"]
      }
    },
    projectType: {
      type: String,
      enum: ['individual', 'group'],
      default: 'individual'
    },

    // === ROLE & STATUS ===
    role: {
      type: String,
      enum: ['student', 'professor', 'admin'],
      default: 'student'
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'declined'],
      default: 'pending'
    },

    // === APPROVAL WORKFLOW ===
    approvedBy: {
      type: Number,
      ref: 'Professor', // BEST PRACTICE: Reference the professor model
      default: null
    },
    approvedAt: {
      type: Date,
      default: null
    },
    declinedBy: {
      type: Number,
      ref: 'Professor',
      default: null
    },
    declinedAt: {
      type: Date,
      default: null
    },
    declineReason: {
      type: String,
      default: null
    },

    // === PROJECT MEMBERS ===
    members: [{
      u_id: {
        type: Number,
        required: true,
        ref: 'Registration' // BEST PRACTICE: Reference the user model
      },
      name: {
        type: String,
        required: true
      },
      email: {
        type: String,
        required: true
      },
      addedAt: {
        type: Date,
        default: Date.now
      }
    }],
    
    // === MODULE ACCESS ===
    allowedModules: {
      type: [String],
      default: ['innocheck']
    },
    completedModules: {
      type: [String],
      default: []
    },
    
    // === NEW IDF MANAGEMENT FIELDS (ADDED) ===
    current_idf_version: { 
      type: Number, 
      default: 1 
    },
    idf_status: { 
      type: String, 
      enum: ['pending_evaluation', 'needs_revision', 'approved'], 
      default: 'pending_evaluation' 
    },
    initial_novelty_score: { 
      type: Number, 
      default: null 
    },
    can_access_innocheck: { 
      type: Boolean, 
      default: false 
    },
  },
  {
    timestamps: true,
  }
);

// Add indexes
InventionSchema.index({ u_id: 1 });
InventionSchema.index({ project_id: 1 }, { unique: true });
InventionSchema.index({ status: 1 });
InventionSchema.index({ 'department.dep_id': 1 });
InventionSchema.index({ 'members.u_id': 1 });
InventionSchema.index({ idf_status: 1 }); // Index for the new field

const Invention = mongoose.model("Invention", InventionSchema);
module.exports = Invention;