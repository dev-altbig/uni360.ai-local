// backend/models/IDFVersion.js
const mongoose = require("mongoose");

const IDFVersionSchema = new mongoose.Schema({
  project_id: { type: Number, required: true },
  u_id: { type: Number, required: true, ref: "registration" },
  version_number: { type: Number, default: 1 },
  idf_content: { type: String, required: true },
  novelty_score: { type: Number, default: null },
  status: { 
    type: String, 
    enum: ['pending_evaluation', 'needs_revision', 'approved', 'under_review', 'ai_enhanced'], 
    default: 'pending_evaluation' 
  },
  ai_suggestions: { type: String, default: null },
  revision_reason: { type: String, default: null },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
  is_current_version: { type: Boolean, default: false },
  innocheck_data_id: { type: mongoose.Schema.Types.ObjectId, ref: 'InnoCheck', default: null }
}, {
  timestamps: true
});

IDFVersionSchema.index({ project_id: 1, version_number: -1 });
IDFVersionSchema.index({ project_id: 1, is_current_version: 1 });

module.exports = mongoose.model("IDFVersion", IDFVersionSchema);