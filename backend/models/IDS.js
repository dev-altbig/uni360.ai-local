const mongoose = require('mongoose');

const usPatentSchema = new mongoose.Schema({
  examinerInitial: {type: String},
  patentNumber: {type: String},
  kindCode: {type: String},
  issueDate: {type: Date},
  patentee: { type: String},
  relevantPassage: {type: String, trim: true }
});

const usPatentAppSchema = new mongoose.Schema({
  examinerInitial: {type: String},
  publicationNumber: {type: String },
  kindCode: {type: String},
  publicationDate: {type: Date},
  patentee: {type: String},
  relevantPassage: {type: String}
});

const foreignPatentSchema = new mongoose.Schema({
  examinerInitial: {type: String},
  foreignNumber: {type: String},
  countryCode: {type: String},
  kindCode: {type: String},
  publicationDate: {type: Date},
  patentee: {type: String},
  relevantPassage: {type: String},
  translation: {type: Boolean,default: false}
});

const nonPatentLiteratureSchema = new mongoose.Schema({
  examinerInitial: {type: String},
  description: {type: String},
  translation: {type: Boolean,default: false}
});

const citationStatusSchema = new mongoose.Schema({
  citationType: {
    type: String,
    enum: ['usPatent', 'usPatentApplication', 'foreignPatent', 'nonPatentLiterature']
  },
  citationId: {type: mongoose.Schema.Types.ObjectId,required: true},
  isConsidered: {type: Boolean,default: false},
  isConforming: {type: Boolean,default: true}
}, {
  _id: false
});

const examinerSignatureSchema = new mongoose.Schema({
  examinerSignature: {type: String,trim: true},
  dateConsidered: {type: Date},
  citationStatuses: [citationStatusSchema]
}, {
  _id: false
});

const signatureSchema = new mongoose.Schema({
  signature: {type: String},
  date: {type: Date},
  printedName: {type: String},
  registrationNumber: {type: String}
}, {
  _id: false
});

const idsSchema = new mongoose.Schema({
  project_id: { type: String, required: true, index: true },
  u_id: { type: Number, required: true, index: true },
  applicationNumber: {type: String, required: true },
  filingDate: {type: Date},
  firstNamedInventor: {type: String},
  artUnit: {type: String},
  examinerName: {type: String},
  attorneyDocketNumber: {type: String},
  usPatents: [usPatentSchema],
  usPatentApplications: [usPatentAppSchema],
  foreignPatents: [foreignPatentSchema],
  nonPatentLiterature: [nonPatentLiteratureSchema],
  examinerSignature: examinerSignatureSchema,
  certificationOption: {
    type: String,
    enum: ['1', '2'],
    trim: true,
    required: true
  },
  signature: signatureSchema
}, {
  timestamps: true,
});

idsSchema.index({ applicationNumber: 1, project_id: 1, u_id: 1 }, { unique: true });

module.exports = mongoose.model('IDS', idsSchema);