import React, { useState, useEffect } from "react";
import axios from "axios";
import { useToast } from "../../../context/ToastContext";
import "./AddMember.css";

// Member Modal Component (Extracted and now part of the reusable AddMember component)
const MemberModal = ({ show, onClose, onAddMembers, currentUserId }) => {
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
      if (!currentUserId) {
        setError("User not identified. Cannot fetch students.");
        return;
      }
      const response = await axios.get("http://localhost:5000/api/department-students", {
        params: { u_id: currentUserId }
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
    <div className="add-member-modal-overlay">
      <div className="add-member-modal-content">
        <h3 style={{ color: '#008CBF', marginBottom: '20px' }}>Add Team Members</h3>
        
        {loading && <p>Loading students...</p>}
        {error && <p style={{ color: 'red' }}>{error}</p>}
        
        {!loading && !error && (
          <>
            <p style={{ marginBottom: '20px', color: '#666' }}>
              Select students from your department to add as team members:
            </p>
            
            <div className="add-member-student-list">
              {departmentStudents.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#999' }}>
                  No other students found in your department.
                </p>
              ) : (
                departmentStudents.map(student => (
                  <div
                    key={student.u_id}
                    className={`add-member-student-item ${selectedMembers.find(m => m.u_id === student.u_id) ? 'selected' : ''}`}
                    onClick={() => handleToggleMember(student)}
                  >
                    <input
                      type="checkbox"
                      readOnly
                      checked={!!selectedMembers.find(m => m.u_id === student.u_id)}
                      style={{ marginRight: '10px' }}
                    />
                    <div>
                      <div style={{ fontWeight: '500' }}>{student.name}</div>
                      <div style={{ fontSize: '14px', color: '#666' }}>{student.email}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <div className="add-member-modal-actions">
              <button onClick={onClose} className="add-member-btn-cancel">
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={selectedMembers.length === 0}
                className="add-member-btn-add"
              >
                Add {selectedMembers.length > 0 ? `(${selectedMembers.length})` : ''}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};


// Main Reusable AddMember Component
const AddMember = ({ mode = "staging", projectId, initialMembers = [], onMembersUpdate, currentUserId }) => {
  const [showModal, setShowModal] = useState(false);
  const { showSuccess, showError } = useToast();

  // Core Logic: If members already exist, render nothing.
  if (initialMembers && initialMembers.length > 0) {
    return null;
  }

  const handleAddMembers = async (selectedMembers) => {
    if (mode === 'direct') {
      if (!projectId) {
        showError("Project ID is missing. Cannot add members.");
        return;
      }
      try {
        // NOTE: This assumes a new backend endpoint exists: PUT /api/project/:projectId/members
        const response = await axios.put(`http://localhost:5000/api/project/${projectId}/members`, {
          members: selectedMembers,
          u_id: currentUserId,
        });

        if (response.data.success) {
          showSuccess(`Added ${selectedMembers.length} team member(s) successfully!`);
          if (onMembersUpdate) {
            onMembersUpdate(response.data.project.members);
          }
        } else {
          showError(response.data.message || "Failed to add members.");
        }
      } catch (error) {
        showError(error.response?.data?.message || "An error occurred while adding members.");
      }
    } else { // Staging mode
      if (onMembersUpdate) {
        onMembersUpdate(selectedMembers);
      }
      showSuccess(`Added ${selectedMembers.length} team member(s) to draft.`);
    }
  };

  return (
    <>
      <button className="add-member-button" onClick={() => setShowModal(true)}>
        <i className="bi bi-people"></i>
        Add Team Members
      </button>

      <MemberModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onAddMembers={handleAddMembers}
        currentUserId={currentUserId}
      />
    </>
  );
};

export default AddMember;