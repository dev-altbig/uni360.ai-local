import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import "./idsForm.css";
import { saveAs } from "file-saver";
import { useToast } from "../../context/ToastContext";

// --- HELPER FUNCTION ---
function extractNumberAndKindCode(fullNumberStr, type, docCountryCode = null) {
  let number = fullNumberStr;
  let kindCode = "";
  let countryCode = docCountryCode || "";

  if (!fullNumberStr || typeof fullNumberStr !== "string") {
    return {
      number: "",
      kindCode: "",
      countryCode: "",
      originalFullNumber: fullNumberStr,
    };
  }
  const originalInputForSerp = fullNumberStr;

  if (!countryCode) {
    const prefixes = [
      { code: "US", regex: /^(US)/i },
      { code: "EP", regex: /^(EP)/i },
      { code: "WO", regex: /^(WO)/i },
      { code: "CN", regex: /^(CN)/i },
      { code: "JP", regex: /^(JP)/i },
      { code: "KR", regex: /^(KR)/i },
    ];
    for (const p of prefixes) {
      if (p.regex.test(number)) {
        countryCode = p.code;
        number = number.replace(p.regex, "");
        break;
      }
    }
  } else {
    if (number.toUpperCase().startsWith(countryCode.toUpperCase())) {
      number = number.substring(countryCode.length);
    }
  }

  let kindCodeMatch = number.match(/([A-Z]{1,2}\d{0,2})$/);
  if (kindCodeMatch && kindCodeMatch[1]) {
    const potentialKc = kindCodeMatch[1].toUpperCase();
    const numPartBeforeKc = number.substring(0, kindCodeMatch.index);
    if (
      (/^\d+$/.test(numPartBeforeKc) && numPartBeforeKc.length >= 5) ||
      potentialKc.length <= 2
    ) {
      if (potentialKc.length <= 3) {
        kindCode = potentialKc;
        number = numPartBeforeKc;
      }
    }
  }

  if (type === "usPatent") {
    number = number.replace(/[^a-zA-Z0-9]/g, "");
    if (!/^[DP]/.test(number.toUpperCase())) {
      number = number.replace(/[^0-9]/g, "");
    }
  } else if (type === "usApplication") {
    number = number.replace(/[^0-9]/g, "");
  } else if (type === "foreignPatent") {
    number = number.replace(/[^a-zA-Z0-9-]/g, "");
  }

  return {
    number: number.trim(),
    kindCode: kindCode.trim(),
    countryCode: countryCode.trim(),
    originalFullNumber: originalInputForSerp,
  };
}

