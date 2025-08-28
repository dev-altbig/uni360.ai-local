const mongoose = require('mongoose');

const inventorSchema = new mongoose.Schema({
  prefix: { type: String, trim: true, default: '' },
  givenName: { type: String, required: true, trim: true },
  middleName: { type: String, trim: true, default: '' },
  familyName: { type: String, required: true, trim: true },
  suffix: { type: String, trim: true, default: '' },
  residenceCity: { type: String, trim: true, default: '' },
  residenceState: { type: String, trim: true, default: '' },
  residenceCountry: { type: String, trim: true, default: '' },
  mailingAddress1: { type: String, trim: true, default: '' },
  mailingAddress2: { type: String, trim: true, default: '' },
  mailingCity: { type: String, trim: true, default: '' },
  mailingState: { type: String, trim: true, default: '' },
  mailingPostalCode: { type: String, trim: true, default: '' },
  mailingCountry: { type: String, trim: true, default: '' }
});

const applicantSchema = new mongoose.Schema({
  prefix: { type: String, trim: true, default: '' },
  givenName: { type: String, trim: true, default: '' },
  middleName: { type: String, trim: true, default: '' },
  familyName: { type: String, trim: true, default: '' },
  suffix: { type: String, trim: true, default: '' },
  address1: { type: String, trim: true, default: '' },
  address2: { type: String, trim: true, default: '' },
  city: { type: String, trim: true, default: '' },
  stateProvince: { type: String, trim: true, default: '' },
  country: { type: String, trim: true, default: '' },
  postalCode: { type: String, trim: true, default: '' },
  phoneNumber: { type: String, trim: true, default: '' },
  faxNumber: { type: String, trim: true, default: '' },
  emailAddress: { type: String, trim: true, default: '' }
});

const representativeSchema = new mongoose.Schema({
  prefix: { type: String, trim: true, default: '' },
  givenName: { type: String, trim: true, default: '' },
  middleName: { type: String, trim: true, default: '' },
  familyName: { type: String, trim: true, default: '' },
  suffix: { type: String, trim: true, default: '' },
  registrationNumber: { type: String, trim: true, default: '' }
});

const assigneeSchema = new mongoose.Schema({
  prefix: { type: String, trim: true, default: '' },
  givenName: { type: String, trim: true, default: '' },
  middleName: { type: String, trim: true, default: '' },
  familyName: { type: String, trim: true, default: '' },
  suffix: { type: String, trim: true, default: '' },
  address1: { type: String, trim: true, default: '' },
  address2: { type: String, trim: true, default: '' },
  city: { type: String, trim: true, default: '' },
  stateProvince: { type: String, trim: true, default: '' },
  country: { type: String, trim: true, default: '' },
  postalCode: { type: String, trim: true, default: '' },
  phoneNumber: { type: String, trim: true, default: '' },
  faxNumber: { type: String, trim: true, default: '' },
  emailAddress: { type: String, trim: true, default: '' }
});

const domesticBenefitSchema = new mongoose.Schema({
  priorApplicationStatus: { type: String, trim: true, default: '' },
  priorApplicationNumber: { type: String, trim: true, default: '' },
  continuityType: { type: String, trim: true, default: '' },
  filingDate: { type: Date, default: null }
});

const foreignPrioritySchema = new mongoose.Schema({
  foreignApplicationNumber: { type: String, trim: true, default: '' },
  foreignCountry: { type: String, trim: true, default: '' },
  foreignFilingDate: { type: Date, default: null },
  accessCode: { type: String, trim: true, default: '' }
});

const enclosedApplicationPartsSchema = new mongoose.Schema({
  ads: { type: Boolean, default: false },
  drawings: { type: Boolean, default: false },
  cds: { type: Boolean, default: false },
  other: { type: Boolean, default: false }
});

const qFormsSchema = new mongoose.Schema({
  project_id: {
    type: String,
    ref: 'Project',
    required: true
  },
  u_id: {
    type: String,
    ref: 'User',
    required: true
  },
  titleOfInvention: { type: String, required: true, trim: true },
  applicationNumber: { type: String, trim: true, default: '' },
  attorneyDocketNumber: { type: String, trim: true, default: '' },
  applicationType: { type: String, trim: true, default: '' },
  subjectMatter: { type: String, trim: true, default: '' },
  totalDrawingSheets: { type: Number, default: 0 },
  suggestedFigureForPublication: { type: String, trim: true, default: '' },
  numberOfPagesSpecification: { type: String, trim: true, default: '' },
  pctApplicationNumber: { type: String, trim: true, default: '' },
  filingDate: { type: Date, default: null },
  coverSheetDocketNumber: { type: String, trim: true, default: '' },
  inventors: [inventorSchema],
  applicants: [applicantSchema],
  customerNumber: { type: String, trim: true, default: '' },
  correspondenceEmail: { type: String, trim: true, default: '' },
  correspondenceTelephone: { type: String, trim: true, default: '' },
  correspondenceFirmName: { type: String, trim: true, default: '' },
  correspondenceAddressStreet: { type: String, trim: true, default: '' },
  correspondenceAddressCity: { type: String, trim: true, default: '' },
  correspondenceAddressState: { type: String, trim: true, default: '' },
  correspondenceAddressZip: { type: String, trim: true, default: '' },
  correspondenceAddressCountry: { type: String, trim: true, default: '' },
  representatives: [representativeSchema],
  assignees: [assigneeSchema],
  domesticBenefits: [domesticBenefitSchema],
  foreignPriorities: [foreignPrioritySchema],
  isFilingByReference: { type: Boolean, default: false },
  filingByRefAppNumber: { type: String, trim: true, default: '' },
  filingByRefFilingDate: { type: Date, default: null },
  filingByRefAuthority: { type: String, trim: true, default: '' },
  smallEntityStatusClaimed: { type: String, trim: true, default: '' },
  entityStatus: { type: String, trim: true, default: '' },
  totalFeeAmount: { type: Number, default: 0 },
  methodOfPayment: { type: String, trim: true, default: '' },
  checkOrMoneyOrderDetails: { type: String, trim: true, default: '' },
  creditCardFormDetails: { type: String, trim: true, default: '' },
  depositAccountNumber: { type: String, trim: true, default: '' },
  isGovernmentInterest: { type: Boolean, default: false },
  govAgencyName: { type: String, trim: true, default: '' },
  govContractNumber: { type: String, trim: true, default: '' },
  priorityMailExpressLabel: { type: String, trim: true, default: '' },
  enclosedApplicationParts: enclosedApplicationPartsSchema,
  numberOfCDs: { type: Number, default: null },
  otherEnclosedPartsSpecify: { type: String, trim: true, default: '' },
  signatureName: { type: String, trim: true, default: '' },
  signatureDate: { type: Date, default: null },
  signatureFirstName: { type: String, trim: true, default: '' },
  signatureLastName: { type: String, trim: true, default: '' },
  signatureRegNumber: { type: String, trim: true, default: '' },
  signatureTypedName: { type: String, trim: true, default: '' }
}, {
  timestamps: true
});

module.exports = mongoose.model('QForm', qFormsSchema);