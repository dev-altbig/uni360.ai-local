import "../../assets/css/innoCheck.css";
import React, { useState, useEffect } from "react";
import axios from "axios";
import "../../components/ContentMainProvisio/InvetionDisclosure/uploadPDF.css";
import { useNavigate, useLocation } from "react-router-dom";
import { FaPaperclip, FaLock } from "react-icons/fa";
import { OrbitProgress } from "react-loading-indicators";
import SaveSearchReport from "./SaveSearchReport";
import { useToast } from "../../context/ToastContext";

// Member Modal Component
const MemberModal = ({ show, onClose, onAddMembers }) => {
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [departmentStudents, setDepartmentStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (show) {
      fetchDepartmentStudents();
    }
  }, [show]);

  const fetchDepartmentStudents = async () => {
    setLoading(true);
    setError(null);
    try {
      const userData = localStorage.getItem("user");
      const user = userData ? JSON.parse(userData) : null;
      if (!user) return;

      const response = await axios.get("http://localhost:5000/api/department-students", {
        params: { u_id: user.id }
      });

      if (response.data.success) {
        setDepartmentStudents(response.data.students);
      }
    } catch (error) {
      console.error("Error fetching department students:", error);
      setError("Failed to load department students");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleMember = (student) => {
    setSelectedMembers(prev => {
      const exists = prev.find(m => m.u_id === student.u_id);
      if (exists) {
        return prev.filter(m => m.u_id !== student.u_id);
      } else {
        return [...prev, {
          u_id: student.u_id,
          name: student.name,
          email: student.email
        }];
      }
    });
  };

  const handleSubmit = () => {
    onAddMembers(selectedMembers);
    setSelectedMembers([]);
    onClose();
  };

  if (!show) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '30px',
        maxWidth: '500px',
        width: '90%',
        maxHeight: '80vh',
        overflow: 'auto',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
      }}>
        <h3 style={{ color: '#008CBF', marginBottom: '20px' }}>Add Team Members</h3>
        
        {loading && <p>Loading students...</p>}
        {error && <p style={{ color: 'red' }}>{error}</p>}
        
        {!loading && !error && (
          <>
            <p style={{ marginBottom: '20px', color: '#666' }}>
              Select students from your department to add as team members:
            </p>
            
            <div style={{ maxHeight: '300px', overflowY: 'auto', marginBottom: '20px' }}>
              {departmentStudents.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#999' }}>
                  No other students found in your department
                </p>
              ) : (
                departmentStudents.map(student => (
                  <div
                    key={student.u_id}
                    style={{
                      padding: '12px',
                      border: '1px solid #eee',
                      borderRadius: '8px',
                      marginBottom: '10px',
                      cursor: 'pointer',
                      backgroundColor: selectedMembers.find(m => m.u_id === student.u_id) 
                        ? '#e8f5e9' 
                        : 'white',
                      transition: 'all 0.2s'
                    }}
                    onClick={() => handleToggleMember(student)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        checked={!!selectedMembers.find(m => m.u_id === student.u_id)}
                        onChange={() => {}}
                        style={{ marginRight: '10px' }}
                      />
                      <div>
                        <div style={{ fontWeight: '500' }}>{student.name}</div>
                        <div style={{ fontSize: '14px', color: '#666' }}>{student.email}</div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <div style={{ 
              display: 'flex', 
              justifyContent: 'flex-end', 
              gap: '10px',
              borderTop: '1px solid #eee',
              paddingTop: '20px'
            }}>
              <button
                onClick={onClose}
                style={{
                  padding: '8px 20px',
                  border: '1px solid #ccc',
                  borderRadius: '20px',
                  backgroundColor: 'white',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={selectedMembers.length === 0}
                style={{
                  padding: '8px 20px',
                  border: 'none',
                  borderRadius: '20px',
                  backgroundColor: selectedMembers.length > 0 ? '#008CBF' : '#ccc',
                  color: 'white',
                  cursor: selectedMembers.length > 0 ? 'pointer' : 'not-allowed'
                }}
              >
                Add {selectedMembers.length > 0 && `(${selectedMembers.length})`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// **NEW: Add these components**
const NoveltyScoreDisplay = ({ score, threshold = 50 }) => {
  const getScoreColor = (score) => {
    if (score >= 75) return '#28a745'; // Green
    if (score >= 50) return '#ffc107'; // Yellow
    return '#dc3545'; // Red
  };

  const getScoreStatus = (score) => {
    if (score >= 75) return 'Excellent';
    if (score >= 50) return 'Good';
    return 'Needs Improvement';
  };

  if (score === null || score === undefined) {
    return (
      <div style={{ 
        padding: '15px', 
        borderRadius: '8px', 
        backgroundColor: '#f8f9fa',
        border: '1px solid #dee2e6',
        marginBottom: '20px'
      }}>
        <h6 style={{ margin: 0, color: '#6c757d' }}>Novelty Score: Pending Evaluation</h6>
        <p style={{ margin: '5px 0 0 0', fontSize: '14px', color: '#6c757d' }}>
          Submit your IDF to get a novelty assessment
        </p>
      </div>
    );
  }

  return (
    <div style={{ 
      padding: '15px', 
      borderRadius: '8px', 
      backgroundColor: '#f8f9fa',
      border: `2px solid ${getScoreColor(score)}`,
      marginBottom: '20px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h6 style={{ margin: 0, color: '#333' }}>Novelty Score</h6>
        <div style={{ 
          backgroundColor: getScoreColor(score), 
          color: 'white', 
          padding: '4px 12px', 
          borderRadius: '20px',
          fontWeight: 'bold',
          fontSize: '14px'
        }}>
          {Math.round(score)}%
        </div>
      </div>
      <p style={{ margin: '5px 0 0 0', fontSize: '14px', color: '#666' }}>
        Status: <strong style={{ color: getScoreColor(score) }}>{getScoreStatus(score)}</strong>
        {score < threshold && (
          <span style={{ color: '#dc3545', marginLeft: '10px' }}>
            (Revision Required)
          </span>
        )}
      </p>
    </div>
  );
};

// Update your IDFRevisionInterface component in InnoCheck.jsx

const IDFRevisionInterface = ({ 
  projectId, 
  currentScore, 
  onRevisionSubmit, 
  showSuccess, 
  showError, 
  showInfo, 
  showWarning 
}) => {


  const [revisedContent, setRevisedContent] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [enhancedContent, setEnhancedContent] = useState('');
  const [showEnhanced, setShowEnhanced] = useState(false);

  const getAISuggestions = async () => {
    setLoading(true);
    try {
      const response = await axios.post('http://localhost:5000/api/idf/ai-suggestions', {
        project_id: projectId,
        current_content: localStorage.getItem('pdfText') || '',
        novelty_score: currentScore
      });
      
      if (response.data.success) {
        setAiSuggestions(response.data.suggestions);
        setShowSuggestions(true);
        
        const suggestions = response.data.suggestions;
        const enhancedMatch = suggestions.match(/\*\*ENHANCED IDF CONTENT SUGGESTION:\*\*([\s\S]*?)(?:\*\*|$)/);
        if (enhancedMatch) {
          setEnhancedContent(enhancedMatch[1].trim());
          setShowEnhanced(true);
        }
      }
    } catch (error) {
      console.error('Error getting AI suggestions:', error);
      // Use showError instead of alert
      showError('Failed to get AI suggestions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const applyAISuggestions = async () => {
    setLoading(true);
    try {
      const userData = JSON.parse(localStorage.getItem('user'));

      if (!enhancedContent) {
        showError("Enhanced content is not available. Please generate AI suggestions first.");
        setLoading(false);
        return;
      }

      const response = await axios.post('http://localhost:5000/api/idf/apply-ai-suggestions', {
        project_id: projectId,
        u_id: userData.id,
        enhanced_content: enhancedContent
      });

      if (response.data.success) {
        localStorage.setItem('pdfText', response.data.enhanced_content);
        localStorage.setItem('pdf_Text', response.data.enhanced_content);
        
        showSuccess('AI suggestions applied successfully! Your IDF has been updated.');
        onRevisionSubmit(response.data.version_number);
        
        setRevisedContent('');
        setAiSuggestions('');
        setShowSuggestions(false);
        setEnhancedContent('');
        setShowEnhanced(false);
      }
    } catch (error) {
      console.error('Error applying AI suggestions:', error);
      showError(error.response?.data?.error || 'Failed to apply AI suggestions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualRevisionSubmit = async () => {
    if (!revisedContent.trim()) {
      // Use showError instead of alert
      showError('Please enter your revised IDF content');
      return;
    }

    setLoading(true);
    try {
      const userData = JSON.parse(localStorage.getItem('user'));
      const response = await axios.post('http://localhost:5000/api/idf/revise', {
        project_id: projectId,
        u_id: userData.id,
        revised_content: revisedContent
      });

      if (response.data.success) {
        localStorage.setItem('pdfText', revisedContent);
        localStorage.setItem('pdf_Text', revisedContent);
        
        showSuccess('IDF revision submitted successfully!');
        onRevisionSubmit(response.data.version_number);
        setRevisedContent('');
        setShowSuggestions(false);
      }
    } catch (error) {
      console.error('Error submitting revision:', error);
      // Use showError instead of alert
      showError('Failed to submit revision. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // The JSX for this component remains the same
  return (
    <div style={{ 
      backgroundColor: '#fff3cd', 
      border: '1px solid #ffeaa7', 
      borderRadius: '8px', 
      padding: '20px',
      marginBottom: '20px'
    }}>
      <h6 style={{ color: '#856404', marginBottom: '15px' }}>
        IDF Revision Required (Score: {Math.round(currentScore)}%)
      </h6>
      
      <p style={{ color: '#856404', fontSize: '14px', marginBottom: '15px' }}>
        Your IDF needs improvement to access InnoCheck. Choose between AI assistance or manual revision.
      </p>

      {/* AI Suggestions Section */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ marginBottom: '15px' }}>
          <button
            onClick={getAISuggestions}
            disabled={loading}
            style={{
              padding: '8px 16px',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              marginRight: '10px'
            }}
          >
            {loading ? 'Getting Suggestions...' : 'Get AI Suggestions'}
          </button>
          
          {showEnhanced && (
            <button
              onClick={applyAISuggestions}
              disabled={loading}
              style={{
                padding: '8px 16px',
                backgroundColor: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              {loading ? 'Applying...' : 'Apply AI Suggestions Automatically'}
            </button>
          )}
        </div>

        {showSuggestions && aiSuggestions && (
          <div style={{ 
            backgroundColor: '#e7f3ff', 
            padding: '15px', 
            borderRadius: '4px',
            marginBottom: '15px'
          }}>
            <h6 style={{ color: '#0056b3', marginBottom: '10px' }}>AI Suggestions:</h6>
            <div style={{ 
              whiteSpace: 'pre-wrap', 
              fontSize: '14px', 
              color: '#0056b3',
              maxHeight: '300px',
              overflowY: 'auto',
              border: '1px solid #b3d7ff',
              padding: '10px',
              borderRadius: '4px',
              backgroundColor: 'white'
            }}>
              {aiSuggestions}
            </div>
          </div>
        )}
      </div>

      {/* Manual Revision Section */}
      <div style={{ borderTop: '1px solid #ffd700', paddingTop: '15px' }}>
        <h6 style={{ color: '#856404', marginBottom: '10px' }}>
          Or Revise Manually:
        </h6>
        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: '#856404' }}>
            Revised IDF Content:
          </label>
          <textarea
            value={revisedContent}
            onChange={(e) => setRevisedContent(e.target.value)}
            placeholder="Enter your improved invention disclosure here..."
            style={{
              width: '100%',
              height: '200px',
              padding: '10px',
              border: '1px solid #ccc',
              borderRadius: '4px',
              fontSize: '14px'
            }}
          />
        </div>

        <div style={{ marginTop: '15px' }}>
          <button
            onClick={handleManualRevisionSubmit}
            disabled={loading || !revisedContent.trim()}
            style={{
              padding: '10px 20px',
              backgroundColor: '#28a745',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            {loading ? 'Submitting...' : 'Submit Manual Revision'}
          </button>
        </div>
      </div>
    </div>
  );
};


const InnoCheck = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showSuccess, showError, showInfo, showWarning } = useToast();

  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [selectedButtons, setSelectedButtons] = useState([]); // For innoCheck and idsPro
  const [provisionalSelectedButtons, setProvisionalSelectedButtons] = useState([]); // For provisional
  const [draftMasterSelectedButtons, setDraftMasterSelectedButtons] = useState([]); // For draftmaster
  const [user, setUser] = useState(null);
  const [reportGenerated, setReportGenerated] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [projectMembers, setProjectMembers] = useState([]);
  const [noveltyScore, setNoveltyScore] = useState(null);
  const [idfStatus, setIdfStatus] = useState('pending_evaluation');
  const [canAccessInnoCheck, setCanAccessInnoCheck] = useState(false);
  const [currentIDFVersion, setCurrentIDFVersion] = useState(1);
  const [showRevisionInterface, setShowRevisionInterface] = useState(false);
  // Define frozen options for InnoCheck and idsPro
  const frozenOptions = [
    "Key Features",
    "Listing Of Results + Result Matrix vs Key Features + Relevant Excerpts",
  ];

  const innoCheckButtonValues = [
    "Summary Of Invention",
    "Key Features",
    "Problem Statement",
    "Solution Statement",
    "Novelty Statement",
    "Advantages Of Invention",
    "Industrial Applicability",
    "Inovators In The Field",
    "Listing Of Results + Result Matrix vs Key Features + Relevant Excerpts",
  ];

  const provisionalButtonValues = [
    "Title Of Invention",
    "Background of the Invention",
    "Summary of Invention",
    "Fields of the Invention",
    "Detailed Description",
    "Advantages Of The Invention",
  ];

  const draftMasterButtonValues = [
    "Title Of Invention",
    "Background of Invention",
    "Summary of Invention",
    "Fields of the Invention",
    "Brief Description",
    "Detailed Description",
    "Claims",
    "Abstract",
    "Flowcharts",
    "Sequence Diagram",
    "Block Diagram",
  ];

  // Check if all non-frozen options are selected
  const areAllSelected = (selectedOptions, allOptions, frozenOpts = []) => {
    const selectableOptions = allOptions.filter((opt) => !frozenOpts.includes(opt));
    return selectableOptions.every((opt) => selectedOptions.includes(opt));
  };

  // Handle Select All functionality
  const handleSelectAll = (setStateFn, allOptions, currentSelected, frozenOpts = []) => {
    if (areAllSelected(currentSelected, allOptions, frozenOpts)) {
      // Deselect all non-frozen options
      setStateFn(currentSelected.filter((opt) => frozenOpts.includes(opt)));
    } else {
      // Select all options
      setStateFn([...new Set([...currentSelected.filter((opt) => frozenOpts.includes(opt)), ...allOptions])]);
    }
  };

   const checkIDFStatus = async (projectId) => {
    try {
      const userData = JSON.parse(localStorage.getItem('user'));
      const response = await axios.get(`http://localhost:5000/api/idf-versions/${projectId}`, {
        params: { u_id: userData.id }
      });

      if (response.data.success) {
        const { current_status, can_access_innocheck, versions } = response.data;
        setIdfStatus(current_status);
        setCanAccessInnoCheck(can_access_innocheck);
        
        // Get novelty score from latest InnoCheck if available
        if (versions.length > 0) {
          setCurrentIDFVersion(versions[0].version_number);
          // Try to get novelty score
          const innocheckResponse = await axios.get('http://localhost:5000/api/getInnocheck', {
            params: { project_id: projectId }
          });
          
          if (innocheckResponse.data && innocheckResponse.data.length > 0) {
            const innocheckData = innocheckResponse.data[0];
            if (innocheckData.analyze_invention_data?.noveltyScore) {
              setNoveltyScore(innocheckData.analyze_invention_data.noveltyScore);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error checking IDF status:', error);
    }
  };




  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) {
      navigate("/");
      return;
    }

    let parsedUser;
    try {
      parsedUser = JSON.parse(userData);
    } catch (e) {
      console.error("Error parsing user data from localStorage", e);
      parsedUser = null;
    }

    setUser(parsedUser);

    const storedPdfText = localStorage.getItem("pdfText");
    const storedProjectId = localStorage.getItem("project_id");

    if (storedPdfText) {
      setTextInput(storedPdfText);
      setFileName("Text from IDF Form");
    }

    if (storedProjectId && storedPdfText) {
      setReportGenerated(true);
      checkIDFStatus(storedProjectId);
    }

    // Get current mode
    const queryParams = new URLSearchParams(location.search);
    const qParam = queryParams.get("q");
    const currentMode = qParam ? qParam.toLowerCase() : "innocheck";

    // Initialize based on current mode
    if (currentMode === "provisional") {
      // For provisional, select all options
      setProvisionalSelectedButtons([...provisionalButtonValues]);
    } else if (currentMode === "draftmaster") {
      // For draftmaster, select all options
      setDraftMasterSelectedButtons([...draftMasterButtonValues]);
    } else {
      // For InnoCheck or idsPro (default case when no q param or q=innocheck)
      const storedSelectedButtons = localStorage.getItem("selectedButtons");
      let initialSelectedButtons = storedSelectedButtons ? JSON.parse(storedSelectedButtons) : [];
      
      // Filter to only include valid InnoCheck options
      initialSelectedButtons = initialSelectedButtons.filter(btn => innoCheckButtonValues.includes(btn));
      
      // Ensure frozen options are always included
      frozenOptions.forEach((option) => {
        if (!initialSelectedButtons.includes(option)) {
          initialSelectedButtons.push(option);
        }
      });
      
      setSelectedButtons(initialSelectedButtons);
    }
  }, [navigate, location.search]);

  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const qParam = queryParams.get("q");
    const currentMode = qParam ? qParam.toLowerCase() : "innocheck";
    
    // Only save selectedButtons for InnoCheck mode
    if (currentMode === "innocheck" || !qParam) {
      localStorage.setItem("selectedButtons", JSON.stringify(selectedButtons));
    }
  }, [selectedButtons, location.search]);

  const handleButtonClickNew = (value, setStateFn) => {
    const queryParams = new URLSearchParams(location.search);
    const qValue = queryParams.get("q");
    const isInnoCheckOrIdsPro = !qValue || qValue.toLowerCase() === "innocheck" || qValue.toLowerCase() === "idspro";
    const isOptionFrozen = isInnoCheckOrIdsPro && frozenOptions.includes(value);
    
    // Prevent deselection for provisional and draftmaster
    const isProvisionalOrDraftmaster = qValue && (qValue.toLowerCase() === "provisional" || qValue.toLowerCase() === "draftmaster");

    if (isOptionFrozen || isProvisionalOrDraftmaster) {
      setStateFn((prev) => {
        if (!prev.includes(value)) {
          return [...prev, value];
        }
        return prev; // Don't allow deselection
      });
      return;
    }

    setStateFn((prevSelected) => prevSelected.includes(value) ? prevSelected.filter((button) => button !== value) : [...prevSelected, value]);
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setFileName(selectedFile.name);
      console.log("File selected:", selectedFile.name);
    }
  };

  const handleTextChange = (e) => {
    setTextInput(e.target.value);
  };

  const handleUpload = async (file = null, textContent = "", keywords) => {
    const userData = localStorage.getItem("user");
    const user = userData ? JSON.parse(userData) : null;
    const u_id = user ? Number(user.id) : null;
    const storedProjectId = localStorage.getItem("project_id");
    const storedPdfText = localStorage.getItem("pdfText");
    const queryParams = new URLSearchParams(location.search);
    const qValue = queryParams.get("q")?.toLowerCase();

    if (!u_id) {
      showError("User not found. Please log in again.");
      return;
    }

    // Extract department and role from user data
    const department = user?.department;
    const role = user?.role || 'student';

    if (!department || !department.dep_id || !department.dep_name) {
      showError("Department information missing. Please log in again.");
      return;
    }

    if (!file && !textContent && storedProjectId && storedPdfText) {
      textContent = storedPdfText;
    }

    if (!file && !textContent) {
      showError("Please provide either a file or text input.");
      return;
    }

    if (!file && textInput.length <= 50 && qValue !== "idspro" && qValue !== "quickforms") {
      showWarning("More Description Of Invention Needed.");
      return;
    }

    // Skip keyword validation for idspro and quickforms
    if (qValue !== "idspro" && qValue !== "quickforms" && keywords.length === 0) {
      showError("Please select at least one keyword before generating the report.");
      return;
    }

    setLoading(true);

    const formData = new FormData();
    if (file) formData.append("file", file);
    if (textContent) formData.append("text", textContent);
    formData.append("u_id", u_id);
    formData.append("keywords", JSON.stringify(keywords));
    
    // Add department, role, and members to formData
    formData.append("department", JSON.stringify(department));
    formData.append("role", role);
    formData.append("members", JSON.stringify(projectMembers)); // Add members
    
    if (storedProjectId) formData.append("project_id", storedProjectId);

    try {
      console.log("Sending request to /upload with FormData:", formData);
      const response = await axios.post("http://localhost:5000/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      console.log("Response:", response.data);

      if (response.data.project_id) {
        const projectId = storedProjectId || response.data.project_id;
        showSuccess(`Project initiated successfully! Project ID: ${projectId}`);
        localStorage.setItem("project_id", projectId);
        localStorage.setItem("selectedProject", projectId);
        localStorage.setItem("pdfText", response.data.text || textContent);
        localStorage.setItem("pdf_Text", response.data.text || textContent);
        setReportGenerated(true);

        let navigateTo;
        switch (qValue) {
          case "innocheck":
            navigateTo = "/innoCheckNext";
            break;
          case "provisional":
            navigateTo = "/ProvisioDraft";
            break;
          case "draftmaster":
            navigateTo = "/DraftMaster";
            break;
          case "idspro":
            navigateTo = "/idsPro";
            break;
          case "quickforms":
            navigateTo = "/quickForms";
            break;
          default:
            navigateTo = "/innoCheckNext";
        }
        navigate(navigateTo);
      } else {
        showError("Failed to process project. Please try again.");
      }
    } catch (error) {
      console.error("Full error object:", error);
      showError(`Error: ${error.response?.data?.error || error.message || "Unknown error"}`);
    } finally {
      setLoading(false);
    }
  };

  // Check project status
  const checkProjectStatus = async (projectId, userId) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/project/${projectId}/status`, {
        params: { u_id: userId }
      });
      return response.data.data;
    } catch (error) {
      console.error("Error checking project status:", error);
      return null;
    }
  };

  // Handle Generate Search Report
  const handleGenerateSearchReport = async () => {
    const queryParams = new URLSearchParams(location.search);
    const qValue = queryParams.get("q")?.toLowerCase();
    


    if (!qValue || qValue === 'innocheck') {
      const projectId = localStorage.getItem('project_id');
      if (projectId && noveltyScore !== null && noveltyScore < 50) {
        setShowRevisionInterface(true);
        return;
      }
    }


    // For modules other than InnoCheck, check approval status
    if (qValue && qValue !== "innocheck" && localStorage.getItem("project_id")) {
      const projectId = localStorage.getItem("project_id");
      const userData = JSON.parse(localStorage.getItem("user") || "{}");
      const projectStatus = await checkProjectStatus(projectId, userData.id);
      
      if (!projectStatus) {
        showError("Unable to verify project status. Please try again.");
        return;
      }
      
      if (projectStatus.status !== 'approved') {
        if (projectStatus.status === 'pending') {
          showError("This project is awaiting professor approval. You can only access InnoCheck at this time.");
          showInfo("Please wait for your professor to review and approve your InnoCheck report before accessing other modules.");
        } else if (projectStatus.status === 'declined') {
          showError(`This project was declined by your professor. Reason: ${projectStatus.declineReason}`);
          showInfo("You can only access InnoCheck for this project. Please create a new project if needed.");
        }
        return;
      }
    }
    
    // Continue with existing logic
    let keywords = [];
    if (qValue === "provisional") {
      keywords = provisionalSelectedButtons;
    } else if (qValue === "draftmaster") {
      keywords = draftMasterSelectedButtons;
    } else if (qValue === "idspro" || qValue === "quickforms") {
      keywords = [];
    } else {
      keywords = selectedButtons;
    }
    handleUpload(file, textInput, keywords);
  };

  const queryParams = new URLSearchParams(location.search);
  const qValue = queryParams.get("q");
  let headingParam = "InnoCheck";
  let description = "Conduct a comprehensive search to assess invention's uniqueness.";

  if (qValue) {
    switch (qValue.toLowerCase()) {
      case "innocheck":
        headingParam = "Search Report";
        description = "Conduct a comprehensive search to assess invention's uniqueness.";
        break;
      case "provisional":
        headingParam = "Provisional Draft";
        description = "Generate a comprehensive provisional patent specification.";
        break;
      case "draftmaster":
        headingParam = "Non-provisional Draft";
        description = "Generate a detailed non-provisional patent application with description and claims.";
        break;
      case "idspro":
        headingParam = "IDS Pro";
        description = "Generate a comprehensive IDS Form with ino360";
        break;
      case "quickforms":
        headingParam = "QuickForms";
        description = "Generate a comprehensive patent application form.";
        break;
      default:
        headingParam = qValue;
        break;
    }
  }

  const isInnoCheckOrIdsProOrQuickForms = !qValue  || qValue.toLowerCase() === "idspro" || qValue.toLowerCase() === "quickforms";
 const handleRevisionSubmit = (newVersionNumber) => {
    setCurrentIDFVersion(newVersionNumber);
    setShowRevisionInterface(false);
    setNoveltyScore(null); // Reset score, will be recalculated

     // Update the text input with new content
    const updatedText = localStorage.getItem('pdfText');
    if (updatedText) {
      setTextInput(updatedText);
    }
    showSuccess('IDF revision submitted! You can now generate InnoCheck to get a new novelty score.');
  };
  return (
    <div className="container-fluid new-padd">
      <p style={{ fontSize: "16px" }}>
        <b>{headingParam}</b> - {description}
      </p>

      {/* **NEW: Add novelty score display for InnoCheck mode** */}
      {(!qValue || qValue.toLowerCase() === "innocheck") && (
        <NoveltyScoreDisplay score={noveltyScore} threshold={50} />
      )}


      {/* **NEW: Add revision interface when needed** */}
      {showRevisionInterface && noveltyScore < 50 && (
        <IDFRevisionInterface 
          projectId={localStorage.getItem('project_id')}
          currentScore={noveltyScore}
          onRevisionSubmit={handleRevisionSubmit}
          showSuccess={showSuccess}
          showError={showError}
          showInfo={showInfo}
          showWarning={showWarning}
        />
      )}


      <div className="row">
        <div className={isInnoCheckOrIdsProOrQuickForms ? "col-6" : "col-lg-6 col-md-7 col-sm-12 mar-bott-res"}>
          <div className="main-content">
            <div className="cont-nit">
              <div className="container new-cont-res" style={{ padding: "40px 10px 30px 10px" }}>
                <textarea
                  className="p-3 w-100 textarea-stl"
                  rows="10"
                  cols="50"
                  placeholder="Please enter the details of your disclosure."
                  value={textInput}
                  onChange={handleTextChange}
                  disabled={showRevisionInterface}
                ></textarea>
              </div>
              
              {/* Add Team Members Button */}
              {(!qValue || qValue.toLowerCase() === "innocheck") && (
                <div style={{ padding: "10px 20px", display: "flex", alignItems: "center", gap: "10px" }}>
                  <button
                    onClick={() => setShowMemberModal(true)}
                    style={{
                      padding: "8px 16px",
                      border: "1px solid #008CBF",
                      borderRadius: "20px",
                      backgroundColor: "white",
                      color: "#008CBF",
                      cursor: "pointer",
                      fontSize: "14px",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px"
                    }}
                  >
                    <i className="bi bi-people"></i>
                    Add Team Members {projectMembers.length > 0 && `(${projectMembers.length})`}
                  </button>
                  
                  {projectMembers.length > 0 && (
                    <div style={{ fontSize: "14px", color: "#666" }}>
                      {projectMembers.map(m => m.name).join(", ")}
                    </div>
                  )}
                </div>
              )}
              
              <div
                id="UploadPDF"
                style={{
                  padding: "10px 20px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div className="left paper-pin-res">
                  <input
                    type="file"
                    accept=".pdf, .docx"
                    id="fileUpload"
                    style={{ display: "none" }}
                    onChange={handleFileChange}
                    disabled={showRevisionInterface}
                  />
                  <label htmlFor="fileUpload" style={{ cursor: "pointer" }}>
                    <FaPaperclip size={30} color="rgb(5 142 192)" style={{ transform: "rotate(-45deg)" }} />
                  </label>
                  {loading && (
                    <OrbitProgress
                      variant="spokes"
                      color="#32cd32"
                      size="small"
                      text="Processing..."
                      textColor="#bfa7a7"
                    />
                  )}
                  {fileName && (
                    <span style={{ color: "#333", fontSize: "14px", marginLeft: "10px" }}>
                      {fileName}
                    </span>
                  )}
                </div>
                <div className="right">
                  <button
                    className="btn-stl-4 w-auto h-auto"
                    onClick={handleGenerateSearchReport}
                    disabled={loading}
                    style={{
                      backgroundColor: (noveltyScore !== null && noveltyScore < 50 && (!qValue || qValue === 'innocheck')) 
                        ? '#dc3545' 
                        : undefined
                    }}
                  >
                     {(noveltyScore !== null && noveltyScore < 50 && (!qValue || qValue === 'innocheck')) 
                      ? 'Revise IDF First' 
                      : `Generate ${headingParam} →`
                    }
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Render sidebar only for non-idspro and non-quickforms modes */}
        {(!qValue || (qValue.toLowerCase() !== "idspro" && qValue.toLowerCase() !== "quickforms")) && (
          <div className="col-lg-6 col-md-5 col-sm-12">
            {/* InnoCheck content selection */}
            {(!qValue || qValue.toLowerCase() === "innocheck") && (
              <div>
                <div className="header-with-select-all">
                  <h6 style={{ color: "#008CBF", margin: 0 }}>1 - Select contents of the {headingParam}</h6>
                  <div
                    className="select-all-container"
                    onClick={() => handleSelectAll(setSelectedButtons, innoCheckButtonValues, selectedButtons, frozenOptions)}
                  >
                    <div
                      className="select-all-checkbox"
                      style={{
                        backgroundColor: areAllSelected(selectedButtons, innoCheckButtonValues, frozenOptions) ? "#008CBF" : "white",
                      }}
                    >
                      {areAllSelected(selectedButtons, innoCheckButtonValues, frozenOptions) && (
                        <span style={{ color: "white", fontSize: "10px" }}>✓</span>
                      )}
                    </div>
                    <span className="select-all-label">
                      {areAllSelected(selectedButtons, innoCheckButtonValues, frozenOptions) ? "Deselect All" : "Select All"}
                    </span>
                  </div>
                </div>
                <div>
                  {innoCheckButtonValues.map((value) => {
                    const isOptionFrozen = frozenOptions.includes(value);
                    return (
                      <div key={value} className={`innoCheck-btn-res ${isOptionFrozen ? "frozen-option" : ""}`} style={{ display: "inline-block", margin: "5px" }}>
                        <button
                          onClick={() => handleButtonClickNew(value, setSelectedButtons)}
                          className="btn-stl-3 w-auto"
                          style={{
                            border: selectedButtons.includes(value) ? "2px solid green" : "2px solid gray",
                            background: selectedButtons.includes(value)
                              ? "linear-gradient(90deg, rgba(204, 253, 216, 1) 0%, rgba(177, 220, 236, 1) 35%, rgba(152, 190, 252, 1) 100%)"
                              : "#fff",
                            padding: "5px",
                            cursor: isOptionFrozen ? "default" : "pointer",
                            position: "relative",
                          }}
                        >
                          {value}
                          {isOptionFrozen && (
                            <span className="frozen-indicator" title="Required option">
                              <FaLock size={8} />
                            </span>
                          )}
                          {selectedButtons.includes(value) && !isOptionFrozen && (
                            <span
                              onClick={(e) => {
                                e.stopPropagation();
                                handleButtonClickNew(value, setSelectedButtons);
                              }}
                              style={{
                                position: "absolute",
                                top: "-8px",
                                right: "-8px",
                                cursor: "pointer",
                                color: "#008CBF",
                                backgroundColor: "white",
                                borderRadius: "50%",
                                width: "16px",
                                height: "16px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "12px",
                                lineHeight: "1",
                                border: "1.5px solid #008CBF",
                                boxShadow: "0 1px 2px rgba(0,0,0,0.1)",
                              }}
                            >
                              ×
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
                <h6 className="mt-5" style={{ color: "#008CBF" }}>2 - Select the next action (Available after project creation)</h6>
                <SaveSearchReport />
              </div>
            )}

            {/* Provisional Draft content selection */}
            {qValue === "provisional" && (
              <div>
                <div className="header-with-select-all">
                  <h6 style={{ color: "#008CBF", margin: 0 }}>1 - Select contents of the Provisional Draft</h6>
                </div>
                <div>
                  {provisionalButtonValues.map((value) => (
                    <div key={value} style={{ display: "inline-block", margin: "5px" }}>
                      <button
                        onClick={() => handleButtonClickNew(value, setProvisionalSelectedButtons)}
                        className="btn-stl-3 w-auto"
                        style={{
                          border: provisionalSelectedButtons.includes(value) ? "2px solid green" : "2px solid gray",
                          background: provisionalSelectedButtons.includes(value)
                            ? "linear-gradient(90deg, rgba(204, 253, 216, 1) 0%, rgba(177, 220, 236, 1) 35%, rgba(152, 190, 252, 1) 100%)"
                            : "#fff",
                          padding: "5px",
                          cursor: "default",
                          position: "relative",
                        }}
                      >
                        {value}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Non-Provisional Draft content selection */}
            {qValue === "draftmaster" && (
              <div>
                <div className="header-with-select-all">
                  <h6 style={{ color: "#008CBF", margin: 0 }}>1 - Select contents of the Non-Provisional Draft</h6>
                </div>
                <div>
                  {draftMasterButtonValues.map((value) => (
                    <div key={value} style={{ display: "inline-block", margin: "5px" }}>
                      <button
                        onClick={() => handleButtonClickNew(value, setDraftMasterSelectedButtons)}
                        className="btn-stl-3 w-auto"
                        style={{
                          border: draftMasterSelectedButtons.includes(value) ? "2px solid green" : "2px solid gray",
                          background: draftMasterSelectedButtons.includes(value)
                            ? "linear-gradient(90deg, rgba(204, 253, 216, 1) 0%, rgba(177, 220, 236, 1) 35%, rgba(152, 190, 252, 1) 100%)"
                            : "#fff",
                          padding: "5px",
                          cursor: "default",
                          position: "relative",
                        }}
                      >
                        {value}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Member Modal */}
      <MemberModal 
        show={showMemberModal}
        onClose={() => setShowMemberModal(false)}
        onAddMembers={(members) => {
          setProjectMembers(members);
          showSuccess(`Added ${members.length} team member(s)`);
        }}
      />
    </div>
  );
};

export default InnoCheck;