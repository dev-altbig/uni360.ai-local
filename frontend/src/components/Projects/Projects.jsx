import React, { useState, useEffect, useCallback } from "react";
import styled from "styled-components";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Navbar from "../HomePage2/NavbarTwo";

// --- Styled Components (No changes needed) ---
const Container = styled.div`
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
`;
const Header = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 30px;
  h1 {
    color: #333;
    margin: 0;
    margin-right: 10px;
    font-size: 1.8em;
  }
`;
const StatusBadge = styled.div`
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  background-color: ${props => {
    switch(props.status) {
      case 'approved': return '#e8f5e9';
      case 'declined': return '#ffebee';
      case 'pending': return '#fff3e0';
      default: return '#f5f5f5';
    }
  }};
  color: ${props => {
    switch(props.status) {
      case 'approved': return '#2e7d32';
      case 'declined': return '#c62828';
      case 'pending': return '#e65100';
      default: return '#666';
    }
  }};
`;
const ProjectInfoRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 4px;
`;
const ProjectRow = styled.div`
  display: grid;
  grid-template-columns: 40px minmax(300px, 2.5fr) 110px repeat(5, minmax(110px, 1fr));
  align-items: center;
  gap: 15px;
  padding: 15px 10px;
  border-bottom: 1px solid #eee;
  cursor: pointer;
  transition: background-color 0.15s ease-in-out;
  &:hover { background-color: #f8f9fa; }
  &.header-row {
    border-bottom: 2px solid #ccc;
    font-weight: bold;
    color: #333;
    background-color: #f8f9fa;
    cursor: default;
    &:hover { background-color: #f8f9fa; }
  }
`;
const CategoryHeader = styled.div`
  padding: 15px 20px;
  background-color: #f8f9fa;
  border-bottom: 2px solid #008CBF;
  margin-top: 20px;
  margin-bottom: 10px;
  h3 { margin: 0; color: #008CBF; font-size: 1.2em; }
`;
const TableWrapper = styled.div`
  width: 100%;
  overflow-x: auto;
  border: 1px solid #eee;
  border-radius: 8px;
  margin-top: 10px;
`;
const ProjectList = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 1000px;
  padding: 10px;
`;
const ProjectTitleDisplay = styled.div`
  font-weight: 500;
  color: #555;
  font-size: 0.9em;
  margin-top: 3px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;
