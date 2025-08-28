const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema({
  project_id: {
    type: Number,
    required: true,
    index: true
  },
  u_id: {
    type: Number,
    required: true
  },
  user_name: {
    type: String,
    required: true
  },
  module: {
    type: String,
    required: true,
    enum: ['innocheck', 'provisional', 'draftmaster', 'idspro', 'quickforms']
  },
  content: {
    type: String,
    required: true,
    maxlength: 1000
  },
  parent_comment_id: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  is_reply: {
    type: Boolean,
    default: false
  },
  edited: {
    type: Boolean,
    default: false
  },
  editedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Index for efficient queries
commentSchema.index({ project_id: 1, module: 1, createdAt: -1 });
commentSchema.index({ parent_comment_id: 1 });

module.exports = mongoose.model("Comment", commentSchema);