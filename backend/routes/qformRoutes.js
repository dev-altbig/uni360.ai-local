const express = require('express');
const router = express.Router();
const QForm = require('../models/QForm'); // Adjust path as needed

// Save or Update QForm data
router.post('/', async (req, res) => {
    const { project_id, u_id, formType, ...formDataFromClient } = req.body;

    if (!project_id || u_id === undefined || u_id === null) { // u_id can be 0
        return res.status(400).json({ message: 'project_id and u_id are required.' });
    }

    // Prepare the data to be saved/updated, mapping frontend formData keys to schema keys
    const dataToSave = {
        project_id,
        u_id,
        formType: formType || 'QuickFormTypeDefault', // Provide a default or get from client
        inventionApplicationDetails: formDataFromClient.inventionApplicationDetails || [{}], // Ensure arrays are at least empty or default
        inventorDetails: formDataFromClient.inventors || [{}], // Map frontend 'inventors' to 'inventorDetails'
        applicantDetails: formDataFromClient.applicants || [{}], // Map 'applicants' to 'applicantDetails'
        correspondenceDetails: formDataFromClient.correspondenceDetails || {},
        representativeDetails: formDataFromClient.representatives || [{}], // Map 'representatives'
        domesticBenefits: formDataFromClient.domesticBenefits || [{}],
        foreignPriorities: formDataFromClient.foreignPriorities || [{}],
        assigneeDetails: formDataFromClient.assignees || [{}], // Map 'assignees'
        feesPaymentDetails: formDataFromClient.feesPaymentDetails || {}, // Assuming this key exists in formData
        otherCoverSheetInfo: formDataFromClient.otherCoverSheetInfo || { enclosedApplicationParts: {} },
        signatureAuthentication: formDataFromClient.signatureAuthentication || {}, // Assuming this key exists in formData
        governmentInterest: formDataFromClient.governmentInterest || {},
        filingByReference: formDataFromClient.filingByReference || {},

        // Direct mapping for top-level fields if they exist in formDataFromClient and match schema
        // (Your current formDataState seems to have these nested within the above keys,
        // but if there were direct top-level fields on QFormSchema that match formDataState, they'd go here)
        // Example: someTopLevelField: formDataFromClient.someTopLevelField
    };


    // Map fields from formDataFromClient to their respective places in dataToSave
    // This is a bit more explicit to match your schema from formDataState
    const directMappings = {
        titleOfInvention: formDataFromClient.titleOfInvention,
        applicationNumber: formDataFromClient.applicationNumber,
        attorneyDocketNumber: formDataFromClient.attorneyDocketNumber,
        applicationType: formDataFromClient.applicationType,
        filingDate: formDataFromClient.filingDate,
        subjectMatter: formDataFromClient.subjectMatter,
        totalDrawingSheets: formDataFromClient.totalDrawingSheets,
        suggestedFigureForPublication: formDataFromClient.suggestedFigureForPublication,
        numberOfPagesSpecification: formDataFromClient.numberOfPagesSpecification,
        pctApplicationNumber: formDataFromClient.pctApplicationNumber,
        coverSheetDocketNumber: formDataFromClient.coverSheetDocketNumber,
    };

    if (!dataToSave.inventionApplicationDetails || dataToSave.inventionApplicationDetails.length === 0) {
        dataToSave.inventionApplicationDetails = [{}];
    }
    // Assign direct mappings to the first item of inventionApplicationDetails
    // This assumes these fields belong to a single inventionApplicationDetail entry.
    // If they are top-level in QFormSchema, adjust accordingly.
    // Based on your schema, inventionApplicationDetails is an array.
    // If these are meant to be single, non-array fields on QForm, the schema/save logic needs adjustment.
    // For now, putting them into the first element of the array.
    Object.assign(dataToSave.inventionApplicationDetails[0], directMappings);


    // Map other direct fields from formDataFromClient if they are top-level in QForm model
    // For correspondence:
    if (!dataToSave.correspondenceDetails) dataToSave.correspondenceDetails = {};
    Object.assign(dataToSave.correspondenceDetails, {
        customerNumber: formDataFromClient.customerNumber,
        correspondenceEmail: formDataFromClient.correspondenceEmail,
        correspondenceTelephone: formDataFromClient.correspondenceTelephone,
        correspondenceFirmName: formDataFromClient.correspondenceFirmName,
        correspondenceAddressStreet: formDataFromClient.correspondenceAddressStreet,
        correspondenceAddressCity: formDataFromClient.correspondenceAddressCity,
        correspondenceAddressState: formDataFromClient.correspondenceAddressState,
        correspondenceAddressZip: formDataFromClient.correspondenceAddressZip,
        correspondenceAddressCountry: formDataFromClient.correspondenceAddressCountry,
    });

    // For filingByReference
    if (!dataToSave.filingByReference) dataToSave.filingByReference = {};
    Object.assign(dataToSave.filingByReference, {
      isFilingByReference: formDataFromClient.isFilingByReference,
      // Your QForm model removed sub-fields, so only isFilingByReference is needed here.
      // If you add them back to model, map them from formDataFromClient:
      // filingByRefAppNumber: formDataFromClient.filingByRefAppNumber,
      // filingByRefFilingDate: formDataFromClient.filingByRefFilingDate,
      // filingByRefAuthority: formDataFromClient.filingByRefAuthority,
    });

    // For governmentInterest
    if (!dataToSave.governmentInterest) dataToSave.governmentInterest = {};
    Object.assign(dataToSave.governmentInterest, {
        isGovernmentInterest: formDataFromClient.isGovernmentInterest,
        // Your QForm model removed sub-fields. If added back:
        // govAgencyName: formDataFromClient.govAgencyName,
        // govContractNumber: formDataFromClient.govContractNumber,
    });

    // For feesPaymentDetails
    if (!dataToSave.feesPaymentDetails) dataToSave.feesPaymentDetails = {};
    Object.assign(dataToSave.feesPaymentDetails, {
        smallEntityStatusClaimed: formDataFromClient.smallEntityStatusClaimed,
        entityStatus: formDataFromClient.entityStatus,
        totalFeeAmount: formDataFromClient.totalFeeAmount,
        methodOfPayment: formDataFromClient.methodOfPayment,
        checkOrMoneyOrderDetails: formDataFromClient.checkOrMoneyOrderDetails,
        creditCardFormDetails: formDataFromClient.creditCardFormDetails,
        depositAccountNumber: formDataFromClient.depositAccountNumber,
    });

    // For otherCoverSheetInfo
    if (!dataToSave.otherCoverSheetInfo) dataToSave.otherCoverSheetInfo = { enclosedApplicationParts: {} };
    Object.assign(dataToSave.otherCoverSheetInfo, {
        priorityMailExpressLabel: formDataFromClient.priorityMailExpressLabel,
        numberOfCDs: formDataFromClient.numberOfCDs,
        otherEnclosedPartsSpecify: formDataFromClient.otherEnclosedPartsSpecify,
        enclosedApplicationParts: formDataFromClient.enclosedApplicationParts || { ads: false, drawings: false, cds: false, other: false },
    });
    
    // For signatureAuthentication
    if (!dataToSave.signatureAuthentication) dataToSave.signatureAuthentication = {};
    Object.assign(dataToSave.signatureAuthentication, {
        signatureName: formDataFromClient.signatureName,
        signatureDate: formDataFromClient.signatureDate,
        signatureRegNumber: formDataFromClient.signatureRegNumber,
        signatureTypedName: formDataFromClient.signatureTypedName,
        signatureFirstName: formDataFromClient.signatureFirstName,
        signatureLastName: formDataFromClient.signatureLastName,
    });


    try {
        const options = { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true };
        const updatedQForm = await QForm.findOneAndUpdate(
            { project_id, u_id },
            dataToSave,
            options
        );
        res.status(200).json(updatedQForm);
    } catch (error) {
        console.error("Error saving QForm data:", error);
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: "Validation Error", errors: error.errors });
        }
        res.status(500).json({ message: 'Error saving QForm data', error: error.message });
    }
});

// Fetch QForm data
router.get('/', async (req, res) => {
    const { project_id, u_id } = req.query;

    if (!project_id || u_id === undefined || u_id === null) {
        return res.status(400).json({ message: 'project_id and u_id query parameters are required.' });
    }

    try {
        const qFormData = await QForm.findOne({ project_id, u_id });
        if (!qFormData) {
            return res.status(404).json({ message: 'QForm data not found for this project and user.' });
        }
        res.status(200).json(qFormData);
    } catch (error) {
        console.error("Error fetching QForm data:", error);
        res.status(500).json({ message: 'Error fetching QForm data', error: error.message });
    }
});

module.exports = router;