const Step = styled.div`
  text-align: center;
  color: ${(props) => (props.isAccessible ? "#1976d2" : "#999")};
  font-size: 0.9em;
  position: relative;
  padding: 6px 5px;
  border-radius: 15px;
  font-weight: ${(props) => (props.isAccessible ? "600" : "normal")};
  background: ${(props) => (props.isAccessible ? "#e3f2fd" : "transparent")};
  opacity: ${(props) => (props.isDisabled ? 0.5 : 1)};
  cursor: ${(props) => (props.isDisabled ? "not-allowed" : "pointer")};
`;
const InitiationDate = styled.div`
  border-radius: 15px;
  padding: 5px 10px;
  font-size: 12px;
  text-align: center;
  white-space: nowrap;
`;
const ProjectId = styled.div`
  color: #2196f3;
  font-weight: bold;
`;
const ProjectIdentifier = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  overflow: hidden;
`;
const Button = styled.button`
  border-radius: 20px;
  border: 1px solid #008cbf;
  background: white;
  color: #008cbf;
  cursor: pointer;
  padding: 8px 18px;
  font-weight: 500;
  &:hover { background: #e0f7fa; }
`;
const NoProjects = styled.div`
  text-align: center;
  padding: 40px 20px;
  color: #777;
  border: 1px dashed #ccc;
  border-radius: 8px;
  margin-top: 20px;
`;
const LoadingMessage = styled.div`
  text-align: center; padding: 40px; color: #555;
`;
const ErrorMessage = styled.div`
  color: red; background-color: #ffebee; border: 1px solid #e57373; padding: 15px; border-radius: 4px; text-align: center;
`;

// --- Main Projects Component ---
export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const navigate = useNavigate();
  const steps = ["InnoCheck", "ProvisioDraft", "DraftMaster", "IDSPro", "QuickForms"];

  const user = JSON.parse(localStorage.getItem("user") || '{}');
  const userId = user?.id;
  const userRole = user?.role;
  const isProfessor = userRole === 'professor';

  // Fetch Projects List based on user role
  useEffect(() => {
    if (!userId) {
      setError("User not logged in.");
      setLoading(false);
      return;
    }

    const fetchProjects = async () => {
      setLoading(true);
      setError(null);
      try {
        let response;
        if (isProfessor) {
          response = await axios.get(`http://localhost:5000/api/professor/approved-projects?professorId=${userId}`);
        } else {
          response = await axios.get(`http://localhost:5000/inventions?u_id=${userId}`);
        }
        
        const projectsData = isProfessor ? response.data.data : response.data;

        if (Array.isArray(projectsData)) {
          setProjects(projectsData);
        } else {
          throw new Error("Received invalid data format from the server.");
        }
      } catch (err) {
        console.error("Error fetching projects:", err);
        const errorMessage = err.response?.data?.message || err.message || "Could not fetch projects.";
        setError(errorMessage);
        setProjects([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, [userId, isProfessor]);
  
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const options = { year: "numeric", month: "short", day: "numeric" };
    return new Intl.DateTimeFormat("en-US", options).format(new Date(dateString));
  };

  const handleProjectNavigation = useCallback(async (project, requestedModule = null) => {
    // For professors, the target module is always what they click.
    // For students, it falls back to last worked.
    const targetModule = requestedModule || project.lastWorkedModule || "InnoCheck";
    let targetPath = "/innoCheckNext";

    switch (targetModule) {
        case "ProvisioDraft": targetPath = "/provisiodraft"; break;
        case "DraftMaster": targetPath = "/draftmaster"; break;
        case "IDSPro": targetPath = "/idspro"; break;
        case "QuickForms": targetPath = "/quickforms"; break;
    }

    setLoading(true);
    // Clear old project data from localStorage before navigating
    Object.keys(localStorage).forEach(key => {
      if (!['user', 'activeTabs'].includes(key)) {
        localStorage.removeItem(key);
      }
    });

    localStorage.setItem("selectedProject", project.project_id);
    localStorage.setItem("project_id", project.project_id);
    localStorage.setItem("projectData", JSON.stringify(project));
    if(project.pdf_text) localStorage.setItem("pdfText", project.pdf_text);

    navigate(targetPath);
  }, [navigate]);

  const renderProjectRows = (projectList, isProfessorView = false) => {
    if (projectList.length === 0) {
      const message = isProfessorView 
        ? "You have not approved any projects yet." 
        : "You are not associated with any projects yet.";
      return <NoProjects>{message}</NoProjects>;
    }

    return (
      <TableWrapper>
        <ProjectList>
          <ProjectRow className="header-row">
            <div>#</div><div>Project</div><div>{isProfessorView ? 'Approved' : 'Created'}</div>
            {steps.map((step) => <div key={step} style={{ textAlign: "center" }}>{step}</div>)}
          </ProjectRow>
          {projectList.map((project, index) => (
            <ProjectRow key={project._id || project.project_id} onClick={() => handleProjectNavigation(project)}>
              <div style={{ textAlign: "center", color: "#777" }}>{index + 1}</div>
              <ProjectIdentifier>
                <ProjectInfoRow>
                  <ProjectId>ID: {project.project_id}</ProjectId>
                  <StatusBadge status={project.status}>{project.status}</StatusBadge>
                </ProjectInfoRow>
                <ProjectTitleDisplay>{project.project_title || "Untitled Project"}</ProjectTitleDisplay>
                {/* Show student name for professors */}
                {isProfessorView && <div style={{fontSize: '12px', color: '#555', marginTop: '4px'}}>Student: {project.studentName}</div>}
              </ProjectIdentifier>
              <InitiationDate>{formatDate(isProfessorView ? project.approvedAt : project.createdAt)}</InitiationDate>
              {steps.map((step) => (
                <Step 
                    key={`${project.project_id}-${step}`} 
                    // For professors, all modules are accessible on approved projects.
                    // For students, it depends on their project status.
                    isAccessible={isProfessorView || (project.allowedModules || ['innocheck']).includes(step.toLowerCase())}
                    isDisabled={!isProfessorView && !(project.allowedModules || ['innocheck']).includes(step.toLowerCase())}
                    onClick={(e) => { 
                        e.stopPropagation(); 
                        if (isProfessorView || (project.allowedModules || ['innocheck']).includes(step.toLowerCase())) {
                            handleProjectNavigation(project, step);
                        }
                    }}
                >
                  {step}
                </Step>
              ))}
            </ProjectRow>
          ))}
        </ProjectList>
      </TableWrapper>
    );
  };

  // Determine which list of projects to render based on role
  const projectsToDisplay = isProfessor ? projects : projects.filter(p => p.category === 'owned' || p.category === 'member');
  
  return (
    <>
      <Navbar />
      <Container style={{ marginTop: "100px" }}>
        <Header>
            <h1>{isProfessor ? "Approved Student Projects" : "My Projects"}</h1>
        </Header>
        
        {loading && <LoadingMessage>Loading Projects...</LoadingMessage>}
        {error && <ErrorMessage>{error}</ErrorMessage>}
        {!loading && !error && renderProjectRows(projectsToDisplay, isProfessor)}
        
        {/* Only show the "NEW PROJECT" button for students */}
        {!isProfessor && (
          <div style={{display: 'flex', gap: '10px', marginTop: '30px'}}>
            <Button onClick={() => navigate("/innocheck")}>+ NEW PROJECT</Button>
          </div>
        )}
      </Container>
    </>
  );
}