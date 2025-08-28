import React, { useState, useEffect, useCallback } from "react";
import styled from "styled-components";
import axios from "axios";
import { useNavigate, useLocation } from "react-router-dom";
import Navbar from "../HomePage2/NavbarTwo";

// --- Styled Components ---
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
  span {
    background: #e0f7fa;
    padding: 2px 8px;
    border-radius: 12px;
    font-size: 14px;
    color: #006064;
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
  border: 1px solid ${props => {
    switch(props.status) {
      case 'approved': return '#a5d6a7';
      case 'declined': return '#ef9a9a';
      case 'pending': return '#ffcc80';
      default: return '#e0e0e0';
    }
  }};
`;

const ProjectInfoRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 4px;
`;

const StatusInfo = styled.div`
  font-size: 11px;
  color: #666;
  margin-top: 2px;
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

  &:hover {
    background-color: #f8f9fa;
  }

  &:last-child {
    border-bottom: none;
  }
  
  &.header-row {
    border-bottom: 2px solid #ccc;
    font-weight: bold;
    color: #333;
    padding-bottom: 10px;
    margin-bottom: 5px;
    background-color: #f8f9fa;
    cursor: default;
    &:hover {
      background-color: #f8f9fa;
    }
  }
`;

const CategoryHeader = styled.div`
  padding: 15px 20px;
  background-color: #f8f9fa;
  border-bottom: 2px solid #008CBF;
  margin-top: 20px;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
  
  h3 {
    margin: 0;
    color: #008CBF;
    font-size: 1.2em;
  }
  
  span {
    background-color: #e3f2fd;
    color: #1565c0;
    padding: 2px 10px;
    border-radius: 12px;
    font-size: 0.9em;
  }
`;

const MemberBadge = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  background-color: #f3e5f5;
  color: #7b1fa2;
  border-radius: 12px;
  font-size: 11px;
  margin-left: 8px;
`;

const TableWrapper = styled.div`
  width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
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
  max-width: 100%;
`;

const Step = styled.div`
  text-align: center;
  color: ${(props) => (props.hasAnyModuleData ? "#1976d2" : "#999")};
  font-size: 0.9em;
  position: relative;
  padding: 6px 5px;
  border-radius: 15px;
  font-weight: ${(props) => (props.hasAnyModuleData ? "600" : "normal")};
  background: ${(props) =>
    props.hasAnyModuleData ? "#e3f2fd" : "transparent"};
  box-shadow: none;
  transition: all 0.2s ease;
  min-height: 35px;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: ${(props) => (props.isDisabled ? 0.5 : 1)};
  cursor: ${(props) => (props.isDisabled ? "not-allowed" : "pointer")};
`;

const UpdatedBadge = styled.div`
  position: absolute;
  top: -10px;
  right: -10px;
  background-color: rgb(33, 183, 127);
  color: white;
  font-size: 9px;
  padding: 2px 5px;
  border-radius: 10px;
  font-weight: bold;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  white-space: nowrap;
  z-index: 1;
`;

const InitiationDate = styled.div`
  border: 1px solid #ccc;
  border-radius: 15px;
  padding: 5px 10px;
  font-size: 12px;
  text-align: center;
  background-color: #f8f9fa;
  white-space: nowrap;
`;

const ProjectId = styled.div`
  color: #2196f3;
  font-weight: bold;
  text-decoration: none;
  white-space: nowrap;
`;

const ProjectIdentifier = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  overflow: hidden;
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 10px;
  margin-top: 30px;
`;

const Button = styled.button`
  width: auto;
  border-radius: 20px;
  border: 1px solid #008cbf;
  background: white;
  color: #008cbf;
  cursor: pointer;
  padding: 8px 18px;
  font-weight: 500;
  transition: background-color 0.2s ease, color 0.2s ease;

  &:hover {
    background: #e0f7fa;
    color: #007aae;
  }
`;

const ShowMoreButton = styled(Button)`
  margin: 20px auto 0;
  display: block;
  width: 200px;
  background: #f0f8ff;

  &:hover {
    background: #e0f7fa;
  }
`;

const NoProjects = styled.div`
  text-align: center;
  padding: 40px 20px;
  color: #777;
  font-size: 1.1em;
  border: 1px dashed #ccc;
  border-radius: 8px;
  margin-top: 20px;
`;

const LoadingMessage = styled.div`
  text-align: center;
  padding: 40px;
  color: #555;
`;

const ErrorMessage = styled.div`
  color: red;
  background-color: #ffebee;
  border: 1px solid #e57373;
  padding: 15px;
  border-radius: 4px;
  text-align: center;
  margin-bottom: 20px;
`;

const InfoMessage = styled.div`
  background-color: #e3f2fd;
  border: 1px solid #64b5f6;
  color: #1565c0;
  padding: 15px;
  border-radius: 4px;
  text-align: center;
  margin-bottom: 20px;
`;

// --- Component Logic ---
export default function Projects() {
  const [allProjects, setAllProjects] = useState([]);
  const [displayedProjects, setDisplayedProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const projectsPerPage = 5;

  const navigate = useNavigate();
  const location = useLocation();
  const steps = ["InnoCheck", "ProvisioDraft", "DraftMaster", "IDSPro", "QuickForms"];

  // Get User Data
  const getUserData = useCallback(() => {
    try {
      const userData = localStorage.getItem("user");
      return userData ? JSON.parse(userData) : null;
    } catch (e) {
      console.error("Error parsing user data:", e);
      return null;
    }
  }, []);

  const user = getUserData();
  const u_id = user?.id;

  // Fetch Project Count
  useEffect(() => {
    const fetchCount = async () => {
      if (!u_id) return;
      try {
        const response = await axios.get(`http://localhost:5000/count?u_id=${u_id}`);
        setCount(response.data.count);
      } catch (error) {
        console.error("Error fetching count:", error);
      }
    };
    if (u_id) {
      fetchCount();
    }
  }, [u_id]);

  // Fetch Projects List
  useEffect(() => {
    if (!u_id) {
      setError("User not logged in or user data is missing.");
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);

    axios
      .get(`http://localhost:5000/inventions?u_id=${u_id}`)
      .then((response) => {
        if (!isMounted) return;
        if (Array.isArray(response.data)) {
          setAllProjects(response.data);
          setDisplayedProjects(response.data.slice(0, projectsPerPage));
        } else {
          console.error("API returned non-array data:", response.data);
          throw new Error("Received invalid data format from the server.");
        }
      })
      .catch((error) => {
        if (!isMounted) return;
        console.error("Error fetching projects:", error);
        setAllProjects([]);
        setDisplayedProjects([]);
        let errorMessage = "Could not fetch projects. Please try again.";
        if (error.response) {
          if (error.response.status === 404) {
            errorMessage = error.response.data?.message || null;
          } else {
            errorMessage =
              error.response.data?.message ||
              error.response.data?.error ||
              `Server error (${error.response.status})`;
          }
        } else if (error.request) {
          errorMessage = "Network error. Could not reach the server.";
        } else {
          errorMessage = error.message;
        }
        if (errorMessage) {
          setError(errorMessage);
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [u_id, projectsPerPage]);

  // Handle "Show More" Button
  const handleShowMore = () => {
    const nextPage = page + 1;
    const startIndex = page * projectsPerPage;
    const endIndex = startIndex + projectsPerPage;
    const nextBatch = allProjects.slice(startIndex, endIndex);

    if (nextBatch.length === 0) return;

    setDisplayedProjects((prev) => [...prev, ...nextBatch]);
    setPage(nextPage);
  };

  // Format Date Utility
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    try {
      const options = { year: "numeric", month: "short", day: "numeric" };
      return new Intl.DateTimeFormat("en-US", options).format(
        new Date(dateString)
      );
    } catch (e) {
      console.error("Error formatting date:", dateString, e);
      return "Invalid Date";
    }
  };

  // Handle "New Project" Button Click
  const handleNewProjectClick = () => {
    try {
      const preserveKeys = ["user", "activeTabs"];
      Object.keys(localStorage).forEach((key) => {
        if (!preserveKeys.includes(key)) {
          localStorage.removeItem(key);
        }
      });
      navigate("/innocheck");
    } catch (error) {
      console.error("Error preparing for new project:", error);
      setError("Failed to clear previous project data. Please refresh.");
      navigate("/innocheck");
    }
  };

  // Save Active Tab Utility
  const saveActiveTab = useCallback((projectId, tab) => {
    if (!projectId || !tab) return;
    try {
      let activeTabs = {};
      const storedTabs = localStorage.getItem("activeTabs");
      if (storedTabs) {
        try {
          activeTabs = JSON.parse(storedTabs);
          if (typeof activeTabs !== "object" || activeTabs === null)
            activeTabs = {};
        } catch (e) {
          activeTabs = {};
        }
      }
      activeTabs[projectId] = tab;
      localStorage.setItem("activeTabs", JSON.stringify(activeTabs));
    } catch (e) {
      console.error("Error saving active tab:", e);
    }
  }, []);

  // Effect to Save Active Tab on Location Change
  useEffect(() => {
    const currentProjectId = localStorage.getItem("project_id");
    if (currentProjectId) {
      const currentPath = location.pathname.toLowerCase();
      let currentTab = "InnoCheck";
      if (currentPath.includes("/provisiodraft")) currentTab = "ProvisioDraft";
      else if (currentPath.includes("/draftmaster")) currentTab = "DraftMaster";
      else if (currentPath.includes("/idspro")) currentTab = "IDSPro";
      else if (currentPath.includes("/quickforms")) currentTab = "QuickForms";
      else if (currentPath.includes("/innocheck")) currentTab = "InnoCheck";

      if (!currentPath.endsWith("/projects")) {
        saveActiveTab(currentProjectId, currentTab);
      }
    }
  }, [location.pathname, saveActiveTab]);

  // Check if module is allowed based on project status
  const isModuleAllowed = (project, moduleName) => {
    // For member projects, all modules are viewable
    if (project.category === 'member') return true;
    
    // InnoCheck is always allowed for owned projects
    if (moduleName === "InnoCheck") return true;
    
    // Check if project has allowedModules property and if it's approved
    const allowedModules = project.allowedModules || ['innocheck'];
    return allowedModules.includes(moduleName.toLowerCase());
  };

  // Unified Project Row Click Handler for Navigation
  const handleProjectNavigation = useCallback(
    async (project, requestedModule = null) => {
      if (!project || !project.project_id || !u_id) {
        setError("Cannot load project: Missing essential data.");
        console.error("Missing data for navigation:", { project, u_id });
        return;
      }

      // If a specific module was requested, check if it's allowed
      if (requestedModule && requestedModule !== "InnoCheck" && project.category === 'owned') {
        const allowed = isModuleAllowed(project, requestedModule);
        if (!allowed) {
          alert(`You need professor approval to access ${requestedModule}. Current status: ${project.status || 'pending'}`);
          return;
        }
      }

      const targetModule = requestedModule || project.lastWorkedModule || "InnoCheck";
      let targetPath = "/innocheck";

      switch (targetModule) {
        case "ProvisioDraft":
          targetPath = "/provisiodraft";
          break;
        case "DraftMaster":
          targetPath = "/draftmaster";
          break;
        case "IDSPro":
          targetPath = "/idspro";
          break;
        case "QuickForms":
          targetPath = "/quickforms";
          break;
        case "InnoCheck":
          targetPath = "/innoCheckNext";
          break;
        default:
          targetPath = "/innocheck";
          break;
      }

      console.log(
        `Navigating Project ID: ${project.project_id} to ${targetPath} (Module: ${targetModule})`
      );
      setLoading(true);
      setError(null);

      try {
        // Set localStorage context
        const preserveKeys = ["user", "activeTabs"];
        Object.keys(localStorage).forEach((key) => {
          if (!preserveKeys.includes(key)) {
            localStorage.removeItem(key);
          }
        });

        localStorage.setItem("selectedProject", project.project_id);
        localStorage.setItem("project_id", project.project_id);
        localStorage.setItem("projectData", JSON.stringify(project));
        if (project?.pdf_text) {
          localStorage.setItem("pdfText", project.pdf_text);
        } else {
          localStorage.removeItem("pdfText");
        }

        // IMPORTANT: New code for InnoCheck Next
        if (targetPath === "/innoCheckNext") {
          try {
            const innoCheckResponse = await axios.get("http://localhost:5000/api/getInnocheck", {
              params: { project_id: project.project_id },
            });

            if (innoCheckResponse.data && innoCheckResponse.data.length > 0) {
              const innoCheckData = innoCheckResponse.data[0];

              if (
                innoCheckData.selected_buttons &&
                Array.isArray(innoCheckData.selected_buttons)
              ) {
                localStorage.setItem(
                  "selectedButtons",
                  JSON.stringify(innoCheckData.selected_buttons)
                );
              }

              localStorage.setItem(
                "generateButtonClicked_innoCheckNext",
                "true"
              );
            }
          } catch (innoCheckError) {
            console.warn("Error fetching InnoCheck data:", innoCheckError);
          }
        }

        saveActiveTab(project.project_id, targetModule);
        navigate(targetPath);
      } catch (error) {
        console.error("Error setting up project context or navigating:", error);
        setError("Failed to load the selected project module.");
        setLoading(false);
      }
    },
    [u_id, navigate, saveActiveTab, setLoading, setError]
  );

  // Group projects by category
  const ownedProjects = displayedProjects.filter(p => p.category === 'owned');
  const memberProjects = displayedProjects.filter(p => p.category === 'member');

  // --- JSX Rendering ---
  return (
    <>
      <Navbar />
      <Container style={{ marginTop: "100px" }}>
        <Header>
          <h1>PROJECTS</h1>
        </Header>

        {loading && <LoadingMessage>Loading your Projects...</LoadingMessage>}
        {error && !loading && <ErrorMessage>{error}</ErrorMessage>}

        {!loading && !error && (
          <>
            <TableWrapper>
              <ProjectList>
                {/* My Projects Section */}
                {ownedProjects.length > 0 && (
                  <>
                    <CategoryHeader>
                      <h3>My Projects</h3>
                      <span>{ownedProjects.length}</span>
                    </CategoryHeader>
                    
                    {/* Header Row */}
                    <ProjectRow className="header-row">
                      <div>#</div>
                      <div>Project</div>
                      <div>Created</div>
                      {steps.map((step) => (
                        <div key={step} style={{ textAlign: "center" }}>
                          {step}
                        </div>
                      ))}
                    </ProjectRow>

                    {/* Owned Project Rows */}
                    {ownedProjects.map((project, index) => {
                      if (!project || !project.project_id) return null;
                      const lastWorked = project.lastWorkedModule;
                      const hasAnyModuleData = !!lastWorked;
                      const projectStatus = project.status || 'pending';

                      return (
                        <ProjectRow
                          key={project._id || project.project_id}
                          onClick={() => handleProjectNavigation(project)}
                          title={`Open project ${project.project_id} (Status: ${projectStatus})`}
                        >
                          <div style={{ textAlign: "center", color: "#777" }}>
                            {index + 1}
                          </div>
                          <ProjectIdentifier>
                            <ProjectInfoRow>
                              <ProjectId>ID: {project.project_id}</ProjectId>
                              <StatusBadge status={projectStatus}>
                                {projectStatus}
                              </StatusBadge>
                            </ProjectInfoRow>
                            <ProjectTitleDisplay
                              title={project.project_title || "Untitled Project"}
                            >
                              {project.project_title || "Untitled Project"}
                            </ProjectTitleDisplay>
                            {projectStatus === 'declined' && project.declineReason && (
                              <StatusInfo>Reason: {project.declineReason}</StatusInfo>
                            )}
                          </ProjectIdentifier>
                          <InitiationDate>
                            {formatDate(project.createdAt)}
                          </InitiationDate>

                          {/* Steps and Badge */}
                          {steps.map((step) => {
                            const isLastUpdated = lastWorked === step;
                            const isAllowed = isModuleAllowed(project, step);
                            
                            return (
                              <Step
                                key={`${project.project_id}-${step}`}
                                hasAnyModuleData={hasAnyModuleData}
                                isDisabled={!isAllowed}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleProjectNavigation(project, step);
                                }}
                                title={!isAllowed ? 'Requires approval' : `Go to ${step}`}
                              >
                                {isLastUpdated && (
                                  <UpdatedBadge>Last Worked</UpdatedBadge>
                                )}
                                {step}
                              </Step>
                            );
                          })}
                        </ProjectRow>
                      );
                    })}
                  </>
                )}

                {/* Group Projects Section */}
                {memberProjects.length > 0 && (
                  <>
                    <CategoryHeader>
                      <h3>Group Projects</h3>
                      <span>{memberProjects.length}</span>
                    </CategoryHeader>
                    
                    {/* Header Row */}
                    <ProjectRow className="header-row">
                      <div>#</div>
                      <div>Project</div>
                      <div>Created</div>
                      {steps.map((step) => (
                        <div key={step} style={{ textAlign: "center" }}>
                          {step}
                        </div>
                      ))}
                    </ProjectRow>

                    {/* Member Project Rows */}
                    {memberProjects.map((project, index) => {
                      if (!project || !project.project_id) return null;
                      const lastWorked = project.lastWorkedModule;
                      const hasAnyModuleData = !!lastWorked;
                      const projectStatus = project.status || 'pending';

                      return (
                        <ProjectRow
                          key={project._id || project.project_id}
                          onClick={() => handleProjectNavigation(project)}
                          title={`View project ${project.project_id} (View-only access)`}
                        >
                          <div style={{ textAlign: "center", color: "#777" }}>
                            {ownedProjects.length + index + 1}
                          </div>
                          <ProjectIdentifier>
                            <ProjectInfoRow>
                              <ProjectId>ID: {project.project_id}</ProjectId>
                              <StatusBadge status={projectStatus}>
                                {projectStatus}
                              </StatusBadge>
                              <MemberBadge>
                                <i className="bi bi-eye"></i> View Only
                              </MemberBadge>
                            </ProjectInfoRow>
                            <ProjectTitleDisplay
                              title={project.project_title || "Untitled Project"}
                            >
                              {project.project_title || "Untitled Project"}
                            </ProjectTitleDisplay>
                          </ProjectIdentifier>
                          <InitiationDate>
                            {formatDate(project.createdAt)}
                          </InitiationDate>

                          {/* Steps and Badge */}
                          {steps.map((step) => {
                            const isLastUpdated = lastWorked === step;
                            
                            return (
                              <Step
                                key={`${project.project_id}-${step}`}
                                hasAnyModuleData={hasAnyModuleData}
                                isDisabled={false}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleProjectNavigation(project, step);
                                }}
                                title={`View ${step}`}
                              >
                                {isLastUpdated && (
                                  <UpdatedBadge>Last Worked</UpdatedBadge>
                                )}
                                {step}
                              </Step>
                            );
                          })}
                        </ProjectRow>
                      );
                    })}
                  </>
                )}
              </ProjectList>
            </TableWrapper>

            {/* Show info message for pending projects */}
            {ownedProjects.some(p => p.status === 'pending') && (
              <InfoMessage>
                <strong>Note:</strong> Projects with "pending" status require professor approval to access modules beyond InnoCheck.
              </InfoMessage>
            )}

            {/* No Projects Message */}
            {displayedProjects.length === 0 && (
              <NoProjects>
                You haven't started any projects yet. Click "NEW PROJECT" below
                to begin!
              </NoProjects>
            )}

            {/* Show More Button */}
            {displayedProjects.length > 0 &&
              displayedProjects.length < allProjects.length && (
                <ShowMoreButton onClick={handleShowMore}>
                  Show More Projects
                </ShowMoreButton>
              )}
          </>
        )}

        {/* Buttons Group */}
        <ButtonGroup>
          <Button onClick={handleNewProjectClick}>+ NEW PROJECT</Button>
        </ButtonGroup>
      </Container>
    </>
  );
}