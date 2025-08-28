import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import axios from "axios";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import "./QForms.css";
import { saveAs } from "file-saver";
import { useToast } from "../../context/ToastContext";

const API_BASE_URL = "http://localhost:5000"; // Your backend API base URL

// --- Helper initial state objects ---
const initialInventor = {
  prefix: "", givenName: "", middleName: "", familyName: "", suffix: "",
  residenceCity: "", residenceState: "", residenceCountry: "",
  mailingAddress1: "", mailingAddress2: "", mailingCity: "", mailingState: "",
  mailingPostalCode: "", mailingCountry: "",
};
const initialApplicant = {
  prefix: "", givenName: "", middleName: "", familyName: "", suffix: "",
  address1: "", address2: "", city: "", stateProvince: "", country: "",
  postalCode: "", phoneNumber: "", faxNumber: "", emailAddress: "",
};
const initialRepresentative = {
  prefix: "", givenName: "", middleName: "", familyName: "", suffix: "",
  registrationNumber: "",
};
const initialAssignee = {
  prefix: "", givenName: "", middleName: "", familyName: "", suffix: "",
  address1: "", address2: "", city: "", stateProvince: "", country: "",
  postalCode: "", phoneNumber: "", faxNumber: "", emailAddress: "",
};
const initialDomesticBenefit = {
  priorApplicationStatus: "", priorApplicationNumber: "",
  continuityType: "", filingDate: "", 
};
const initialForeignPriority = {
  foreignApplicationNumber: "", foreignCountry: "",
  foreignFilingDate: "", 
  accessCode: "",
};

const initialFormDataState = {
  project_id: "", 
  u_id: "",       
  titleOfInvention: "",
  applicationNumber: "", 
  attorneyDocketNumber: "",
  applicationType: "",
  subjectMatter: "",
  totalDrawingSheets: "", 
  suggestedFigureForPublication: "",
  numberOfPagesSpecification: "",
  pctApplicationNumber: "",
  filingDate: "", 
  coverSheetDocketNumber: "", 
  inventors: [{ ...initialInventor }],
  applicants: [{ ...initialApplicant }],
  customerNumber: "",
  correspondenceEmail: "",
  correspondenceTelephone: "",
  correspondenceFirmName: "",
  correspondenceAddressStreet: "",
  correspondenceAddressCity: "",
  correspondenceAddressState: "",
  correspondenceAddressZip: "",
  correspondenceAddressCountry: "",
  representatives: [{ ...initialRepresentative }],
  assignees: [{ ...initialAssignee }],
  domesticBenefits: [{ ...initialDomesticBenefit }],
  foreignPriorities: [{ ...initialForeignPriority }],
  isFilingByReference: false,
  filingByRefAppNumber: "",
  filingByRefFilingDate: "", 
  filingByRefAuthority: "",
  smallEntityStatusClaimed: "no",
  entityStatus: "",
  totalFeeAmount: "", 
  methodOfPayment: "",
  checkOrMoneyOrderDetails: "",
  creditCardFormDetails: "",
  depositAccountNumber: "",
  isGovernmentInterest: false,
  govAgencyName: "",
  govContractNumber: "",
  priorityMailExpressLabel: "",
  enclosedApplicationParts: {
    ads: false, drawings: false, cds: false, other: false,
  },
  numberOfCDs: "", 
  otherEnclosedPartsSpecify: "",
  signatureName: "",
  signatureDate: "", 
  signatureFirstName: "",
  signatureLastName: "",
  signatureRegNumber: "",
  signatureTypedName: "",
};