// --- FORM SECTION COMPONENTS ---
function HeaderComponent({
  applicationNo,
  setApplicationNo,
  filingDate,
  setFilingDate,
  firstNamedInventor,
  setFirstNamedInventor,
  artUnit,
  setArtUnit,
  examinerName,
  setExaminerName,
  attorneyDocketNumber,
  setAttorneyDocketNumber,
}) {
  return (
    <div className="ids-section-card">
      <h2>INFORMATION DISCLOSURE STATEMENT BY APPLICANT</h2>
      <p>(Not for submission under 37 CFR 1.99)</p>
      <div className="ids-table-container">
        <table>
          <tbody>
            <tr>
              <td>Application Number</td>
              <td>
                <input
                  type="text"
                  value={applicationNo}
                  onChange={(event) => setApplicationNo(event.target.value)}
                />
              </td>
            </tr>
            <tr>
              <td>Filing Date</td>
              <td>
                <input
                  type="text" // Consider type="date" for better UX if format is YYYY-MM-DD
                  value={filingDate}
                  onChange={(event) => setFilingDate(event.target.value)}
                  placeholder="YYYY-MM-DD"
                />
              </td>
            </tr>
            <tr>
              <td>First Named Inventor</td>
              <td>
                <input
                  type="text"
                  value={firstNamedInventor}
                  onChange={(event) =>
                    setFirstNamedInventor(event.target.value)
                  }
                />
              </td>
            </tr>
            <tr>
              <td>Art Unit</td>
              <td>
                <input
                  type="text"
                  value={artUnit}
                  onChange={(event) => setArtUnit(event.target.value)}
                />
              </td>
            </tr>
            <tr>
              <td>Examiner Name</td>
              <td>
                <input
                  type="text"
                  value={examinerName}
                  onChange={(event) => setExaminerName(event.target.value)}
                />
              </td>
            </tr>
            <tr>
              <td>Attorney Docket Number</td>
              <td>
                <input
                  type="text"
                  value={attorneyDocketNumber}
                  onChange={(event) =>
                    setAttorneyDocketNumber(event.target.value)
                  }
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PatentTableComponent({ data, setData }) {
  const addRow = () =>
    setData([
      ...data,
      {
        examinerInitial: "",
        patentNumber: "",
        kindCode: "",
        issueDate: "",
        patentee: "",
        relevantPassage: "",
      },
    ]);
  const removeRow = (index) => setData(data.filter((_, i) => i !== index));
  const handleChange = (index, field, value) => {
    const newData = [...data];
    newData[index][field] = value;
    setData(newData);
  };
  return (
    <div className="ids-section-card">
      <h3>U.S. PATENTS</h3>
      <div className="ids-table-container">
        <table>
          <thead>
            <tr>
              <th>Examiner Initial*</th>
              <th>Cite No</th>
              <th>Patent Number</th>
              <th>Kind Code¹</th>
              <th>Issue Date</th>
              <th>Name of Patentee or Applicant of cited Document</th>
              <th>
                Pages, Columns, Lines where Relevant Passages or Relevant
                Figures Appear
              </th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((row, index) => (
              <tr key={index}>
                <td>
                  <input
                    type="text"
                    value={row.examinerInitial || ""}
                    onChange={(e) =>
                      handleChange(index, "examinerInitial", e.target.value)
                    }
                  />
                </td>
                <td>
                  <span>{index + 1}</span>
                </td>
                <td>
                  <input
                    type="text"
                    value={row.patentNumber || ""}
                    onChange={(e) =>
                      handleChange(index, "patentNumber", e.target.value)
                    }
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={row.kindCode || ""}
                    onChange={(e) =>
                      handleChange(index, "kindCode", e.target.value)
                    }
                  />
                </td>
                <td>
                  <input
                    type="text" // Consider type="date"
                    value={row.issueDate || ""}
                    onChange={(e) =>
                      handleChange(index, "issueDate", e.target.value)
                    }
                    placeholder="YYYY-MM-DD"
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={row.patentee || ""}
                    onChange={(e) =>
                      handleChange(index, "patentee", e.target.value)
                    }
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={row.relevantPassage || ""}
                    onChange={(e) =>
                      handleChange(index, "relevantPassage", e.target.value)
                    }
                  />
                </td>
                <td>
                  <button
                    className="ids-btn ids-btn-remove"
                    onClick={() => removeRow(index)}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        className="btn-stl-4 w-auto"
        style={{ border: "1px solid green" }}
        onClick={addRow}
      >
        Add Row
      </button>
    </div>
  );
}

function PublicationTableComponent({ data, setData }) {
  const addRow = () =>
    setData([
      ...data,
      {
        examinerInitial: "",
        publicationNumber: "",
        kindCode: "",
        publicationDate: "",
        patentee: "",
        relevantPassage: "",
      },
    ]);
  const removeRow = (index) => setData(data.filter((_, i) => i !== index));
  const handleChange = (index, field, value) => {
    const newData = [...data];
    newData[index][field] = value;
    setData(newData);
  };
  return (
    <div className="ids-section-card">
      <h3>U.S. PATENT APPLICATION PUBLICATIONS</h3>
      <div className="ids-table-container">
        <table>
          <thead>
            <tr>
              <th>Examiner Initial*</th>
              <th>Cite No</th>
              <th>Publication Number</th>
              <th>Kind Code¹</th>
              <th>Publication Date</th>
              <th>Name of Patentee or Applicant of cited Document</th>
              <th>
                Pages, Columns, Lines where Relevant Passages or Relevant
                Figures Appear
              </th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((row, index) => (
              <tr key={index}>
                <td>
                  <input
                    type="text"
                    value={row.examinerInitial || ""}
                    onChange={(e) =>
                      handleChange(index, "examinerInitial", e.target.value)
                    }
                  />
                </td>
                <td>
                  <span>{index + 1}</span>
                </td>
                <td>
                  <input
                    type="text"
                    value={row.publicationNumber || ""}
                    onChange={(e) =>
                      handleChange(index, "publicationNumber", e.target.value)
                    }
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={row.kindCode || ""}
                    onChange={(e) =>
                      handleChange(index, "kindCode", e.target.value)
                    }
                  />
                </td>
                <td>
                  <input
                    type="text" // Consider type="date"
                    value={row.publicationDate || ""}
                    onChange={(e) =>
                      handleChange(index, "publicationDate", e.target.value)
                    }
                    placeholder="YYYY-MM-DD"
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={row.patentee || ""}
                    onChange={(e) =>
                      handleChange(index, "patentee", e.target.value)
                    }
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={row.relevantPassage || ""}
                    onChange={(e) =>
                      handleChange(index, "relevantPassage", e.target.value)
                    }
                  />
                </td>
                <td>
                  <button
                    className="ids-btn ids-btn-remove"
                    onClick={() => removeRow(index)}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        className="btn-stl-4 w-auto"
        style={{ border: "1px solid green" }}
        onClick={addRow}
      >
        Add Row
      </button>
    </div>
  );
}

function ForeignPatentTableComponent({ data, setData }) {
  const addRow = () =>
    setData([
      ...data,
      {
        examinerInitial: "",
        foreignNumber: "",
        countryCode: "",
        kindCode: "",
        publicationDate: "",
        patentee: "",
        relevantPassage: "",
        translation: false,
      },
    ]);
  const removeRow = (index) => setData(data.filter((_, i) => i !== index));
  const handleChange = (index, field, value) => {
    const newData = [...data];
    newData[index][field] = value;
    setData(newData);
  };
  const handleCheckboxChange = (index) => {
    const newData = [...data];
    newData[index].translation = !newData[index].translation;
    setData(newData);
  };
  return (
    <div className="ids-section-card">
      <h3>FOREIGN PATENT DOCUMENTS</h3>
      <div className="ids-table-container">
        <table>
          <thead>
            <tr>
              <th>Examiner Initial*</th>
              <th>Cite No</th>
              <th>Foreign Doc. Number³</th>
              <th>Country Code²</th>
              <th>Kind Code⁴</th>
              <th>Publication Date</th>
              <th>Name of Patentee or Applicant of cited Document</th>
              <th>
                Pages, Columns, Lines where Relevant Passages or Relevant
                Figures Appear
              </th>
              <th>Trans⁵</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((row, index) => (
              <tr key={index}>
                <td>
                  <input
                    type="text"
                    value={row.examinerInitial || ""}
                    onChange={(e) =>
                      handleChange(index, "examinerInitial", e.target.value)
                    }
                  />
                </td>
                <td>
                  <span>{index + 1}</span>
                </td>
                <td>
                  <input
                    type="text"
                    value={row.foreignNumber || ""}
                    onChange={(e) =>
                      handleChange(index, "foreignNumber", e.target.value)
                    }
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={row.countryCode || ""}
                    onChange={(e) =>
                      handleChange(index, "countryCode", e.target.value)
                    }
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={row.kindCode || ""}
                    onChange={(e) =>
                      handleChange(index, "kindCode", e.target.value)
                    }
                  />
                </td>
                <td>
                  <input
                    type="text" // Consider type="date"
                    value={row.publicationDate || ""}
                    onChange={(e) =>
                      handleChange(index, "publicationDate", e.target.value)
                    }
                    placeholder="YYYY-MM-DD"
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={row.patentee || ""}
                    onChange={(e) =>
                      handleChange(index, "patentee", e.target.value)
                    }
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={row.relevantPassage || ""}
                    onChange={(e) =>
                      handleChange(index, "relevantPassage", e.target.value)
                    }
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    checked={row.translation || false}
                    onChange={() => handleCheckboxChange(index)}
                  />
                </td>
                <td>
                  <button
                    className="ids-btn ids-btn-remove"
                    onClick={() => removeRow(index)}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        className="btn-stl-4 w-auto"
        style={{ border: "1px solid green" }}
        onClick={addRow}
      >
        Add Row
      </button>
    </div>
  );
}

function NonPatentLiteratureComponent({ data, setData }) {
  const addRow = () =>
    setData([
      ...data,
      { examinerInitial: "", description: "", translation: false },
    ]);
  const removeRow = (index) => setData(data.filter((_, i) => i !== index));
  const handleChange = (index, field, value) => {
    const newData = [...data];
    newData[index][field] = value;
    setData(newData);
  };
  const handleCheckboxChange = (index) => {
    const newData = [...data];
    newData[index].translation = !newData[index].translation;
    setData(newData);
  };
  return (
    <div className="ids-section-card">
      <h3>NON-PATENT LITERATURE DOCUMENTS</h3>
      <div className="ids-table-container">
        <table>
          <thead>
            <tr>
              <th>Examiner Initial*</th>
              <th>Cite No</th>
              <th>Document Description</th>
              <th>Trans⁵</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((row, index) => (
              <tr key={index}>
                <td>
                  <input
                    type="text"
                    value={row.examinerInitial || ""}
                    onChange={(e) =>
                      handleChange(index, "examinerInitial", e.target.value)
                    }
                  />
                </td>
                <td>
                  <span>{index + 1}</span>
                </td>
                <td>
                  <textarea
                    value={row.description || ""}
                    onChange={(e) =>
                      handleChange(index, "description", e.target.value)
                    }
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    checked={row.translation || false}
                    onChange={() => handleCheckboxChange(index)}
                  />
                </td>
                <td>
                  <button
                    className="ids-btn ids-btn-remove"
                    onClick={() => removeRow(index)}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        className="btn-stl-4 w-auto"
        style={{ border: "1px solid green" }}
        onClick={addRow}
      >
        Add Row
      </button>
    </div>
  );
}

function ExaminerSignatureComponent() {
  return (
    <div className="ids-section-card">
      <h3>EXAMINER SIGNATURE</h3>
      <div className="ids-table-container">
        <table>
          <tbody>
            <tr>
              <td>Examiner Signature</td>
              <td></td>
              <td>Date Considered</td>
              <td></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        *EXAMINER: Initial if reference considered, whether or not citation is
        in conformance with MPEP 609. Draw line through a citation if not in
        conformance and not considered. Include copy of this form with next
        communication to applicant.
      </p>
    </div>
  );
}

function CertificationStatementComponent({
  certificationOption,
  setCertificationOption,
}) {
  return (
    <div className="ids-section-card ids-certification-statement">
      <h3>CERTIFICATION STATEMENT</h3>
      <p>
        Please see 37 CFR 1.97 and 1.98 to make the appropriate selection(s):
      </p>
      <label>
        <input
          type="radio"
          name="certification"
          value="1"
          checked={certificationOption === "1"}
          onChange={() => setCertificationOption("1")}
        />{" "}
        That each item of information contained in the information disclosure
        statement was first cited in any communication from a foreign patent
        office in a counterpart foreign application not more than three months
        prior to the filing of the information disclosure statement. See 37 CFR
        1.97(e)(1).
      </label>
      <label>
        <input
          type="radio"
          name="certification"
          value="2"
          checked={certificationOption === "2"}
          onChange={() => setCertificationOption("2")}
        />{" "}
        That no item of information contained in the information disclosure
        statement was cited in a communication from a foreign patent office in a
        counterpart foreign application, and, to the knowledge of the person
        signing the certification after making reasonable inquiry, no item of
        information contained in the information disclosure statement was known
        to any individual designated in 37 CFR 1.56(c) more than three months
        prior to the filing of the information disclosure statement. See 37 CFR
        1.97(e)(2).
      </label>
    </div>
  );
}

function SignatureComponent({
  signature,
  setSignature,
  date,
  setDate,
  name,
  setName,
  registrationNumber,
  setRegistrationNumber,
}) {
  return (
    <div className="ids-section-card">
      <h3>SIGNATURE</h3>
      <p>
        A signature of the applicant or representative is required in accordance
        with CFR 1.33, 10.18. Please see CFR 1.4(d) for the form of the
        signature.
      </p>
      <div className="ids-table-container">
        <table>
          <tbody>
            <tr>
              <td>Signature</td>
              <td>
                <input
                  type="text"
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                />
              </td>
            </tr>
            <tr>
              <td>Date (YYYY-MM-DD)</td>
              <td>
                <input
                  type="text" // Consider type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  placeholder="YYYY-MM-DD"
                />
              </td>
            </tr>
            <tr>
              <td>Name/Print</td>
              <td>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </td>
            </tr>
            <tr>
              <td>Registration Number</td>
              <td>
                <input
                  type="text"
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PrivacyActStatementComponent() {
  return (
    <div className="ids-section-card ids-privacy-statement">
      <h3>Privacy Act Statement</h3>
      <p>
        The Privacy Act of 1974 (P.L. 93-579) requires that you be given certain
        information in connection with your submission of the attached form
        related to a patent application or patent. Accordingly, pursuant to the
        requirements of the Act, please be advised that: (1) the general
        authority for the collection of this information is 35 U.S.C. 2(b)(2);
        (2) furnishing of the information solicited is voluntary; and (3) the
        principal purpose for which the information is used by the U.S. Patent
        and Trademark Office is to process and/or examine your submission
        related to a patent application or patent. If you do not furnish the
        requested information, the U.S. Patent and Trademark Office may not be
        able to process and/or examine your submission, which may result in
        termination of proceedings or abandonment of the application or
        expiration of the patent.
      </p>
      <p>
        The information provided by you in this form will be subject to the
        following routine uses:
      </p>
      <ol>
        <li>
          The information on this form will be treated confidentially to the
          extent allowed under the Freedom of Information Act (5 U.S.C. 552) and
          the Privacy Act (5 U.S.C 552a). Records from this system of records
          may be disclosed to the Department of Justice to determine whether
          disclosure of these records is required by the Freedom of Information
          Act.
        </li>
        <li>
          A record from this system of records may be disclosed, as a routine
          use, in the course of presenting evidence to a court, magistrate, or
          administrative tribunal, including disclosures to opposing counsel in
          the course of settlement negotiations.
        </li>
        <li>
          A record in this system of records may be disclosed, as a routine use,
          to a Member of Congress submitting a request involving an individual,
          to whom the record pertains, when the individual has requested
          assistance from the Member with respect to the subject matter of the
          record.
        </li>
        <li>
          A record in this system of records may be disclosed, as a routine use,
          to the Administrator, General Services, or his/her designee, during an
          inspection of records conducted by GSA as part of that agency’s
          responsibility to recommend improvements in records management
          practices and programs, under authority of 44 U.S.C. 2904 and 2906.
          Such disclosure shall be made in accordance with the GSA regulations
          governing inspection of records for this purpose, and any other
          relevant (i.e., GSA or Commerce) directive. Such disclosure shall not
          be used to make determinations about individuals.
        </li>
        <li>
          A record from this system of records may be disclosed, as a routine
          use, to the public after either publication of the application
          pursuant to 35 U.S.C. 122(b) or issuance of a patent pursuant to 35
          U.S.C. 151. Further, a record may be disclosed, subject to the
          limitations of 37 CFR 1.14, as a routine use, to the public if the
          record was filed in an application which became abandoned or in which
          the proceedings were terminated and which application is referenced by
          either a published application, an application open to public
          inspection or an issued patent.
        </li>
        <li>
          A record from this system of records may be disclosed, as a routine
          use, to a contractor of the Agency having need for the information in
          order to perform a contract. Recipients of information shall be
          required to comply with the requirements of the Privacy Act of 1974,
          as amended, pursuant to 5 U.S.C. 552a(m).
        </li>
        <li>
          A record related to an International Application filed under the
          Patent Cooperation Treaty in this system of records may be disclosed,
          as a routine use, to the International Bureau of the World
          Intellectual Property Organization, pursuant to the Patent Cooperation
          Treaty.
        </li>
        <li>
          A record in this system of records may be disclosed, as a routine use,
          to another federal agency for purposes of National Security review (35
          U.S.C. 181) and for review pursuant to the Atomic Energy Act (42
          U.S.C. 218(c)).
        </li>
        <li>
          A record from this system of records may be disclosed, as a routine
          use, to the public if a notice of allowance has been issued under 35
          U.S.C. 151, and the application is referenced in a published patent
          application or issued patent.
        </li>
      </ol>
    </div>
  );
}

// --- MAIN IDSForm COMPONENT ---
const IDSForm = () => {
  const { showSuccess, showInfo, showError } = useToast();
  const [applicationNo, setApplicationNo] = useState("");
  const [filingDate, setFilingDate] = useState("");
  const [firstNamedInventor, setFirstNamedInventor] = useState("");
  const [artUnit, setArtUnit] = useState("");
  const [examinerName, setExaminerName] = useState("");
  const [attorneyDocketNumber, setAttorneyDocketNumber] = useState("");

  const [usPatents, setUsPatents] = useState([
    { examinerInitial: "", patentNumber: "", kindCode: "", issueDate: "", patentee: "", relevantPassage: "" },
  ]);
  const [usPublications, setUsPublications] = useState([
    { examinerInitial: "", publicationNumber: "", kindCode: "", publicationDate: "", patentee: "", relevantPassage: "" },
  ]);
  const [foreignPatents, setForeignPatents] = useState([
    { examinerInitial: "", foreignNumber: "", countryCode: "", kindCode: "", publicationDate: "", patentee: "", relevantPassage: "", translation: false },
  ]);
  const [nonPatentLit, setNonPatentLit] = useState([
    { examinerInitial: "", description: "", translation: false },
  ]);

  const [certificationOption, setCertificationOption] = useState(null);
  const [signature, setSignature] = useState("");
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");

  const navigate = useNavigate();
  const [question, setQuestion] = useState("");
  const [answerJson, setAnswerJson] = useState("");
  const [jsonData, setJsonData] = useState(null);
  const [generatingAnswer, setGeneratingAnswer] = useState(false);
  const [isFetchingSerpData, setIsFetchingSerpData] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [pdfText, setPdfText] = useState("");

  // --- New states for auto-save and data management ---
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedData, setLastSavedData] = useState(null);
  const [_formId, setFormId] = useState(null); // Using _formId to avoid conflict if a field is named formId
  const [hasFetchedInitialData, setHasFetchedInitialData] = useState(false);
  const debounceTimeoutRef = useRef(null);

  // Helper to format date string for input fields
  const formatDateForInput = (dateStringOrObject) => {
    if (!dateStringOrObject) return "";
    try {
      // Check if it's already in YYYY-MM-DD format
      if (typeof dateStringOrObject === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStringOrObject)) {
        return dateStringOrObject;
      }
      const d = new Date(dateStringOrObject);
      if (isNaN(d.getTime())) return ""; // Invalid date
      return d.toISOString().split("T")[0];
    } catch (e) {
      return ""; // Return empty if date is invalid
    }
  };

  // --- Function to collect all form data into a schema-compliant object ---
  const getFormDataObject = () => {
  const projectId = localStorage.getItem("project_id");
  const userData = JSON.parse(localStorage.getItem("user") || "{}");
  const userId = userData.id;
  
  return {
    applicationNumber: applicationNo,
    filingDate: filingDate || null,
    firstNamedInventor,
    artUnit,
    examinerName,
    attorneyDocketNumber,
    usPatents: usPatents.filter(p => p.patentNumber || p.patentee || p.examinerInitial || p.relevantPassage), 
    usPatentApplications: usPublications.filter(p => p.publicationNumber || p.patentee || p.examinerInitial || p.relevantPassage),
    foreignPatents: foreignPatents.filter(p => p.foreignNumber || p.patentee || p.examinerInitial || p.relevantPassage),
    nonPatentLiterature: nonPatentLit.filter(npl => npl.description || npl.examinerInitial),
    certificationOption: certificationOption || undefined,
    signature: {
      signature: signature,
      date: date || null,
      printedName: name,
      registrationNumber: registrationNumber,
    },
    project_id: projectId,
    u_id: userId,
  };
};

  // --- Function to save form data to the backend ---
  const saveFormData = async (currentFormData) => {
  if (!currentFormData.applicationNumber) {
    console.warn("Save aborted: Application Number is required.");
    return null;
  }
  
  if (isSaving) {
    console.log("Save aborted: Another save operation is already in progress.");
    return _formId;
  }

  // Make sure project_id and u_id are included
  const projectId = localStorage.getItem("project_id");
  const userData = localStorage.getItem("user");
  
  if (projectId && !currentFormData.project_id) {
    currentFormData.project_id = projectId;
  }
  
  if (userData && !currentFormData.u_id) {
    try {
      currentFormData.u_id = JSON.parse(userData).id;
    } catch (e) {
      console.error("Error parsing user data:", e);
    }
  }

  setIsSaving(true);
  console.log("Attempting to save IDS form data:", currentFormData);
  
  try {
    const response = await axios.post("http://localhost:5000/api/ids-form", currentFormData);
    console.log("IDS form data saved successfully:", response.data);
    
    if (response.data && response.data._id) {
      setFormId(response.data._id);
    }
    
    setLastSavedData(currentFormData);
    return response.data._id || null;
  } catch (error) {
    console.error("Error saving IDS form data:", error.response ? error.response.data : error.message);
    return null;
  } finally {
    setIsSaving(false);
  }
};

  // --- useEffect for fetching existing data on component mount (example: by applicationNo) ---
  useEffect(() => {
  const fetchInitialData = async () => {
  const projectId = localStorage.getItem("project_id");
  const userData = localStorage.getItem("user");
  
  if (!projectId) {
    console.log("No project_id found in localStorage.");
    setHasFetchedInitialData(true);
    return;
  }
  
  let userId = null;
  try {
    if (userData) {
      userId = JSON.parse(userData).id;
    }
  } catch (e) {
    console.error("Error parsing user data:", e);
  }

  try {
    console.log(`Fetching IDS data for project: ${projectId}`);
    
    // Build query params
    const params = { project_id: projectId };
    if (userId) params.u_id = userId;
    
    const response = await axios.get("http://localhost:5000/api/ids-form/by-project", { params });
    
    if (response.data) {
      const fetched = response.data;
      console.log("Fetched existing IDS form data:", fetched);

      // Populate form fields with fetched data
      setApplicationNo(fetched.applicationNumber || "");
      setFilingDate(formatDateForInput(fetched.filingDate));
      setFirstNamedInventor(fetched.firstNamedInventor || "");
      setArtUnit(fetched.artUnit || "");
      setExaminerName(fetched.examinerName || "");
      setAttorneyDocketNumber(fetched.attorneyDocketNumber || "");

      const defaultUsPatent = { examinerInitial: "", patentNumber: "", kindCode: "", issueDate: "", patentee: "", relevantPassage: "" };
      const defaultUsPub = { examinerInitial: "", publicationNumber: "", kindCode: "", publicationDate: "", patentee: "", relevantPassage: "" };
      const defaultForeignPatent = { examinerInitial: "", foreignNumber: "", countryCode: "", kindCode: "", publicationDate: "", patentee: "", relevantPassage: "", translation: false };
      const defaultNPL = { examinerInitial: "", description: "", translation: false };

      // Set patent data, ensuring we have at least one empty row if no data exists
      setUsPatents(fetched.usPatents && fetched.usPatents.length > 0 ? 
        fetched.usPatents.map(p => ({...defaultUsPatent, ...p, issueDate: formatDateForInput(p.issueDate)})) : 
        [defaultUsPatent]);
      
      setUsPublications(fetched.usPatentApplications && fetched.usPatentApplications.length > 0 ? 
        fetched.usPatentApplications.map(p => ({...defaultUsPub, ...p, publicationDate: formatDateForInput(p.publicationDate)})) : 
        [defaultUsPub]);
      
      setForeignPatents(fetched.foreignPatents && fetched.foreignPatents.length > 0 ? 
        fetched.foreignPatents.map(p => ({...defaultForeignPatent, ...p, publicationDate: formatDateForInput(p.publicationDate)})) : 
        [defaultForeignPatent]);
      
      setNonPatentLit(fetched.nonPatentLiterature && fetched.nonPatentLiterature.length > 0 ? 
        fetched.nonPatentLiterature.map(npl => ({...defaultNPL, ...npl})) : 
        [defaultNPL]);
      
      setCertificationOption(fetched.certificationOption || null);
      
      // Set signature data if available
      if (fetched.signature) {
        setSignature(fetched.signature.signature || "");
        setDate(formatDateForInput(fetched.signature.date));
        setName(fetched.signature.printedName || "");
        setRegistrationNumber(fetched.signature.registrationNumber || "");
      }
      
      setFormId(fetched._id);
      
      // Create lastSavedData snapshot
      const loadedFormData = {
        applicationNumber: fetched.applicationNumber || "",
        filingDate: formatDateForInput(fetched.filingDate) || null,
        firstNamedInventor: fetched.firstNamedInventor || "",
        artUnit: fetched.artUnit || "",
        examinerName: fetched.examinerName || "",
        attorneyDocketNumber: fetched.attorneyDocketNumber || "",
        usPatents: fetched.usPatents || [],
        usPatentApplications: fetched.usPatentApplications || [],
        foreignPatents: fetched.foreignPatents || [],
        nonPatentLiterature: fetched.nonPatentLiterature || [],
        certificationOption: fetched.certificationOption || undefined,
        signature: {
          signature: fetched.signature?.signature || "",
          date: formatDateForInput(fetched.signature?.date) || null,
          printedName: fetched.signature?.printedName || "",
          registrationNumber: fetched.signature?.registrationNumber || "",
        },
        project_id: projectId,
        u_id: userId,
      };
      setLastSavedData(loadedFormData);
    }
  } catch (error) {
    if (error.response && error.response.status === 404) {
      console.log(`No existing IDS form data found for project ID: ${projectId}. A new form can be created.`);
    } else {
      console.error("Error fetching IDS form data:", error);
    }
    setLastSavedData(null);
    setFormId(null);
  } finally {
    setHasFetchedInitialData(true);
  }
};


  fetchInitialData();
}, []);



  useEffect(() => {
    const storedPdfText = localStorage.getItem("pdfText");
    if (storedPdfText) {
      setPdfText(storedPdfText);
      console.log("Loaded pdfText (IDF content) from localStorage.");
    } else {
      console.warn("pdfText (IDF content) not found in localStorage.");
    }
  }, []);

  useEffect(() => {
    if (answerJson) {
      localStorage.setItem("answerJson", answerJson);
    }
  }, [answerJson]);

  useEffect(() => {
    const regex = /```json\s*({[\s\S]*?})\s*```/s;
    const match = answerJson.match(regex);

    if (match && match[1]) {
      try {
        const parsedJson = JSON.parse(match[1]);
        const processPatentItems = (items, type) => {
          if (!items || !Array.isArray(items)) return [];
          return items.map((item) => {
            let numKey, originalNum;
            if (type === "usPatent") numKey = "patentNumber";
            else if (type === "usApplication") numKey = "publicationNumber";
            else if (type === "foreignPatent") numKey = "foreignNumber";
            else return item;

            originalNum = item[numKey] || "";
            const geminiCountryCode =
              type === "foreignPatent" ? item.countryCode : null;
            const {
              number,
              kindCode: extractedKindCode,
              countryCode: processedCountryCode,
              originalFullNumber,
            } = extractNumberAndKindCode(originalNum, type, geminiCountryCode);

            return {
              ...item,
              [numKey]: number,
              kindCode: item.kindCode || extractedKindCode,
              ...(type === "foreignPatent" && {
                countryCode: item.countryCode || processedCountryCode,
              }),
              originalFullNumber: originalFullNumber,
              patentee: item.patentee || "",
              issueDate: item.issueDate || "",
              publicationDate: item.publicationDate || "",
            };
          });
        };

        if (parsedJson.usPatents)
          parsedJson.usPatents = processPatentItems(
            parsedJson.usPatents,
            "usPatent"
          );
        if (parsedJson.usApplications) 
          parsedJson.usApplications = processPatentItems(
            parsedJson.usApplications,
            "usApplication"
          );
        if (parsedJson.foreignPatents)
          parsedJson.foreignPatents = processPatentItems(
            parsedJson.foreignPatents,
            "foreignPatent"
          );

        parsedJson.serpEnriched = false;
        setJsonData(parsedJson);
        console.log(
          "Parsed initial jsonData from Gemini (numbers/kindCodes processed):",
          JSON.parse(JSON.stringify(parsedJson))
        );
      } catch (error) {
        console.error(
          "Error parsing or processing JSON from answerJson: ",
          error
        );
        setJsonData(null);
      }
    } else {
      if (
        answerJson &&
        answerJson !== "Generating Answer... Wait for a while..."
      ) {
        console.warn("No valid JSON block found in answerJson:", answerJson);
      }
      setJsonData(null);
    }
  }, [answerJson]);

  useEffect(() => {
    const enrichDataWithSerp = async () => {
      if (jsonData && !jsonData.serpEnriched && !isFetchingSerpData) {
        setIsFetchingSerpData(true);
        console.log(
          "Starting SerpAPI enrichment for:",
          JSON.parse(JSON.stringify(jsonData))
        );
        let enrichedData = JSON.parse(JSON.stringify(jsonData)); 
        const itemsToFetchDetailsFor = [];
        const addItemToFetch = (item, type, originalIndex) => {
          let queryNum = item.originalFullNumber;
          if (!queryNum || queryNum.trim() === "") {
            if (type === "usPatent") queryNum = item.patentNumber;
            else if (type === "usApplication")
              queryNum = item.publicationNumber;
            else if (type === "foreignPatent") queryNum = item.foreignNumber;
          }
          if (
            type === "foreignPatent" &&
            item.countryCode &&
            queryNum &&
            !queryNum.toUpperCase().startsWith(item.countryCode.toUpperCase())
          ) {
            queryNum = item.countryCode.toUpperCase() + queryNum;
          }
          if (queryNum && queryNum.trim() !== "")
            itemsToFetchDetailsFor.push({
              type,
              number: queryNum.trim(),
              originalIndex,
            });
        };
        
        (enrichedData.usPatents || []).forEach((p, i) => addItemToFetch(p, "usPatent", i));
        (enrichedData.usApplications || []).forEach((a, i) => addItemToFetch(a, "usApplication", i));
        (enrichedData.foreignPatents || []).forEach((f, i) => addItemToFetch(f, "foreignPatent", i));

        console.log(
          "Numbers for SerpAPI:",
          itemsToFetchDetailsFor.map((item) => item.number)
        );
        if (itemsToFetchDetailsFor.length > 0) {
          const serpPromises = itemsToFetchDetailsFor.map((item) =>
            axios
              .get(
                `http://localhost:5000/patents?query=${encodeURIComponent(
                  item.number
                )}`
              )
              .then((response) => ({
                status: "fulfilled",
                data: response.data,
                itemInfo: item,
              }))
              .catch((error) => ({ status: "rejected", error, itemInfo: item }))
          );
          const serpResults = await Promise.all(serpPromises);
          serpResults.forEach((result) => {
            const { itemInfo } = result;
            if (
              result.status === "fulfilled" &&
              result.data?.patents?.length > 0
            ) {
              const d = result.data.patents[0];
              const assignee = d.assignee || ""; 
              const dateVal =
                itemInfo.type === "usPatent"
                  ? d.issue_date || d.publication_date || d.filing_date || ""
                  : d.publication_date || d.filing_date || "";
              
              let targetArray;
              let dateField;

              if (itemInfo.type === "usPatent") {
                targetArray = enrichedData.usPatents;
                dateField = "issueDate";
              } else if (itemInfo.type === "usApplication") {
                targetArray = enrichedData.usApplications;
                dateField = "publicationDate";
              } else if (itemInfo.type === "foreignPatent") {
                targetArray = enrichedData.foreignPatents;
                dateField = "publicationDate";
              }

              if (targetArray && targetArray[itemInfo.originalIndex]) {
                targetArray[itemInfo.originalIndex].patentee = assignee;
                targetArray[itemInfo.originalIndex][dateField] = formatDateForInput(dateVal);
              }

            } else {
              console.warn(`SerpAPI failed or returned no data for ${itemInfo.number}:`, result.error || "No data");
            }
          });
        }
        enrichedData.serpEnriched = true;
        setJsonData(enrichedData);
        setIsFetchingSerpData(false);
        console.log(
          "SerpAPI enrichment complete:",
          JSON.parse(JSON.stringify(enrichedData))
        );
      }
    };
    enrichDataWithSerp();
  }, [jsonData, isFetchingSerpData]);

  useEffect(() => {
    let isMounted = true;

    const populateAndSaveFromAI = async () => {
        if (jsonData && jsonData.serpEnriched && isMounted) {
            console.log("Populating form states from enriched jsonData AND performing immediate save:", jsonData);

            const mapItemsForState = (items, defaults, dateField = null) =>
                items && items.length > 0
                    ? items.map((p) => ({ 
                        ...defaults, 
                        ...p, 
                        ...(dateField && p[dateField] && { [dateField]: formatDateForInput(p[dateField]) }) 
                      }))
                    : [JSON.parse(JSON.stringify(defaults))];
            
            const defaultUsPatent = { examinerInitial: "", patentNumber: "", kindCode: "", issueDate: "", patentee: "", relevantPassage: "" };
            const defaultUsPublication = { examinerInitial: "", publicationNumber: "", kindCode: "", publicationDate: "", patentee: "", relevantPassage: "" };
            const defaultForeignPatent = { examinerInitial: "", foreignNumber: "", countryCode: "", kindCode: "", publicationDate: "", patentee: "", relevantPassage: "", translation: false };
            const defaultNpl = { examinerInitial: "", description: "", translation: false };

            // Populate UI states first
            setApplicationNo(jsonData.applicationNumber || "");
            setFilingDate(formatDateForInput(jsonData.filingDate) || "");
            setFirstNamedInventor(jsonData.firstInventorName || "");
            setArtUnit(jsonData.artUnit || "");
            setExaminerName(jsonData.examinerName || "");
            setAttorneyDocketNumber(jsonData.docketNumber || "");

            setUsPatents(mapItemsForState(jsonData.usPatents, defaultUsPatent, "issueDate"));
            setUsPublications(mapItemsForState(jsonData.usApplications, defaultUsPublication, "publicationDate"));
            setForeignPatents(mapItemsForState(jsonData.foreignPatents, defaultForeignPatent, "publicationDate"));
            setNonPatentLit(mapItemsForState(jsonData.nonPatentLiteratures, defaultNpl));
            
            // Show success toast after populating the form
            showSuccess("IDS form has been populated successfully! Please review all fields carefully.", 4000);
            
            // After states are set, construct the object for saving
            // This needs to happen in a subsequent microtask or useEffect to ensure states are updated
            // For immediate save, we'll queue it.
            // The debounced save will pick up these changes. Or, if really immediate save is needed:
            setTimeout(async () => {
                if (isMounted) {
                    const dataToSave = getFormDataObject(); // getFormDataObject uses the latest state values
                    if (dataToSave.applicationNumber) {
                        console.log("Auto-fill complete, initiating immediate save with current state values.");
                        await saveFormData(dataToSave);
                    } else {
                        console.warn("Immediate save after auto-fill skipped: Application Number is missing in current state.");
                    }
                }
            }, 0);


        } else if (!jsonData && hasFetchedInitialData && !_formId && isMounted) {
            console.log("jsonData is null after AI/enrichment, no DB form loaded. Clearing form if not manually edited.");
            if (!lastSavedData || !lastSavedData.applicationNumber) { 
                setApplicationNo("");
                setFilingDate("");
                setFirstNamedInventor("");
                setArtUnit("");
                setExaminerName("");
                setAttorneyDocketNumber("");
                setUsPatents([{ examinerInitial: "", patentNumber: "", kindCode: "", issueDate: "", patentee: "", relevantPassage: "" }]);
                setUsPublications([{ examinerInitial: "", publicationNumber: "", kindCode: "", publicationDate: "", patentee: "", relevantPassage: "" }]);
                setForeignPatents([{ examinerInitial: "", foreignNumber: "", countryCode: "", kindCode: "", publicationDate: "", patentee: "", relevantPassage: "", translation: false }]);
                setNonPatentLit([{ examinerInitial: "", description: "", translation: false }]);
                setCertificationOption(null);
                setSignature("");
                setDate("");
                setName("");
                setRegistrationNumber("");
                setLastSavedData(null); // Also clear last saved data
            }
        }
    };

    populateAndSaveFromAI();

    return () => {
        isMounted = false;
    };
}, [jsonData, hasFetchedInitialData]);

  // --- useEffect for debounced auto-save on form field changes ---
  useEffect(() => {
    if (!hasFetchedInitialData || (jsonData && !jsonData.serpEnriched) || isFetchingSerpData || isSaving) {
      if (debounceTimeoutRef.current) clearTimeout(debounceTimeoutRef.current);
      return;
    }

    const currentFormData = getFormDataObject();

    if (!currentFormData.applicationNumber) {
        console.log("Debounced save skipped: Application number is empty.");
        if (debounceTimeoutRef.current) clearTimeout(debounceTimeoutRef.current);
        return;
    }
    
    if (lastSavedData && JSON.stringify(currentFormData) === JSON.stringify(lastSavedData)) {
      // console.log("Debounced save skipped: No changes detected."); // Can be noisy
      return;
    }

    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    console.log("Change detected, scheduling debounced save.");
    debounceTimeoutRef.current = setTimeout(async () => {
      console.log("Debounce timer expired, attempting to save form data.");
      await saveFormData(currentFormData);
    }, 2000); // 2 seconds debounce delay

    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, [
    applicationNo, filingDate, firstNamedInventor, artUnit, examinerName, attorneyDocketNumber,
    usPatents, usPublications, foreignPatents, nonPatentLit,
    certificationOption, signature, date, name, registrationNumber,
    hasFetchedInitialData, jsonData, isFetchingSerpData, isSaving, lastSavedData
  ]);


  async function generateAnswer(e) {
  e.preventDefault();
  if (!question.trim()) {
    alert("Prompt is empty. Please ensure IDF content is loaded and the prompt template can be accessed.");
    return;
  }
  showInfo("Processing IDF content with AI... This may take a moment.", 5000);
  setGeneratingAnswer(true);
  setIsFetchingSerpData(false);
    setJsonData(null); 
    setAnswerJson("Generating Answer... Wait for a while..."); 
    // setFormId(null); // Clear existing form ID if AI is generating a potentially new form.
                     // Or, let saveFormData handle upsert based on applicationNumber.
                     // If application number from AI is new, it creates new. If same, it updates.
    // setLastSavedData(null); // Clear last saved data to ensure AI data is treated as new change

    try {
      const response = await axios({
        url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro-latest:generateContent?key=AIzaSyDNyQ0nrCUGkZs60tGTsi7PxpNldEjBdcM`, // Replace with your actual key
        method: "post",
        data: { contents: [{ parts: [{ text: question }] }] },
      });
      setAnswerJson(
        response?.data?.candidates?.[0]?.content?.parts?.[0]?.text ||
          "Error: Could not extract answer."
      );
    } catch (error) {
      console.error("Error generating answer with Gemini:", error);
      setAnswerJson(
        `Sorry - Something went wrong. Gemini API error: ${error.message}`
      );
    }
    setGeneratingAnswer(false);
  }

  const modules = {
    toolbar: [
      [{ header: [1, 2, false] }],
      ["bold", "italic", "underline", "strike"],
      [{ list: "ordered" }, { list: "bullet" }],
      [{ indent: "-1" }, { indent: "+1" }],
      [{ align: [] }],
      ["link", "image", "video"],
      [{ color: [] }, { background: [] }],
      ["clean"],
    ],
  };
  const handleChanges1InAnswerJsonQuill = (html) => setAnswerJson(html);

  const handleAutoFillButtonClick = () => {
    const el = document.getElementById("firstQuestion"); 
    if (!pdfText.trim()) {
      alert("IDF content (pdfText) is not loaded. Cannot generate prompt for AI.");
      return;
    }
    if (!el) {
      alert("Prompt template (element with id 'firstQuestion') is missing from the page.");
      return;
    }
    setQuestion(`${pdfText}\n${el.innerText}`);
  };

  const handleDownloadIDS = async () => {
    setIsDownloading(true);
    try {
      const addCiteNo = (items) =>
        items.map((item, index) => ({ ...item, citeNo: index + 1 }));
      const formDataForDocx = {
        applicationNo,
        filingDate,
        firstNamedInventor,
        artUnit,
        examinerName,
        attorneyDocketNumber,
        usPatents: addCiteNo(usPatents),
        usPublications: addCiteNo(usPublications), // Schema uses usPatentApplications
        foreignPatents: addCiteNo(foreignPatents),
        nonPatentLit: addCiteNo(nonPatentLit), // Schema uses nonPatentLiterature
        certificationOption,
        signatureDetails: { signature, date, name, registrationNumber },
      };
      const response = await axios.post(
        "http://localhost:5000/api/download-ids-form",
        formDataForDocx,
        { responseType: "blob" }
      );
      const disposition = response.headers["content-disposition"];
let fName = "IDS_Form_Populated.docx";
if (disposition) {
  const m = disposition.match(/filename="([^"]+)"/);
  if (m && m[1]) {
    fName = m[1];
  }
}
      saveAs(new Blob([response.data]), fName);
      showSuccess("IDS form downloaded successfully!");
    } catch (error) {
      console.error("Error downloading IDS form:", error);
      showError(
        `Failed to download IDS form. ${
          error.response?.data?.message || error.message || "Server error."
        }`
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="ids-form-container-fluid">
      {isSaving && <div style={{ position: 'fixed', top: '10px', right: '10px', padding: '10px', backgroundColor: 'lightgreen', zIndex: 1000, borderRadius: '5px', boxShadow: '0 0 10px rgba(0,0,0,0.2)' }}>Saving...</div>}
      
      <div className="ids-main-content">
        <div className="ids-main-content-holder">
          <div>
            <form
              onSubmit={generateAnswer}
              style={{
                display: "flex",
                justifyContent: "left",
                marginBottom: "20px",
              }}
            >
              <textarea
                id="passQuery"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                style={{ display: "none" }}
              ></textarea>
              <button
                id="autoFillButton"
                type="submit" 
                onClick={handleAutoFillButtonClick} 
                className="btn-stl-4 w-auto"
                style={{ padding: "12px 20px" }}
                disabled={
                  generatingAnswer || isFetchingSerpData || !pdfText.trim()
                }
                title={
                  !pdfText.trim()
                    ? "IDF Content not loaded"
                    : generatingAnswer
                    ? "Generating from AI..."
                    : isFetchingSerpData
                    ? "Fetching patent details..."
                    : "Auto-Populate the IDS using provided invention details."
                }
              >
                {generatingAnswer
                  ? "Fetching..."
                  : isFetchingSerpData
                  ? "Fetching Details..."
                  : "Auto Populate"}
              </button>
            </form>
            
            <div className="ids-section-card" style={{ display: "none" }}>
              <h3>Initial JSON Output (from AI)</h3>
              <p id="firstQuestion" style={{ display: "none" }}>
                In the attached document, there are multiple data values that I
                want you to extract and provide as a structured json in key
                value pairs. The required keys with respective single values are
                applicationNumber (string, e.g., "12/345,678" or "US
                12/345,678"), filingDate (string, YYYY-MM-DD format if
                available, otherwise as is), firstInventorName (string), artUnit
                (string), examinerName (string), docketNumber (string). The
                required keys with array values are: usPatents: an array of
                objects. Each object should have AT LEAST the key: patentNumber
                (string, e.g., "US11223344B2"). Optionally, include: kindCode
                (string, e.g., "B2"), relevantPassage (string). usApplications:
                an array of objects. Each object should have AT LEAST the key:
                publicationNumber (string, e.g., "US20220123456A1"). Optionally,
                include: kindCode (string, e.g., "A1"), relevantPassage
                (string). foreignPatents: an array of objects. Each object
                should have AT LEAST the key: foreignNumber (string, e.g.,
                "EP1234567A1" or "WO2023000000A1"). Optionally, include:
                countryCode (string, e.g., "EP", "WO" - ensure this is extracted
                if available in the number itself or text), kindCode (string,
                e.g., "A1"), relevantPassage (string), translation (boolean).
                nonPatentLiteratures: an array of objects. Each object should
                have AT LEAST the key: description (string, e.g., "Title of
                NPL..."). Optionally, include: translation (boolean). Ensure
                patent/publication numbers are cleaned of symbols like '/'
                except in applicationNumber if present. If a field's data is not
                found, use an empty string "" for string fields or an empty
                array [] for array fields. Provide only the JSON object enclosed
                in ```json ... ```.
              </p>
              <div id="firstAnswer" className="ids-quill-editor-container">
                <ReactQuill
                  theme="snow"
                  value={answerJson}
                  onChange={handleChanges1InAnswerJsonQuill}
                  modules={modules}
                  readOnly={generatingAnswer || isFetchingSerpData}
                  placeholder="Gemini's JSON output will appear here..."
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="ids-json-display" style={{ display: "none" }}>
        <h4>PROCESSED & ENRICHED JSON (Data for form population):</h4>
        {jsonData ? (
          <pre>{JSON.stringify(jsonData, null, 2)}</pre>
        ) : (
          <p>
            jsonData is currently null or empty. Click "Auto Populate" to generate.
          </p>
        )}
      </div>

      <HeaderComponent
        applicationNo={applicationNo} setApplicationNo={setApplicationNo}
        filingDate={filingDate} setFilingDate={setFilingDate}
        firstNamedInventor={firstNamedInventor} setFirstNamedInventor={setFirstNamedInventor}
        artUnit={artUnit} setArtUnit={setArtUnit}
        examinerName={examinerName} setExaminerName={setExaminerName}
        attorneyDocketNumber={attorneyDocketNumber} setAttorneyDocketNumber={setAttorneyDocketNumber}
      />
      <PatentTableComponent data={usPatents} setData={setUsPatents} />
      <PublicationTableComponent data={usPublications} setData={setUsPublications} />
      <ForeignPatentTableComponent data={foreignPatents} setData={setForeignPatents} />
      <NonPatentLiteratureComponent data={nonPatentLit} setData={setNonPatentLit} />
      
      <div className="ids-section-card">
        <p>
          ¹ See Kind Codes ... ⁵ Applicant is to place a check mark here if English language translation is attached.
        </p>
      </div>
      <ExaminerSignatureComponent />
      <CertificationStatementComponent certificationOption={certificationOption} setCertificationOption={setCertificationOption} />
      <SignatureComponent
        signature={signature} setSignature={setSignature}
        date={date} setDate={setDate}
        name={name} setName={setName}
        registrationNumber={registrationNumber} setRegistrationNumber={setRegistrationNumber}
      />
      <PrivacyActStatementComponent />
      <div style={{ marginTop: "30px", marginBottom: "50px", textAlign: "center" }}>
        <button
          onClick={handleDownloadIDS}
          disabled={isDownloading || isSaving}
          className="ids-btn btn-stl-4"
        >
          {isDownloading ? "Downloading..." : "Download IDS Form (DOCX)"}
        </button>
      </div>
    </div>
  );
};

export default IDSForm;