// --- Section Components (Stubs - assumed complete) ---
// ... (Your existing section components: InventionApplicationDetails, InventorSection, etc. remain unchanged) ...
const InventionApplicationDetails = ({ formData, handleChange }) => (
  <div className="qf-section-card">
    <h2>Invention & Application Details</h2>
    <div className="row">
      <div className="col-md-6 qf-mb-3">
        <label htmlFor="titleOfInvention" className="qf-form-label">Title of the Invention</label>
        <input type="text" className="qf-form-control" id="titleOfInvention" name="titleOfInvention" value={formData.titleOfInvention || ""} onChange={handleChange} placeholder="Enter invention title"/>
      </div>
      <div className="col-md-3 qf-mb-3">
        <label htmlFor="applicationNumber" className="qf-form-label">Application Number</label>
        <input type="text" className="qf-form-control" id="applicationNumber" name="applicationNumber" value={formData.applicationNumber || ""} onChange={handleChange} placeholder="e.g., 12/345,678"/>
      </div>
      <div className="col-md-3 qf-mb-3">
        <label htmlFor="attorneyDocketNumber" className="qf-form-label">Attorney Docket Number</label>
        <input type="text" className="qf-form-control" id="attorneyDocketNumber" name="attorneyDocketNumber" value={formData.attorneyDocketNumber || ""} onChange={handleChange} placeholder="e.g., ABC-123"/>
      </div>
      <div className="col-md-3 qf-mb-3">
        <label htmlFor="applicationType" className="qf-form-label">Application Type</label>
        <input type="text" className="qf-form-control" id="applicationType" name="applicationType" value={formData.applicationType || ""} onChange={handleChange} placeholder="e.g., Utility, Design"/>
      </div>
      <div className="col-md-3 qf-mb-3">
        <label htmlFor="filingDate" className="qf-form-label">Filing Date</label>
        <input type="date" className="qf-form-control" id="filingDate" name="filingDate" value={formData.filingDate || ""} onChange={handleChange}/>
      </div>
      <div className="col-md-6 qf-mb-3">
        <label htmlFor="subjectMatter" className="qf-form-label">Subject Matter</label>
        <textarea className="qf-form-control" id="subjectMatter" name="subjectMatter" value={formData.subjectMatter || ""} onChange={handleChange} placeholder="Describe technical field" rows="2"></textarea>
      </div>
      <div className="col-md-3 qf-mb-3">
        <label htmlFor="totalDrawingSheets" className="qf-form-label">Total Drawing Sheets</label>
        <input type="number" className="qf-form-control" id="totalDrawingSheets" name="totalDrawingSheets" value={formData.totalDrawingSheets === null || formData.totalDrawingSheets === undefined ? "" : formData.totalDrawingSheets} onChange={handleChange} placeholder="e.g., 5"/>
      </div>
      <div className="col-md-3 qf-mb-3">
        <label htmlFor="suggestedFigureForPublication" className="qf-form-label">Suggested Figure for Publication</label>
        <input type="text" className="qf-form-control" id="suggestedFigureForPublication" name="suggestedFigureForPublication" value={formData.suggestedFigureForPublication || ""} onChange={handleChange} placeholder="e.g., FIG. 1"/>
      </div>
      <div className="col-md-3 qf-mb-3">
        <label htmlFor="numberOfPagesSpecification" className="qf-form-label">Pages for Specification</label>
        <input type="number" className="qf-form-control" id="numberOfPagesSpecification" name="numberOfPagesSpecification" value={formData.numberOfPagesSpecification === null || formData.numberOfPagesSpecification === undefined ? "" : formData.numberOfPagesSpecification} onChange={handleChange} placeholder="e.g., 20"/>
      </div>
      <div className="col-md-3 qf-mb-3">
        <label htmlFor="pctApplicationNumber" className="qf-form-label">PCT International App No.</label>
        <input type="text" className="qf-form-control" id="pctApplicationNumber" name="pctApplicationNumber" value={formData.pctApplicationNumber || ""} onChange={handleChange} placeholder="e.g., PCT/US2023/12345"/>
      </div>
      <div className="col-md-3 qf-mb-3">
        <label htmlFor="coverSheetDocketNumber" className="qf-form-label">Docket Number (Cover Sheet)</label>
        <input type="text" className="qf-form-control" id="coverSheetDocketNumber" name="coverSheetDocketNumber" value={formData.coverSheetDocketNumber || ""} onChange={handleChange} placeholder="If different"/>
      </div>
    </div>
  </div>
);
const InventorSection = ({ inventors, handleInventorChange, addInventor, removeInventor }) => (
  <div className="qf-section-card">
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <h2>Inventor Details</h2>
      <button type="button" className="btn-stl-4 w-auto" style={{ border: "1px solid green" }} onClick={addInventor}>+ Add Inventor</button>
    </div>
    {inventors.map((inventor, index) => (
      <div key={index} className="qf-pt-2" style={{ borderTop: index > 0 ? "1px dashed #ccc" : "none", marginTop: index > 0 ? "1rem" : "0" }}>
        {inventors.length > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
            <h4>Inventor {index + 1}</h4>
            {inventors.length > 1 && <button type="button" className="btn-stl-3 w-auto h-auto" style={{ border: "1px solid red" }} onClick={() => removeInventor(index)}>Remove Inventor</button>}
          </div>
        )}
        <div className="row">
          <div className="col-md-2 qf-mb-3"><label className="qf-form-label">Prefix</label><input type="text" className="qf-form-control" name="prefix" value={inventor.prefix || ""} onChange={(e) => handleInventorChange(index, e)} placeholder="Mr./Ms."/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Given Name</label><input type="text" className="qf-form-control" name="givenName" value={inventor.givenName || ""} onChange={(e) => handleInventorChange(index, e)}/></div>
          <div className="col-md-2 qf-mb-3"><label className="qf-form-label">Middle Name</label><input type="text" className="qf-form-control" name="middleName" value={inventor.middleName || ""} onChange={(e) => handleInventorChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Family Name</label><input type="text" className="qf-form-control" name="familyName" value={inventor.familyName || ""} onChange={(e) => handleInventorChange(index, e)}/></div>
          <div className="col-md-2 qf-mb-3"><label className="qf-form-label">Suffix</label><input type="text" className="qf-form-control" name="suffix" value={inventor.suffix || ""} onChange={(e) => handleInventorChange(index, e)} placeholder="Jr./Sr."/></div>
        </div>
        <h3>Residence</h3>
        <div className="row">
          <div className="col-md-4 qf-mb-3"><label className="qf-form-label">City</label><input type="text" className="qf-form-control" name="residenceCity" value={inventor.residenceCity || ""} onChange={(e) => handleInventorChange(index, e)}/></div>
          <div className="col-md-4 qf-mb-3"><label className="qf-form-label">State/Province</label><input type="text" className="qf-form-control" name="residenceState" value={inventor.residenceState || ""} onChange={(e) => handleInventorChange(index, e)}/></div>
          <div className="col-md-4 qf-mb-3"><label className="qf-form-label">Country</label><input type="text" className="qf-form-control" name="residenceCountry" value={inventor.residenceCountry || ""} onChange={(e) => handleInventorChange(index, e)}/></div>
        </div>
        <h3>Mailing Address</h3>
        <div className="row">
          <div className="col-md-6 qf-mb-3"><label className="qf-form-label">Address 1</label><input type="text" className="qf-form-control" name="mailingAddress1" value={inventor.mailingAddress1 || ""} onChange={(e) => handleInventorChange(index, e)}/></div>
          <div className="col-md-6 qf-mb-3"><label className="qf-form-label">Address 2</label><input type="text" className="qf-form-control" name="mailingAddress2" value={inventor.mailingAddress2 || ""} onChange={(e) => handleInventorChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">City</label><input type="text" className="qf-form-control" name="mailingCity" value={inventor.mailingCity || ""} onChange={(e) => handleInventorChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">State/Province</label><input type="text" className="qf-form-control" name="mailingState" value={inventor.mailingState || ""} onChange={(e) => handleInventorChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Postal Code</label><input type="text" className="qf-form-control" name="mailingPostalCode" value={inventor.mailingPostalCode || ""} onChange={(e) => handleInventorChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Country</label><input type="text" className="qf-form-control" name="mailingCountry" value={inventor.mailingCountry || ""} onChange={(e) => handleInventorChange(index, e)}/></div>
        </div>
      </div>
    ))}
    {inventors.length === 0 && <p>No inventors added yet.</p>}
  </div>
);
const ApplicantSection = ({ applicants, handleApplicantChange, addApplicant, removeApplicant }) => (
  <div className="qf-section-card">
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <h2>Applicant Details</h2>
      <button type="button" className="btn-stl-4 w-auto" style={{ border: "1px solid green" }} onClick={addApplicant}>+ Add Applicant</button>
    </div>
    {applicants.map((applicant, index) => (
      <div key={index} className="qf-pt-2" style={{ borderTop: index > 0 ? "1px dashed #ccc" : "none", marginTop: index > 0 ? "1rem" : "0" }}>
        {applicants.length > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
            <h4>Applicant {index + 1}</h4>
            {applicants.length > 1 && <button type="button" className="btn-stl-3 w-auto h-auto" style={{ border: "1px solid red" }} onClick={() => removeApplicant(index)}>Remove Applicant</button>}
          </div>
        )}
        <div className="row">
          <div className="col-md-2 qf-mb-3"><label className="qf-form-label">Prefix</label><input type="text" className="qf-form-control" name="prefix" value={applicant.prefix || ""} onChange={(e) => handleApplicantChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Given Name</label><input type="text" className="qf-form-control" name="givenName" value={applicant.givenName || ""} onChange={(e) => handleApplicantChange(index, e)}/></div>
          <div className="col-md-2 qf-mb-3"><label className="qf-form-label">Middle Name</label><input type="text" className="qf-form-control" name="middleName" value={applicant.middleName || ""} onChange={(e) => handleApplicantChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Family Name</label><input type="text" className="qf-form-control" name="familyName" value={applicant.familyName || ""} onChange={(e) => handleApplicantChange(index, e)}/></div>
          <div className="col-md-2 qf-mb-3"><label className="qf-form-label">Suffix</label><input type="text" className="qf-form-control" name="suffix" value={applicant.suffix || ""} onChange={(e) => handleApplicantChange(index, e)}/></div>
        </div>
        <h3>Applicant Address</h3>
        <div className="row">
          <div className="col-md-6 qf-mb-3"><label className="qf-form-label">Address 1</label><input type="text" className="qf-form-control" name="address1" value={applicant.address1 || ""} onChange={(e) => handleApplicantChange(index, e)}/></div>
          <div className="col-md-6 qf-mb-3"><label className="qf-form-label">Address 2</label><input type="text" className="qf-form-control" name="address2" value={applicant.address2 || ""} onChange={(e) => handleApplicantChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">City</label><input type="text" className="qf-form-control" name="city" value={applicant.city || ""} onChange={(e) => handleApplicantChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">State/Province</label><input type="text" className="qf-form-control" name="stateProvince" value={applicant.stateProvince || ""} onChange={(e) => handleApplicantChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Postal Code</label><input type="text" className="qf-form-control" name="postalCode" value={applicant.postalCode || ""} onChange={(e) => handleApplicantChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Country</label><input type="text" className="qf-form-control" name="country" value={applicant.country || ""} onChange={(e) => handleApplicantChange(index, e)}/></div>
          <div className="col-md-4 qf-mb-3"><label className="qf-form-label">Phone</label><input type="tel" className="qf-form-control" name="phoneNumber" value={applicant.phoneNumber || ""} onChange={(e) => handleApplicantChange(index, e)}/></div>
          <div className="col-md-4 qf-mb-3"><label className="qf-form-label">Fax</label><input type="tel" className="qf-form-control" name="faxNumber" value={applicant.faxNumber || ""} onChange={(e) => handleApplicantChange(index, e)}/></div>
          <div className="col-md-4 qf-mb-3"><label className="qf-form-label">Email</label><input type="email" className="qf-form-control" name="emailAddress" value={applicant.emailAddress || ""} onChange={(e) => handleApplicantChange(index, e)}/></div>
        </div>
      </div>
    ))}
    {applicants.length === 0 && <p>No applicants added yet.</p>}
  </div>
);
const CorrespondenceDetails = ({ formData, handleChange }) => (
  <div className="qf-section-card">
    <h2>Correspondence Details</h2>
    <div className="row">
      <div className="col-md-4 qf-mb-3"><label className="qf-form-label">Customer Number</label><input type="text" className="qf-form-control" name="customerNumber" value={formData.customerNumber || ""} onChange={handleChange}/></div>
      <div className="col-md-4 qf-mb-3"><label className="qf-form-label">Email Address</label><input type="email" className="qf-form-control" name="correspondenceEmail" value={formData.correspondenceEmail || ""} onChange={handleChange}/></div>
      <div className="col-md-4 qf-mb-3"><label className="qf-form-label">Telephone</label><input type="tel" className="qf-form-control" name="correspondenceTelephone" value={formData.correspondenceTelephone || ""} onChange={handleChange}/></div>
      <div className="col-md-12 qf-mb-3"><label className="qf-form-label">Firm or Individual Name</label><input type="text" className="qf-form-control" name="correspondenceFirmName" value={formData.correspondenceFirmName || ""} onChange={handleChange}/></div>
      <h3>Correspondence Address</h3>
      <div className="col-md-12 qf-mb-3"><label className="qf-form-label">Street Address</label><input type="text" className="qf-form-control" name="correspondenceAddressStreet" value={formData.correspondenceAddressStreet || ""} onChange={handleChange}/></div>
      <div className="col-md-3 qf-mb-3"><label className="qf-form-label">City</label><input type="text" className="qf-form-control" name="correspondenceAddressCity" value={formData.correspondenceAddressCity || ""} onChange={handleChange}/></div>
      <div className="col-md-3 qf-mb-3"><label className="qf-form-label">State</label><input type="text" className="qf-form-control" name="correspondenceAddressState" value={formData.correspondenceAddressState || ""} onChange={handleChange}/></div>
      <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Zip/Postal Code</label><input type="text" className="qf-form-control" name="correspondenceAddressZip" value={formData.correspondenceAddressZip || ""} onChange={handleChange}/></div>
      <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Country</label><input type="text" className="qf-form-control" name="correspondenceAddressCountry" value={formData.correspondenceAddressCountry || ""} onChange={handleChange}/></div>
    </div>
  </div>
);
const RepresentativeSection = ({ representatives, handleRepChange, addRep, removeRep }) => (
  <div className="qf-section-card">
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <h2>Representative Details</h2>
      <button type="button" className="btn-stl-4 w-auto" style={{ border: "1px solid green" }} onClick={addRep}>+ Add Representative</button>
    </div>
    {representatives.map((rep, index) => (
      <div key={index} className="qf-pt-2" style={{ borderTop: index > 0 ? "1px dashed #ccc" : "none", marginTop: index > 0 ? "1rem" : "0" }}>
        {representatives.length > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
            <h4>Representative {index + 1}</h4>
            {representatives.length > 1 && <button type="button" className="btn-stl-3 w-auto h-auto" style={{ border: "1px solid red" }} onClick={() => removeRep(index)}>Remove</button>}
          </div>
        )}
        <div className="row">
          <div className="col-md-2 qf-mb-3"><label className="qf-form-label">Prefix</label><input type="text" className="qf-form-control" name="prefix" value={rep.prefix || ""} onChange={(e) => handleRepChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Given Name</label><input type="text" className="qf-form-control" name="givenName" value={rep.givenName || ""} onChange={(e) => handleRepChange(index, e)}/></div>
          <div className="col-md-2 qf-mb-3"><label className="qf-form-label">Middle Name</label><input type="text" className="qf-form-control" name="middleName" value={rep.middleName || ""} onChange={(e) => handleRepChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Family Name</label><input type="text" className="qf-form-control" name="familyName" value={rep.familyName || ""} onChange={(e) => handleRepChange(index, e)}/></div>
          <div className="col-md-2 qf-mb-3"><label className="qf-form-label">Suffix</label><input type="text" className="qf-form-control" name="suffix" value={rep.suffix || ""} onChange={(e) => handleRepChange(index, e)}/></div>
          <div className="col-md-4 qf-mb-3"><label className="qf-form-label">Registration Number</label><input type="text" className="qf-form-control" name="registrationNumber" value={rep.registrationNumber || ""} onChange={(e) => handleRepChange(index, e)}/></div>
        </div>
      </div>
    ))}
    {representatives.length === 0 && <p>No representatives added yet.</p>}
  </div>
);
const DomesticBenefitSection = ({ benefits, handleChange, addBenefit, removeBenefit }) => (
  <div className="qf-section-card">
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <h2>Domestic Benefit / National Stage</h2>
      <button type="button" className="btn-stl-4 w-auto" style={{ border: "1px solid green" }} onClick={addBenefit}>+ Add Prior Application</button>
    </div>
    {benefits.map((benefit, index) => (
      <div key={index} className="qf-pt-2" style={{ borderTop: index > 0 ? "1px dashed #ccc" : "none", marginTop: index > 0 ? "1rem" : "0" }}>
        {benefits.length > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
            <h4>Prior Application {index + 1}</h4>
            {benefits.length > 1 && <button type="button" className="btn-stl-3 w-auto h-auto" style={{ border: "1px solid red" }} onClick={() => removeBenefit(index)}>Remove</button>}
          </div>
        )}
        <div className="row">
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Prior App Status</label><input type="text" className="qf-form-control" name="priorApplicationStatus" value={benefit.priorApplicationStatus || ""} onChange={(e) => handleChange(index, e, "domesticBenefits")}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Prior App Number</label><input type="text" className="qf-form-control" name="priorApplicationNumber" value={benefit.priorApplicationNumber || ""} onChange={(e) => handleChange(index, e, "domesticBenefits")}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Continuity Type</label><input type="text" className="qf-form-control" name="continuityType" value={benefit.continuityType || ""} onChange={(e) => handleChange(index, e, "domesticBenefits")}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Filing / 371(c) Date</label><input type="date" className="qf-form-control" name="filingDate" value={benefit.filingDate || ""} onChange={(e) => handleChange(index, e, "domesticBenefits")}/></div>
        </div>
      </div>
    ))}
    {benefits.length === 0 && <p>No domestic benefit applications added yet.</p>}
  </div>
);
const FilingByReferenceSection = ({ formData, handleChange, toggleChange }) => (
  <div className="qf-section-card">
    <h2>Filing by Reference</h2>
    <div className="qf-mb-3">
       <input type="checkbox" id="isFilingByReference" name="isFilingByReference" className="qf-form-check-input" checked={formData.isFilingByReference || false} onChange={toggleChange}/>
      <label htmlFor="isFilingByReference" className="qf-form-check-label ms-2">This application is being filed by reference to a previously filed application.</label>
    </div>
    {formData.isFilingByReference && (
      <div className="row">
        <div className="col-md-4 qf-mb-3"><label className="qf-form-label">Previously Filed Application Number</label><input type="text" className="qf-form-control" name="filingByRefAppNumber" value={formData.filingByRefAppNumber || ""} onChange={handleChange}/></div>
        <div className="col-md-4 qf-mb-3"><label className="qf-form-label">Filing Date</label><input type="date" className="qf-form-control" name="filingByRefFilingDate" value={formData.filingByRefFilingDate || ""} onChange={handleChange}/></div>
        <div className="col-md-4 qf-mb-3"><label className="qf-form-label">IP Authority or Country</label><input type="text" className="qf-form-control" name="filingByRefAuthority" value={formData.filingByRefAuthority || ""} onChange={handleChange}/></div>
      </div>
    )}
  </div>
);
const ForeignPrioritySection = ({ priorities, handleChange, addPriority, removePriority }) => (
  <div className="qf-section-card">
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <h2>Foreign Priority Details</h2>
      <button type="button" className="btn-stl-4 w-auto" style={{ border: "1px solid green" }} onClick={addPriority}>+ Add Foreign Priority</button>
    </div>
    {priorities.map((priority, index) => (
      <div key={index} className="qf-pt-2" style={{ borderTop: index > 0 ? "1px dashed #ccc" : "none", marginTop: index > 0 ? "1rem" : "0" }}>
        {priorities.length > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
            <h4>Foreign Priority {index + 1}</h4>
            {priorities.length > 1 && <button type="button" className="btn-stl-3 w-auto h-auto" style={{ border: "1px solid red" }} onClick={() => removePriority(index)}>Remove</button>}
          </div>
        )}
        <div className="row">
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Foreign App Number</label><input type="text" className="qf-form-control" name="foreignApplicationNumber" value={priority.foreignApplicationNumber || ""} onChange={(e) => handleChange(index, e, "foreignPriorities")}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Foreign Country</label><input type="text" className="qf-form-control" name="foreignCountry" value={priority.foreignCountry || ""} onChange={(e) => handleChange(index, e, "foreignPriorities")}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Foreign Filing Date</label><input type="date" className="qf-form-control" name="foreignFilingDate" value={priority.foreignFilingDate || ""} onChange={(e) => handleChange(index, e, "foreignPriorities")}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Access Code</label><input type="text" className="qf-form-control" name="accessCode" value={priority.accessCode || ""} onChange={(e) => handleChange(index, e, "foreignPriorities")}/></div>
        </div>
      </div>
    ))}
    {priorities.length === 0 && <p>No foreign priorities added yet.</p>}
  </div>
);
const AssigneeSection = ({ assignees, handleAssigneeChange, addAssignee, removeAssignee }) => (
  <div className="qf-section-card">
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <h2>Assignee Details</h2>
      <button type="button" className="btn-stl-4 w-auto" style={{ border: "1px solid green" }} onClick={addAssignee}>+ Add Assignee</button>
    </div>
    {assignees.map((assignee, index) => (
      <div key={index} className="qf-pt-2" style={{ borderTop: index > 0 ? "1px dashed #ccc" : "none", marginTop: index > 0 ? "1rem" : "0" }}>
        {assignees.length > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
            <h4>Assignee {index + 1}</h4>
            {assignees.length > 1 && <button type="button" className="btn-stl-3 w-auto h-auto" style={{ border: "1px solid red" }} onClick={() => removeAssignee(index)}>Remove</button>}
          </div>
        )}
        <div className="row">
          <div className="col-md-2 qf-mb-3"><label className="qf-form-label">Prefix</label><input type="text" className="qf-form-control" name="prefix" value={assignee.prefix || ""} onChange={(e) => handleAssigneeChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Given Name</label><input type="text" className="qf-form-control" name="givenName" value={assignee.givenName || ""} onChange={(e) => handleAssigneeChange(index, e)}/></div>
          <div className="col-md-2 qf-mb-3"><label className="qf-form-label">Middle Name</label><input type="text" className="qf-form-control" name="middleName" value={assignee.middleName || ""} onChange={(e) => handleAssigneeChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Family Name / Org. Name</label><input type="text" className="qf-form-control" name="familyName" value={assignee.familyName || ""} onChange={(e) => handleAssigneeChange(index, e)}/></div>
          <div className="col-md-2 qf-mb-3"><label className="qf-form-label">Suffix</label><input type="text" className="qf-form-control" name="suffix" value={assignee.suffix || ""} onChange={(e) => handleAssigneeChange(index, e)}/></div>
        </div>
        <h3>Assignee Address</h3>
        <div className="row">
          <div className="col-md-6 qf-mb-3"><label className="qf-form-label">Address 1</label><input type="text" className="qf-form-control" name="address1" value={assignee.address1 || ""} onChange={(e) => handleAssigneeChange(index, e)}/></div>
          <div className="col-md-6 qf-mb-3"><label className="qf-form-label">Address 2</label><input type="text" className="qf-form-control" name="address2" value={assignee.address2 || ""} onChange={(e) => handleAssigneeChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">City</label><input type="text" className="qf-form-control" name="city" value={assignee.city || ""} onChange={(e) => handleAssigneeChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">State/Province</label><input type="text" className="qf-form-control" name="stateProvince" value={assignee.stateProvince || ""} onChange={(e) => handleAssigneeChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Postal Code</label><input type="text" className="qf-form-control" name="postalCode" value={assignee.postalCode || ""} onChange={(e) => handleAssigneeChange(index, e)}/></div>
          <div className="col-md-3 qf-mb-3"><label className="qf-form-label">Country</label><input type="text" className="qf-form-control" name="country" value={assignee.country || ""} onChange={(e) => handleAssigneeChange(index, e)}/></div>
          <div className="col-md-4 qf-mb-3"><label className="qf-form-label">Phone</label><input type="tel" className="qf-form-control" name="phoneNumber" value={assignee.phoneNumber || ""} onChange={(e) => handleAssigneeChange(index, e)}/></div>
          <div className="col-md-4 qf-mb-3"><label className="qf-form-label">Fax</label><input type="tel" className="qf-form-control" name="faxNumber" value={assignee.faxNumber || ""} onChange={(e) => handleAssigneeChange(index, e)}/></div>
          <div className="col-md-4 qf-mb-3"><label className="qf-form-label">Email</label><input type="email" className="qf-form-control" name="emailAddress" value={assignee.emailAddress || ""} onChange={(e) => handleAssigneeChange(index, e)}/></div>
        </div>
      </div>
    ))}
    {assignees.length === 0 && <p>No assignees added yet.</p>}
  </div>
);
const FeesPaymentSection = ({ formData, handleChange }) => (
  <div className="qf-section-card">
    <h2>Fees and Payment</h2>
    <div className="row">
      <div className="col-md-4 qf-mb-3"><label htmlFor="smallEntityStatusClaimed" className="qf-form-label">Small Entity Status Claimed (ADS)</label><select className="qf-form-control" name="smallEntityStatusClaimed" value={formData.smallEntityStatusClaimed || "no"} onChange={handleChange}><option value="no">No</option><option value="yes">Yes</option></select></div>
      <div className="col-md-4 qf-mb-3"><label htmlFor="entityStatus" className="qf-form-label">Entity Status (Cover Sheet)</label><select className="qf-form-control" name="entityStatus" value={formData.entityStatus || ""} onChange={handleChange}><option value="">Select Status</option><option value="small">Small Entity</option><option value="micro">Micro Entity</option><option value="large">Large Entity (Undiscounted)</option></select></div>
      <div className="col-md-4 qf-mb-3"><label htmlFor="totalFeeAmount" className="qf-form-label">Total Fee Amount</label><input type="number" className="qf-form-control" name="totalFeeAmount" value={formData.totalFeeAmount === null || formData.totalFeeAmount === undefined ? "" : formData.totalFeeAmount} onChange={handleChange} placeholder="e.g., 500.00"/></div>
      <div className="col-md-4 qf-mb-3"><label htmlFor="methodOfPayment" className="qf-form-label">Method of Payment</label><select className="qf-form-control" name="methodOfPayment" value={formData.methodOfPayment || ""} onChange={handleChange}><option value="">Select Method</option><option value="check">Check/Money Order</option><option value="credit_card">Credit Card (PTO-2038)</option><option value="deposit_account">Deposit Account</option><option value="eft">Electronic Funds Transfer</option></select></div>
      <div className="col-md-8 qf-mb-3"><label htmlFor="checkOrMoneyOrderDetails" className="qf-form-label">Check/Money Order Details</label><input type="text" className="qf-form-control" name="checkOrMoneyOrderDetails" value={formData.checkOrMoneyOrderDetails || ""} onChange={handleChange} placeholder="If applicable"/></div>
      <div className="col-md-6 qf-mb-3"><label htmlFor="creditCardFormDetails" className="qf-form-label">Credit Card Form (PTO-2038) Details</label><input type="text" className="qf-form-control" name="creditCardFormDetails" value={formData.creditCardFormDetails || ""} onChange={handleChange} placeholder="Authorization details if by CC"/></div>
      <div className="col-md-6 qf-mb-3"><label htmlFor="depositAccountNumber" className="qf-form-label">Deposit Account Number</label><input type="text" className="qf-form-control" name="depositAccountNumber" value={formData.depositAccountNumber || ""} onChange={handleChange}/></div>
    </div>
  </div>
);
const GovInterestSection = ({ formData, handleChange, toggleChange }) => (
  <div className="qf-section-card">
    <h2>Government Interest</h2>
    <div className="qf-mb-3">
      <input type="checkbox" id="isGovernmentInterest" name="isGovernmentInterest" className="qf-form-check-input" checked={formData.isGovernmentInterest || false} onChange={toggleChange}/>
      <label htmlFor="isGovernmentInterest" className="qf-form-check-label ms-2">The invention was made by or under contract with a U.S. Government agency.</label>
    </div>
    {formData.isGovernmentInterest && (
      <div className="row">
        <div className="col-md-6 qf-mb-3"><label className="qf-form-label">U.S. Government Agency Name</label><input type="text" className="qf-form-control" name="govAgencyName" value={formData.govAgencyName || ""} onChange={handleChange}/></div>
        <div className="col-md-6 qf-mb-3"><label className="qf-form-label">Contract Number</label><input type="text" className="qf-form-control" name="govContractNumber" value={formData.govContractNumber || ""} onChange={handleChange}/></div>
      </div>
     )}
  </div>
);
const OtherCoverSheetSection = ({ formData, handleChange }) => (
  <div className="qf-section-card">
    <h2>Other Cover Sheet Information</h2>
    <div className="row">
      <div className="col-md-4 qf-mb-3"><label htmlFor="priorityMailExpressLabel" className="qf-form-label">Priority Mail Express® Label No.</label><input type="text" className="qf-form-control" name="priorityMailExpressLabel" value={formData.priorityMailExpressLabel || ""} onChange={handleChange}/></div>
      <div className="col-md-2 qf-mb-3"><label htmlFor="numberOfCDs" className="qf-form-label">Number of CDs</label><input type="number" className="qf-form-control" name="numberOfCDs" value={formData.numberOfCDs === null || formData.numberOfCDs === undefined ? "" : formData.numberOfCDs} onChange={handleChange} min="0"/></div>
      <div className="col-md-6 qf-mb-3"><label htmlFor="otherEnclosedPartsSpecify" className="qf-form-label">Other Enclosed Parts (Specify)</label><input type="text" className="qf-form-control" name="otherEnclosedPartsSpecify" value={formData.otherEnclosedPartsSpecify || ""} onChange={handleChange}/></div>
    </div>
    <h3 className="qf-mt-3">Enclosed Application Parts (Cover Sheet)</h3>
    <div className="row">
      <div className="col-md-3 qf-mb-2"><input type="checkbox" id="enclosedAds" name="enclosedApplicationParts.ads" className="qf-form-check-input" checked={!!formData.enclosedApplicationParts?.ads} onChange={handleChange}/><label htmlFor="enclosedAds" className="qf-form-check-label ms-2">Application Data Sheet (ADS)</label></div>
      <div className="col-md-3 qf-mb-2"><input type="checkbox" id="enclosedDrawings" name="enclosedApplicationParts.drawings" className="qf-form-check-input" checked={!!formData.enclosedApplicationParts?.drawings} onChange={handleChange}/><label htmlFor="enclosedDrawings" className="qf-form-check-label ms-2">Drawings</label></div>
      <div className="col-md-3 qf-mb-2"><input type="checkbox" id="enclosedCds" name="enclosedApplicationParts.cds" className="qf-form-check-input" checked={!!formData.enclosedApplicationParts?.cds} onChange={handleChange}/><label htmlFor="enclosedCds" className="qf-form-check-label ms-2">CD(s)</label></div>
      <div className="col-md-3 qf-mb-2"><input type="checkbox" id="enclosedOther" name="enclosedApplicationParts.other" className="qf-form-check-input" checked={!!formData.enclosedApplicationParts?.other} onChange={handleChange}/><label htmlFor="enclosedOther" className="qf-form-check-label ms-2">Other (Specify Above)</label></div>
    </div>
  </div>
);
const SignatureSection = ({ formData, handleChange }) => (
  <div className="qf-section-card">
    <h2>Signature and Authentication</h2>
    <div className="row">
      <div className="col-md-6 qf-mb-3"><label htmlFor="signatureName" className="qf-form-label">Signature (Typed Name for Digital Sig.)</label><input type="text" className="qf-form-control" name="signatureName" value={formData.signatureName || ""} onChange={handleChange} placeholder="e.g., /John Doe/"/></div>
      <div className="col-md-3 qf-mb-3"><label htmlFor="signatureDate" className="qf-form-label">Date Signed</label><input type="date" className="qf-form-control" name="signatureDate" value={formData.signatureDate || ""} onChange={handleChange}/></div>
      <div className="col-md-3 qf-mb-3"><label htmlFor="signatureRegNumber" className="qf-form-label">Registration No. (if Practitioner)</label><input type="text" className="qf-form-control" name="signatureRegNumber" value={formData.signatureRegNumber || ""} onChange={handleChange}/></div>
      <div className="col-md-6 qf-mb-3"><label htmlFor="signatureTypedName" className="qf-form-label">Typed or Printed Name (Cover Sheet/Declaration)</label><input type="text" className="qf-form-control" name="signatureTypedName" value={formData.signatureTypedName || ""} onChange={handleChange} placeholder="Full Name"/></div>
      <div className="col-md-3 qf-mb-3"><label htmlFor="signatureFirstName" className="qf-form-label">First Name (for Signature Block - ADS)</label><input type="text" className="qf-form-control" name="signatureFirstName" value={formData.signatureFirstName || ""} onChange={handleChange}/></div>
      <div className="col-md-3 qf-mb-3"><label htmlFor="signatureLastName" className="qf-form-label">Last Name (for Signature Block - ADS)</label><input type="text" className="qf-form-control" name="signatureLastName" value={formData.signatureLastName || ""} onChange={handleChange}/></div>
    </div>
  </div>
);

// Helper to format date for input[type="date"] (YYYY-MM-DD)
const formatDateForInput = (dateStringOrObject) => {
  if (!dateStringOrObject) return "";
  try {
    const date = new Date(dateStringOrObject);
    if (isNaN(date.getTime())) {
      if (typeof dateStringOrObject === 'string' && dateStringOrObject.match(/^\d{4}-\d{2}-\d{2}$/)) {
        return dateStringOrObject;
      }
      return "";
    }
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  } catch (e) {
    console.warn("Error formatting date for input:", e, "Original value:", dateStringOrObject);
    return ""; 
  }
};

// Helper to prepare data for saving (type conversion, nulls)
const prepareDataForSave = (data) => {
  const prepared = { ...data };

  prepared.totalDrawingSheets = prepared.totalDrawingSheets === '' || prepared.totalDrawingSheets === null || isNaN(parseFloat(prepared.totalDrawingSheets)) ? 0 : parseFloat(prepared.totalDrawingSheets);
  prepared.totalFeeAmount = prepared.totalFeeAmount === '' || prepared.totalFeeAmount === null || isNaN(parseFloat(prepared.totalFeeAmount)) ? 0 : parseFloat(prepared.totalFeeAmount);
  prepared.numberOfCDs = prepared.numberOfCDs === '' || prepared.numberOfCDs === null || isNaN(parseInt(prepared.numberOfCDs, 10)) ? null : parseInt(prepared.numberOfCDs, 10);
  
  const dateFields = ['filingDate', 'filingByRefFilingDate', 'signatureDate'];
  dateFields.forEach(field => {
    if (!prepared[field] || String(prepared[field]).trim() === '') {
      prepared[field] = null;
    } else {
      const d = new Date(prepared[field]);
      prepared[field] = !isNaN(d.getTime()) ? d.toISOString() : null; // Send ISO string or null
    }
  });

  ['domesticBenefits', 'foreignPriorities'].forEach(sectionKey => {
    if (Array.isArray(prepared[sectionKey])) {
      prepared[sectionKey] = prepared[sectionKey].map(item => {
        const newItem = { ...item };
        const dateKey = sectionKey === 'domesticBenefits' ? 'filingDate' : 'foreignFilingDate';
        if (!newItem[dateKey] || String(newItem[dateKey]).trim() === '') {
          newItem[dateKey] = null;
        } else {
          const d = new Date(newItem[dateKey]);
          newItem[dateKey] = !isNaN(d.getTime()) ? d.toISOString() : null;
        }
        return newItem;
      });
    }
  });
  return prepared;
};


const QForms = () => {
  const { showSuccess, showInfo, showError } = useToast();
  const [question, setQuestion] = useState("");
  const [answerJson, setAnswerJson] = useState(""); 
  const [generatingAnswer, setGeneratingAnswer] = useState(false);
  const [pdfText, setPdfText] = useState("");
  const [formData, setFormData] = useState(initialFormDataState); 
  const [processedJsonForDisplay, setProcessedJsonForDisplay] = useState(""); 
  const [isDownloading, setIsDownloading] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [isFetching, setIsFetching] = useState(false);
  const [fetchError, setFetchError] = useState(null);

  const initialFormDataRef = useMemo(() => initialFormDataState, []);
  const debounceTimerRef = useRef(null);
  const DEBOUNCE_DELAY = 1000;

  // Add this useEffect to clear any IDS data on component mount
// Add this useEffect to handle initial state and prevent IDS data interference
useEffect(() => {
  // Clear answerJson to prevent auto-processing of IDS data
  setAnswerJson("");
  
  // Log if IDS data exists but we're not using it for auto-population
  if (localStorage.getItem('answerJson') && !localStorage.getItem('qforms_answerJson')) {
    console.log("IDS answerJson detected but not loading into QForms");
  }
}, []);

  // Populate project_id and u_id from localStorage on mount
  useEffect(() => {
    const storedProjectId = localStorage.getItem("project_id");
    const storedUser = localStorage.getItem("user");
    let userId = "";

    if (storedUser) {
      try {
        const userObj = JSON.parse(storedUser);
        userId = userObj?.id ? String(userObj.id) : ""; // Ensure u_id is a string
      } catch (e) {
        console.error("Error parsing user from localStorage:", e);
      }
    }

    // Only update if values are found, to prevent overwriting AI-populated data unnecessarily
    // if they are already set by AI (though AI effect runs later and will re-assert these)
    if (storedProjectId || userId) {
        setFormData(prev => ({
            ...prev,
            project_id: storedProjectId || prev.project_id,
            u_id: userId || prev.u_id,
        }));
    }
    
    // Optional: Fetch existing data if project_id is available on mount
    // This depends on whether you want to load saved data before AI population
    // if (storedProjectId) {
    //   debouncedFetchQFormData(storedProjectId, userId);
    // }

  }, []); // Empty dependency array means this runs once on mount


  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name.startsWith("enclosedApplicationParts.")) {
      const partKey = name.split(".")[1];
      setFormData((prev) => ({ ...prev, enclosedApplicationParts: { ...prev.enclosedApplicationParts, [partKey]: checked } }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    }
  };

  const handleToggleChange = (e) => {
    const { name, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: checked }));
  };

  const handleNestedInputChange = (index, e, sectionName) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => {
      const updatedSection = prev[sectionName].map((item, i) => 
        i === index ? { ...item, [name]: type === "checkbox" ? checked : value } : item
      );
      return { ...prev, [sectionName]: updatedSection };
    });
  };

  const addSectionItem = (sectionName, initialItemSchema) => {
    setFormData((prev) => ({ ...prev, [sectionName]: [...(prev[sectionName] || []), { ...initialItemSchema }] }));
  };

  const removeSectionItem = (index, sectionName) => {
    setFormData((prev) => ({ ...prev, [sectionName]: (prev[sectionName] || []).filter((_, i) => i !== index) }));
  };

  useEffect(() => {
  // First try to load QForms-specific data
  let storedPdfText = localStorage.getItem("qforms_pdfText");
  let storedAnswerJson = localStorage.getItem("qforms_answerJson");
  
  // If no QForms-specific pdfText but IDS pdfText exists, use it
  if (!storedPdfText) {
    const idsPdfText = localStorage.getItem("pdfText");
    if (idsPdfText) {
      storedPdfText = idsPdfText;
      // Also save it as qforms_pdfText for future use
      localStorage.setItem("qforms_pdfText", idsPdfText);
    }
  }
  
  if (storedPdfText) setPdfText(storedPdfText);
  if (storedAnswerJson) setAnswerJson(storedAnswerJson);
}, []);

useEffect(() => { localStorage.setItem("qforms_pdfText", pdfText); }, [pdfText]); // Changed
useEffect(() => { localStorage.setItem("qforms_answerJson", answerJson); }, [answerJson]); // Changed

  const saveQFormData = useCallback(async (dataToSave) => {
    // Ensure project_id and u_id are present from localStorage before preparing
    const lsProjectId = localStorage.getItem("project_id");
    const lsUser = localStorage.getItem("user");
    let lsUId = "";
    if (lsUser) {
        try {
            const userObj = JSON.parse(lsUser);
            lsUId = userObj?.id ? String(userObj.id) : "";
        } catch (e) { /* ignore */ }
    }

    const dataWithAuthIds = {
        ...dataToSave,
        project_id: dataToSave.project_id || lsProjectId || "", // Prioritize dataToSave, then localStorage
        u_id: dataToSave.u_id || lsUId || "",
    };
    
    const preparedData = prepareDataForSave(dataWithAuthIds);

    if (!preparedData.project_id?.trim()) {
        setSaveError("Project ID is missing. Cannot save. Please ensure it's in localStorage or provided by AI.");
        setIsSaving(false);
        throw new Error("Project ID is missing.");
    }
    if (!preparedData.u_id?.trim()) {
        setSaveError("User ID is missing. Cannot save. Please ensure it's in localStorage or provided by AI.");
        setIsSaving(false);
        throw new Error("User ID is missing.");
    }
     if (!preparedData.titleOfInvention?.trim()) {
      // This check is not strictly necessary if you removed validation, but good for debugging
      console.warn("Title of Invention is missing. Backend might reject if required.");
    }
    if (!preparedData.applicationNumber?.trim()) {
      console.warn("Application Number is missing. This is the key for updating existing records. A new record might be created or an error might occur if the backend expects it for updates.");
    }

    setIsSaving(true);
    setSaveError(null);
    try {
      console.log("Data being sent to save API:", JSON.stringify(preparedData, null, 2));
      const response = await axios.post(`${API_BASE_URL}/api/qforms`, preparedData);
      console.log("QForm data saved successfully:", response.data);
      setIsSaving(false);
      return response.data; 
    } catch (error) {
      console.error("Error saving QForm data:", error.response?.data || error.message || error);
      const errMsg = error.response?.data?.message || error.message || "Failed to save QForm data.";
      setSaveError(errMsg);
      setIsSaving(false);
      throw error;
    }
  }, []);

  const fetchQFormDataInternal = useCallback(async (projectId, uId) => {
    const lsProjectId = localStorage.getItem("project_id");
    const lsUser = localStorage.getItem("user");
    let lsUId = "";
    if (lsUser) { try { const userObj = JSON.parse(lsUser); lsUId = userObj?.id ? String(userObj.id) : ""; } catch (e) { /* */ } }

    const finalProjectId = projectId || lsProjectId;
    const finalUId = uId || lsUId;

    if (!finalProjectId) {
      setFetchError("Project ID is required to fetch QForm data. Please ensure it's in localStorage.");
      setIsFetching(false);
      return;
    }
    setIsFetching(true);
    setFetchError(null);
    try {
      const params = { project_id: finalProjectId };
      if (finalUId) params.u_id = finalUId;
      
      const response = await axios.get(`${API_BASE_URL}/api/qforms/by-project`, { params });
      console.log("QForm data fetched successfully:", response.data);

      const fetchedData = response.data;
      const newFormData = JSON.parse(JSON.stringify(initialFormDataRef)); 

      for (const key in newFormData) { 
        if (fetchedData.hasOwnProperty(key)) {
          if (key === 'filingDate' || key === 'signatureDate' || key === 'filingByRefFilingDate') {
            newFormData[key] = formatDateForInput(fetchedData[key]);
          } else if (['totalDrawingSheets', 'totalFeeAmount', 'numberOfCDs', 'numberOfPagesSpecification'].includes(key)) {
            newFormData[key] = fetchedData[key] !== null && fetchedData[key] !== undefined ? String(fetchedData[key]) : "";
          } else if (Array.isArray(newFormData[key]) && Array.isArray(fetchedData[key])) {
             const initialItemSchema = 
                key === "inventors" ? initialInventor :
                key === "applicants" ? initialApplicant :
                key === "representatives" ? initialRepresentative :
                key === "assignees" ? initialAssignee :
                key === "domesticBenefits" ? initialDomesticBenefit :
                key === "foreignPriorities" ? initialForeignPriority : {};

            newFormData[key] = fetchedData[key].map(item => {
              const populatedItem = { ...initialItemSchema }; 
              for (const itemKey in populatedItem) {
                 if (item.hasOwnProperty(itemKey)) {
                    const dateFieldInSection = (key === 'domesticBenefits' && itemKey === 'filingDate') || (key === 'foreignPriorities' && itemKey === 'foreignFilingDate');
                    if (dateFieldInSection) {
                        populatedItem[itemKey] = formatDateForInput(item[itemKey]);
                    } else {
                        populatedItem[itemKey] = item[itemKey] === null || item[itemKey] === undefined ? "" : item[itemKey];
                    }
                 }
              }
              return populatedItem;
            });
            if (newFormData[key].length === 0 && initialFormDataRef[key].length > 0) {
               newFormData[key] = [{ ...initialItemSchema }];
            }
          } else if (typeof newFormData[key] === 'object' && newFormData[key] !== null && typeof fetchedData[key] === 'object' && fetchedData[key] !== null) {
            newFormData[key] = { ...newFormData[key], ...fetchedData[key] };
          } else {
            newFormData[key] = fetchedData[key] === null || fetchedData[key] === undefined ? "" : fetchedData[key];
          }
        }
      }
      ["inventors", "applicants", "representatives", "assignees", "domesticBenefits", "foreignPriorities"].forEach(arrKey => {
        if ((!Array.isArray(newFormData[arrKey]) || newFormData[arrKey].length === 0) && initialFormDataRef[arrKey]?.length > 0) {
          const schema = arrKey === "inventors" ? initialInventor : arrKey === "applicants" ? initialApplicant : arrKey === "representatives" ? initialRepresentative : arrKey === "assignees" ? initialAssignee : arrKey === "domesticBenefits" ? initialDomesticBenefit : initialForeignPriority;
          newFormData[arrKey] = [{ ...schema }];
        }
      });
      
      setFormData(newFormData);
      setProcessedJsonForDisplay(JSON.stringify(newFormData, null, 2));
      setIsFetching(false);
    } catch (error) {
  console.error("Error fetching QForm data:", error.response || error);
  if (error.response?.status === 404) {
    // Don't show error for 404 - it's expected when no data exists yet
    console.log(`No existing QForm data found for Project ID: ${finalProjectId}. This is normal for new forms.`);
    setFetchError(null); // Clear any error
  } else {
    // Only show error for actual failures
    setFetchError(error.response?.data?.message || error.message || "Failed to fetch QForm data.");
  }
  setIsFetching(false);
}
  }, [initialFormDataRef, setFormData, setProcessedJsonForDisplay]);

  const debouncedFetchQFormData = useCallback((projectId, uId) => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      fetchQFormDataInternal(projectId, uId);
    }, DEBOUNCE_DELAY);
  }, [fetchQFormDataInternal, DEBOUNCE_DELAY]);

  useEffect(() => { return () => { if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current); }; }, []);

  useEffect(() => {
  const storedProjectId = localStorage.getItem("project_id");
  const storedUser = localStorage.getItem("user");
  let userId = "";

  if (storedUser) {
    try {
      const userObj = JSON.parse(storedUser);
      userId = userObj?.id ? String(userObj.id) : "";
    } catch (e) {
      console.error("Error parsing user from localStorage:", e);
    }
  }

  // Update formData with project_id and u_id
  if (storedProjectId || userId) {
    setFormData(prev => ({
      ...prev,
      project_id: storedProjectId || prev.project_id,
      u_id: userId || prev.u_id,
    }));
  }

  // Automatically fetch data if project_id is available
  if (storedProjectId) {
    debouncedFetchQFormData(storedProjectId, userId);
  }
}, [debouncedFetchQFormData]); // Add debouncedFetchQFormData to dependency array


  useEffect(() => {
  if (answerJson && answerJson !== "Generating Answer... Wait for a while..." && !generatingAnswer) {
    let parsedDataFromAI;
    try {
      const match = answerJson.match(/```json\s*([\s\S]*?)\s*```/);
      parsedDataFromAI = match && match[1] ? JSON.parse(match[1]) : JSON.parse(answerJson);
      
      const newPopulatedFormData = JSON.parse(JSON.stringify(initialFormDataRef));
        
        for (const key in newPopulatedFormData) {
            if (parsedDataFromAI.hasOwnProperty(key)) {
                if (key === 'filingDate' || key === 'signatureDate' || key === 'filingByRefFilingDate') {
                    newPopulatedFormData[key] = formatDateForInput(parsedDataFromAI[key]);
                } else if (['totalDrawingSheets', 'totalFeeAmount', 'numberOfCDs', 'numberOfPagesSpecification'].includes(key)) {
                    newPopulatedFormData[key] = parsedDataFromAI[key] !== null && parsedDataFromAI[key] !== undefined ? String(parsedDataFromAI[key]) : "";
                } else if (Array.isArray(newPopulatedFormData[key]) && Array.isArray(parsedDataFromAI[key])) {
                    const initialItemStructure = 
                        key === "inventors" ? initialInventor :
                        key === "applicants" ? initialApplicant :
                        key === "representatives" ? initialRepresentative :
                        key === "assignees" ? initialAssignee :
                        key === "domesticBenefits" ? initialDomesticBenefit :
                        key === "foreignPriorities" ? initialForeignPriority : {};
                    
                    newPopulatedFormData[key] = parsedDataFromAI[key].map(aiItem => {
                        const populatedItem = { ...initialItemStructure };
                        for(const itemKey in populatedItem) {
                            if(aiItem.hasOwnProperty(itemKey)) {
                                const dateFieldInSection = (key === 'domesticBenefits' && itemKey === 'filingDate') || (key === 'foreignPriorities' && itemKey === 'foreignFilingDate');
                                if (dateFieldInSection) {
                                    populatedItem[itemKey] = formatDateForInput(aiItem[itemKey]);
                                } else {
                                   populatedItem[itemKey] = aiItem[itemKey] === null || aiItem[itemKey] === undefined ? "" : aiItem[itemKey];
                                }
                            }
                        }
                        return populatedItem;
                    });
                } else if (typeof newPopulatedFormData[key] === 'object' && newPopulatedFormData[key] !== null && typeof parsedDataFromAI[key] === 'object' && parsedDataFromAI[key] !== null) {
                    newPopulatedFormData[key] = { ...newPopulatedFormData[key], ...parsedDataFromAI[key] };
                } else {
                    newPopulatedFormData[key] = parsedDataFromAI[key] === null || parsedDataFromAI[key] === undefined ? "" : parsedDataFromAI[key];
                }
            }
        }

        // --- CRITICAL: Override/set project_id and u_id from localStorage ---
        const lsProjectId = localStorage.getItem("project_id");
        const lsUser = localStorage.getItem("user");
        let lsUId = "";
        if (lsUser) {
            try {
                const userObj = JSON.parse(lsUser);
                lsUId = userObj?.id ? String(userObj.id) : "";
            } catch (e) { console.error("Error parsing user from localStorage for AI data merge:", e); }
        }

        if (lsProjectId) newPopulatedFormData.project_id = lsProjectId;
        else if (!newPopulatedFormData.project_id) newPopulatedFormData.project_id = ""; // Ensure it's at least an empty string

        if (lsUId) newPopulatedFormData.u_id = lsUId;
        else if (!newPopulatedFormData.u_id) newPopulatedFormData.u_id = ""; // Ensure it's at least an empty string
        // --- End CRITICAL section ---


        ["inventors", "applicants", "representatives", "assignees", "domesticBenefits", "foreignPriorities"].forEach(arrKey => {
            if ((!Array.isArray(newPopulatedFormData[arrKey]) || newPopulatedFormData[arrKey].length === 0) && initialFormDataRef[arrKey]?.length > 0) {
                const schema = arrKey === "inventors" ? initialInventor : arrKey === "applicants" ? initialApplicant : arrKey === "representatives" ? initialRepresentative : arrKey === "assignees" ? initialAssignee : arrKey === "domesticBenefits" ? initialDomesticBenefit : initialForeignPriority;
                newPopulatedFormData[arrKey] = [{ ...schema }];
            }
        });

        setFormData(newPopulatedFormData);
      setProcessedJsonForDisplay(JSON.stringify(newPopulatedFormData, null, 2));
      showSuccess("Quick Forms have been populated successfully! Please review all fields carefully.", 4000);

      // Clear answerJson to prevent this effect from running again for the same response
      setAnswerJson("");

      const performSaveAndFetch = async () => {
        try {
          const savedData = await saveQFormData(newPopulatedFormData); 
          
          const projectIdForFetch = newPopulatedFormData.project_id || lsProjectId;
          const uIdForFetch = newPopulatedFormData.u_id || lsUId;

          if (projectIdForFetch) {
            debouncedFetchQFormData(projectIdForFetch, uIdForFetch);
          } else {
            setFetchError("Project ID missing after AI population/save. Cannot refresh data.");
          }
        } catch (saveOpError) { /* Error already handled by saveQFormData */ }
      };
      performSaveAndFetch();

    } catch (error) {
      console.error("Error parsing JSON from AI or populating form:", error);
      setProcessedJsonForDisplay(`Error parsing AI Output: ${error.message}\n\nRaw Output:\n${answerJson}`);
      // Clear answerJson even on error to prevent retrying
      setAnswerJson("");
    }
  } else if (!answerJson || answerJson === "Generating Answer... Wait for a while...") {
    setProcessedJsonForDisplay("");
  }
}, [answerJson, generatingAnswer, initialFormDataRef, saveQFormData, debouncedFetchQFormData]);

  async function generateAnswerWithNewPrompt(e) {
  e.preventDefault();
  showInfo("Processing IDF content with AI... This may take a moment.", 5000);
  setGeneratingAnswer(true);
  setAnswerJson("Generating Answer... Wait for a while...");
    setProcessedJsonForDisplay("Processing AI response...");
    setSaveError(null); 
    setFetchError(null);
    try {
      const response = await axios({
        url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro-latest:generateContent?key=AIzaSyDNyQ0nrCUGkZs60tGTsi7PxpNldEjBdcM`, // Sensitive Key
        method: "post",
        data: { contents: [{ parts: [{ text: question }] }], },
      });
      setAnswerJson(response?.data?.candidates?.[0]?.content?.parts?.[0]?.text || "Error: No content received.");
    } catch (error) {
      console.error("Error calling Gemini API:", error);
      setAnswerJson(`Sorry - Something went wrong. API Error: ${error.message}`);
      setProcessedJsonForDisplay(`API Error: ${error.message}`);
    }
    setGeneratingAnswer(false);
  }

  const modules = {
    toolbar: [
      [{ header: [1, 2, false] }], ["bold", "italic", "underline", "strike"],
      [{ list: "ordered" }, { list: "bullet" }], [{ indent: "-1" }, { indent: "+1" }],
      [{ align: [] }], ["link"], [{ color: [] }, { background: [] }], ["clean"],
    ],
  };

  const handleChanges1InQuill = (html) => { setAnswerJson(html); };

  const handleAutoFillButtonClick = () => {
  const questionContentElement = document.getElementById("qf_firstQuestion"); // Changed from "firstQuestion"
  if (questionContentElement && pdfText.trim()) {
    const newPromptTemplate = questionContentElement.innerHTML;
    setQuestion(`${newPromptTemplate}\n\n${pdfText}`);
  } else {
    if (!pdfText.trim()) alert("IDF content (pdfText) is not loaded.");
    else alert("Error: Could not find the prompt template element.");
  }
};

  const handleDownloadDocument = async (docType) => {
    setIsDownloading(true);
    try {
      const endpoints = {
        ads: "/api/download-ads", coversheet: "/api/download-cover-sheet",
        declaration: "/api/download-declaration", all: "/api/download-quick-forms",
      };
      // Use current formData, which should have localStorage IDs incorporated
      const dataToSend = prepareDataForSave(formData); 
      const response = await axios.post(`${API_BASE_URL}${endpoints[docType]}`, dataToSend, { responseType: "blob" });
      
      const contentDisposition = response.headers["content-disposition"];
let fileName = `${docType}_Document.${docType === "all" ? "zip" : "docx"}`;
if (contentDisposition) {
  const fileNameMatch = contentDisposition.match(/filename="([^"]+)"/);
  if (fileNameMatch?.[1]) {
    fileName = fileNameMatch[1];
  }
}
      const fileType = docType === "all" ? "application/zip" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      saveAs(new Blob([response.data], { type: fileType }), fileName);
      showSuccess(`${docType.toUpperCase()} document downloaded successfully!`);
    } catch (error) {
      console.error(`Error downloading ${docType} document:`, error);
      showError(`Failed to download ${docType} document. ${error.response?.data?.message || error.message}`);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="qf-form-container-fluid">
      <div className="qf-main-content-wrapper">
        <div>
          <div id="pdfText" style={{ display: "none" }}>{pdfText}</div>
          <p id="qf_firstQuestion" style={{ display: "none" }}>
            {/* Ensure your AI prompt requests project_id and u_id extraction if possible, though localStorage will override */}
            Based on the provided Invention Disclosure Form (IDF) content, your
            task is to extract detailed information and structure it as a
            single, comprehensive JSON object. This JSON will be used to
            populate a patent application form. Please adhere strictly to the
            specified keys and data structures. **JSON Structure Requirements:**
            The root JSON object should contain the following keys. If
            information for a field is not found in the IDF, use an empty string
            ("") for string fields, an empty array ([]) for array fields, null
            for non-string optional fields if not found, and `false` for boolean
            fields unless explicitly true. Dates should be in "YYYY-MM-DD"
            format if possible, otherwise as found. **Top-Level Fields:** -
            `project_id`: (String) The unique identifier for the project.
            - `u_id`: (String) The user identifier.
            - `titleOfInvention`: (String) - `applicationNumber`: (String) -
            `attorneyDocketNumber`: (String) - `applicationType`: (String) -
            `subjectMatter`: (String) - `totalDrawingSheets`: (Number or String)
            - `suggestedFigureForPublication`: (String) -
            `numberOfPagesSpecification`: (Number or String) -
            `pctApplicationNumber`: (String) - `filingDate`: (String) "YYYY-MM-DD" 
            - `coverSheetDocketNumber`: (String) -
            `customerNumber`: (String) - `correspondenceEmail`: (String) -
            `correspondenceTelephone`: (String) - `correspondenceFirmName`: (String) 
            - `correspondenceAddressStreet`: (String) - `correspondenceAddressCity`: (String) 
            - `correspondenceAddressState`: (String) - `correspondenceAddressZip`: (String) 
            - `correspondenceAddressCountry`: (String) - `isFilingByReference`: (Boolean) 
            - `filingByRefAppNumber`: (String) - `filingByRefFilingDate`: (String) "YYYY-MM-DD" 
            - `filingByRefAuthority`: (String) - `smallEntityStatusClaimed`: (String) "yes" or "no" 
            - `entityStatus`: (String) "small", "micro", or "large" - `totalFeeAmount`: (String or Number) 
            - `methodOfPayment`: (String) - `checkOrMoneyOrderDetails`: (String) 
            - `creditCardFormDetails`: (String) - `depositAccountNumber`: (String) 
            - `isGovernmentInterest`: (Boolean) - `govAgencyName`: (String) 
            - `govContractNumber`: (String) - `priorityMailExpressLabel`: (String) 
            - `enclosedApplicationParts`: (Object) With boolean keys: `ads`, `drawings`, `cds`, `other`. 
            - `numberOfCDs`: (Number or String) - `otherEnclosedPartsSpecify`: (String) 
            - `signatureName`: (String) - `signatureDate`: (String) "YYYY-MM-DD" 
            - `signatureFirstName`: (String) - `signatureLastName`: (String) 
            - `signatureRegNumber`: (String) - `signatureTypedName`: (String) 
            **Array Fields (Arrays of Objects):** - `inventors`: (Array of Inventor Objects) Keys: `prefix`, `givenName`, `middleName`, `familyName`, `suffix`, `residenceCity`, `residenceState`, `residenceCountry`, `mailingAddress1`, `mailingAddress2`, `mailingCity`, `mailingState`, `mailingPostalCode`, `mailingCountry`. - `applicants`: (Array of Applicant Objects) Keys: `prefix`, `givenName`, `middleName`, `familyName`, `suffix`, `address1`, `address2`, `city`, `stateProvince`, `country`, `postalCode`, `phoneNumber`, `faxNumber`, `emailAddress`. - `representatives`: (Array of Representative Objects) Keys: `prefix`, `givenName`, `middleName`, `familyName`, `suffix`, `registrationNumber`. - `assignees`: (Array of Assignee Objects) Keys: `prefix`, `givenName`, `middleName`, `familyName`, `suffix`, `address1`, `address2`, `city`, `stateProvince`, `country`, `postalCode`, `phoneNumber`, `faxNumber`, `emailAddress`. - `domesticBenefits`: (Array of Domestic Benefit Objects) Keys: `priorApplicationStatus`, `priorApplicationNumber`, `continuityType`, `filingDate`. - `foreignPriorities`: (Array of Foreign Priority Objects) Keys: `foreignApplicationNumber`, `foreignCountry`, `foreignFilingDate`, `accessCode`. 
            **Output Format:** Provide ONLY the JSON object enclosed in \`\`\`json ... \`\`\`. Do not include any explanatory text. JSON must start with "{" and end with "}". If multiple items for array fields, include all. If a section is not mentioned, use empty array or appropriate default. The IDF content is below:
          </p>

          <form onSubmit={generateAnswerWithNewPrompt} style={{ display: "block", marginBottom: "20px" }}>
  <textarea id="qf_passQuery" value={question} onChange={(e) => setQuestion(e.target.value)} style={{ display: "none" }}></textarea>
  <button
    id="qf_autoFillButton"  // Changed
    onClick={handleAutoFillButtonClick}
              type="submit"
              className="btn-stl-4 w-auto"
              style={{ padding: "12px 20px" }}
              disabled={generatingAnswer || isSaving || isFetching || !pdfText.trim()}
              title={
                !pdfText.trim() ? "Upload/Enter IDF content first" :
                generatingAnswer ? "AI is processing..." :
                isSaving ? "Saving data..." :
                isFetching ? "Refreshing data from server..." :
                "Auto-Populate, Save, and Refresh Form"
              }
            >
              {generatingAnswer ? "Fetching Details..." : isSaving ? "Saving..." : isFetching ? "Refreshing..." : "Auto Populate"}
            </button>
            <p style={{ fontSize: "0.8em", color: "#555", marginTop: "5px" }}>
              Click to auto-populate from IDF, save to server, and refresh. Review carefully.
            </p>
            {saveError && <p style={{ color: "red", fontSize: "0.9em", marginTop: "5px" }}>Save Error: {saveError}</p>}
{fetchError && <p style={{ color: "darkorange", fontSize: "0.9em", marginTop: "5px" }}>Fetch Error: {fetchError}</p>}
          </form>

          <div className="qf-quill-editor-container" style={{ display:"none"}}>
            <h3 style={{ color: "#36718b", padding: "10px 10px 0 10px", margin: 0 }}>AI Output (Raw JSON from Gemini)</h3>
            <ReactQuill theme="snow" value={answerJson} onChange={handleChanges1InQuill} modules={modules} readOnly={generatingAnswer} placeholder="Gemini's raw JSON output will appear here..."/>
          </div>

          <div className="qf-json-display-section" style={{ marginTop: "20px",display:"none" }}>
            <div className="qf-json-display-card" style={{ backgroundColor: "#e9f5ff", border: "1px solid #cce0ff", borderRadius: "8px", padding: "15px" }}>
              <h4 style={{ color: "#004085", marginTop: 0, marginBottom: "10px", borderBottom: "1px solid #b8daff", paddingBottom: "8px" }}>
                PROCESSED & STRUCTURED JSON (Data for Form Population)
              </h4>
              {processedJsonForDisplay ? (
                <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-all", maxHeight: "300px", overflowY: "auto", backgroundColor: "#fdfdff", padding: "10px", borderRadius: "4px", border: "1px solid #d1e7fd", fontSize: "0.85em" }}>
                  {processedJsonForDisplay}
                </pre>
              ) : (
                <p style={{ color: "#547293", fontStyle: "italic" }}>
                  {generatingAnswer && answerJson === "Generating Answer... Wait for a while..." ? "Waiting for AI response to process..." : "Click 'Auto-Populate' to generate and process data."}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <form> {/* This form is for layout and contains the section components */}
        <InventionApplicationDetails formData={formData} handleChange={handleInputChange} />
        <InventorSection inventors={formData.inventors} handleInventorChange={(index, e) => handleNestedInputChange(index, e, "inventors")} addInventor={() => addSectionItem("inventors", initialInventor)} removeInventor={(index) => removeSectionItem(index, "inventors")} />
        <ApplicantSection applicants={formData.applicants} handleApplicantChange={(index, e) => handleNestedInputChange(index, e, "applicants")} addApplicant={() => addSectionItem("applicants", initialApplicant)} removeApplicant={(index) => removeSectionItem(index, "applicants")} />
        <CorrespondenceDetails formData={formData} handleChange={handleInputChange} />
        <RepresentativeSection representatives={formData.representatives} handleRepChange={(index, e) => handleNestedInputChange(index, e, "representatives")} addRep={() => addSectionItem("representatives", initialRepresentative)} removeRep={(index) => removeSectionItem(index, "representatives")} />
        <DomesticBenefitSection benefits={formData.domesticBenefits} handleChange={(index, e) => handleNestedInputChange(index, e, "domesticBenefits")} addBenefit={() => addSectionItem("domesticBenefits", initialDomesticBenefit)} removeBenefit={(index) => removeSectionItem(index, "domesticBenefits")} />
        <ForeignPrioritySection priorities={formData.foreignPriorities} handleChange={(index, e) => handleNestedInputChange(index, e, "foreignPriorities")} addPriority={() => addSectionItem("foreignPriorities", initialForeignPriority)} removePriority={(index) => removeSectionItem(index, "foreignPriorities")} />
        <AssigneeSection assignees={formData.assignees} handleAssigneeChange={(index, e) => handleNestedInputChange(index, e, "assignees")} addAssignee={() => addSectionItem("assignees", initialAssignee)} removeAssignee={(index) => removeSectionItem(index, "assignees")} />
        <FilingByReferenceSection formData={formData} handleChange={handleInputChange} toggleChange={handleToggleChange} />
        <FeesPaymentSection formData={formData} handleChange={handleInputChange} />
        <GovInterestSection formData={formData} handleChange={handleInputChange} toggleChange={handleToggleChange} />
        <OtherCoverSheetSection formData={formData} handleChange={handleInputChange} />
        <SignatureSection formData={formData} handleChange={handleInputChange} />

        <div className="qf-section-card" style={{ textAlign: "center", marginTop: "40px" }}>
          <div style={{ display: "flex", justifyContent: "center", gap: "15px", flexWrap: "wrap" }}>
            <button type="button" onClick={() => handleDownloadDocument("ads")} className="btn-stl-3 w-auto h-auto" style={{ padding: "10px 25px", fontSize: "15px" }} disabled={isDownloading}>
              {isDownloading ? "Downloading..." : "Download ADS"}
            </button>
            <button type="button" onClick={() => handleDownloadDocument("coversheet")} className="btn-stl-3 w-auto h-auto" style={{ padding: "10px 25px", fontSize: "15px" }} disabled={isDownloading}>
              {isDownloading ? "Downloading..." : "Download Cover Sheet"}
            </button>
            <button type="button" onClick={() => handleDownloadDocument("declaration")} className="btn-stl-3 w-auto h-auto" style={{ padding: "10px 25px", fontSize: "15px" }} disabled={isDownloading}>
              {isDownloading ? "Downloading..." : "Download Declaration"}
            </button>
            <button type="button" onClick={() => handleDownloadDocument("all")} className="btn-stl-4 w-auto h-auto" style={{ padding: "10px 25px", fontSize: "15px" }} disabled={isDownloading}>
              {isDownloading ? "Downloading..." : "Download All (ZIP)"}
            </button>
          </div>
          <p style={{ fontSize: "0.9em", color: "#555", marginTop: "10px" }}>Download documents individually or as a complete package</p>
        </div>
      </form>
    </div>
  );
};

export default QForms;