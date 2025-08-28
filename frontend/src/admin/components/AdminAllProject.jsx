// frontend/src/admin/components/AdminAllProjects.jsx

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Container, Card, Table, Button, Alert, Spinner, Badge, Modal, Form, ListGroup, OverlayTrigger, Tooltip } from 'react-bootstrap';
import { jwtDecode } from 'jwt-decode';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// Helper function to format patent IDs
const extractPatentNumber = (patentId) => {
    if (!patentId || typeof patentId !== "string") return "Unknown Patent";
    return patentId.replace(/^patent\//, "").replace(/\/en$/, "");
};

// Helper function to parse markdown tables from the report
const parseMarkdownTable = (text) => {
    if (!text || typeof text !== "string") {
      return { headers: [], rows: [] };
    }
    try {
      const lines = text.split("\n").filter((line) => line.trim() !== "");
      if (lines.length < 2) return { headers: [], rows: [] };
      const headers = lines[0].split(/(?<!\\)\|/).slice(1, -1).map((cell) => cell.replace(/\\\|/g, "|").trim());
      const rows = lines.slice(2).map((row) => row.split(/(?<!\\)\|/).slice(1, -1).map((cell) => cell.replace(/\\\|/g, "|").trim()));
      return { headers, rows };
    } catch (error) {
      console.error("Error parsing markdown table:", error);
      return { headers: [], rows: [] };
    }
};

// Component to render the content of the InnoCheck Report Modal
const ReportContent = ({ report }) => {
    if (!report) {
        return <p>No report data available.</p>;
    }
    const { analyze_invention_data: analysis } = report;
    const simpleFields = [
        { title: "Summary Of Invention", data: report.summary_of_invention },
        { title: "Key Features", data: report.key_features },
        { title: "Problem Statement", data: report.problem_statement },
        { title: "Solution Statement", data: report.solution_statement },
        { title: "Novelty Statement", data: report.novelty_statement },
    ];
    let additionalResults = [];
    if (analysis) {
        const { selectedPatentIds = [], patentResults = [] } = analysis;
        const mainResultNumbers = selectedPatentIds.map(p => extractPatentNumber(p.patent_id || p));
        const scholarResults = patentResults.filter(r => r.is_scholar).slice(0, 2);
        const otherPatents = patentResults.filter(r => !r.is_scholar && !mainResultNumbers.includes(extractPatentNumber(r.patent_id))).slice(0, 8);
        additionalResults = [...scholarResults, ...otherPatents];
    }
    return (
        <div className="detailed-report-view">
            <h3 className="text-center mb-4">InnoCheck Full Search Report</h3>
            <ListGroup variant="flush" className="mb-5">
                {simpleFields.map(field => (
                    field.data && field.data.trim() !== '' && (
                        <ListGroup.Item key={field.title}>
                            <h5 className="report-section-title">{field.title}</h5>
                            <p className="report-section-content" style={{
                                backgroundColor: '#f8f9fa', padding: '15px',
                                borderRadius: '5px', border: '1px solid #dee2e6',
                                whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                            }}>
                                {field.data.replace(/<[^>]*>?/gm, '')}
                            </p>
                        </ListGroup.Item>
                    )
                ))}
            </ListGroup>
            {analysis && (
                <>
                    <div style={{ borderTop: '3px solid #36718b', borderBottom: '1px solid #ddd', margin: '30px 0 20px 0', padding: '10px 0' }}>
                        <h2 style={{ color: '#36718b', margin: '5px 0', fontWeight: '600', fontSize: '22px' }}>Novelty Search Analysis</h2>
                    </div>
                    {analysis.selectedPatentIds && analysis.selectedPatentIds.length > 0 && (
                        <>
                            <div style={{ backgroundColor: '#f8f9fa', borderLeft: '5px solid #2196f3', padding: '10px 15px', margin: '20px 0' }}>
                                <h3 style={{ color: '#2196f3', margin: 0, fontWeight: 500, fontSize: '18px' }}>Relevant Search Results</h3>
                            </div>
                            {analysis.selectedPatentIds.map((patent, index) => {
                                const patentId = patent.patent_id || patent;
                                const simplifiedId = extractPatentNumber(patentId);
                                const comparison = analysis.comparisons[index] || {};
                                const details = comparison.details || {};
                                const matrixData = comparison.matrix ? parseMarkdownTable(comparison.matrix) : { headers: [], rows: [] };
                                return (
                                    <div key={simplifiedId || index} style={{ border: '1px solid #ddd', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '30px', overflow: 'hidden' }}>
                                        <div style={{ backgroundColor: '#f5f7f9', padding: '15px', borderBottom: '1px solid #ddd' }}>
                                            <div className="d-flex justify-content-between align-items-center">
                                                <div>
                                                    <strong style={{ fontSize: '14px' }}>Search Result ID: </strong>
                                                    <a href={`https://patents.google.com/patent/${simplifiedId}`} target="_blank" rel="noopener noreferrer" style={{ color: '#2196f3', textDecoration: 'none', fontWeight: 500 }}>{simplifiedId}</a>
                                                </div>
                                                {comparison.rank && <Badge bg="primary">Rank #{comparison.rank}</Badge>}
                                            </div>
                                        </div>
                                        <div style={{ padding: '15px 20px' }}>
                                            <h4 style={{ margin: '0 0 10px 0', color: '#333', fontSize: '16px' }}>{details.title || 'No title available'}</h4>
                                            <div className="d-flex gap-3 my-3">
                                                {comparison.foundSummary && (
                                                    <div style={{ flex: 1, backgroundColor: '#e9f7ef', padding: '12px', borderRadius: '5px', borderLeft: '4px solid #2ecc71' }}>
                                                        <strong style={{ color: '#2ecc71', display: 'block', marginBottom: '5px', fontSize: '12px' }}>FOUND FEATURES</strong>
                                                        <p style={{ margin: 0, fontSize: '12px', color: '#333' }}>{comparison.foundSummary}</p>
                                                    </div>
                                                )}
                                                {comparison.missingSummary && (
                                                    <div style={{ flex: 1, backgroundColor: '#fef9e7', padding: '12px', borderRadius: '5px', borderLeft: '4px solid #f39c12' }}>
                                                        <strong style={{ color: '#f39c12', display: 'block', marginBottom: '5px', fontSize: '12px' }}>MISSING FEATURES</strong>
                                                        <p style={{ margin: 0, fontSize: '12px', color: '#333' }}>{comparison.missingSummary}</p>
                                                    </div>
                                                )}
                                            </div>
                                            {(details.abstract || details.snippet) && (
                                                <div style={{ backgroundColor: '#f9f9f9', padding: '12px', borderRadius: '5px', margin: '15px 0', border: '1px solid #eee' }}>
                                                    <strong style={{ color: '#666', display: 'block', marginBottom: '5px', fontSize: '12px' }}>ABSTRACT</strong>
                                                    <p style={{ margin: 0, fontSize: '12px', color: '#555', lineHeight: 1.5 }}>{details.abstract || details.snippet}</p>
                                                </div>
                                            )}
                                        </div>
                                        <div style={{ borderTop: '1px solid #eee', padding: '15px 20px', backgroundColor: '#fafafa' }}>
                                            <h4 style={{ margin: '0 0 15px 0', color: '#36718b', fontSize: '16px', borderBottom: '1px solid #ddd', paddingBottom: '8px' }}>Feature Comparison Matrix</h4>
                                            {matrixData.headers.length > 0 ? (
                                                <Table striped bordered responsive size="sm">
                                                    <thead><tr>{matrixData.headers.map(h => <th key={h}>{h}</th>)}</tr></thead>
                                                    <tbody>{matrixData.rows.map((row, rIndex) => (<tr key={rIndex}>{row.map((cell, cIndex) => <td key={cIndex}>{cell}</td>)}</tr>))}</tbody>
                                                </Table>
                                            ) : <p>No matrix data available.</p>}
                                            <h4 style={{ margin: '25px 0 15px 0', color: '#36718b', fontSize: '16px', borderBottom: '1px solid #ddd', paddingBottom: '8px' }}>Relevant Excerpts</h4>
                                            <div style={{ backgroundColor: '#f5f5f5', border: '1px solid #e0e0e0', borderRadius: '5px', padding: '15px', fontSize: '12px', lineHeight: 1.6, whiteSpace: 'pre-wrap', color: '#444', maxHeight: '200px', overflowY: 'auto' }}>{comparison.excerpts || "No excerpts available"}</div>
                                        </div>
                                    </div>
                                );
                            })}
                        </>
                    )}
                    {additionalResults.length > 0 && (
                        <>
                            <div style={{ backgroundColor: '#f8f9fa', borderLeft: '5px solid #2196f3', padding: '10px 15px', margin: '30px 0 20px 0' }}>
                                <h3 style={{ color: '#2196f3', margin: 0, fontWeight: 500, fontSize: '18px' }}>Additional Search Results</h3>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px' }}>
                                {additionalResults.map((result, index) => {
                                    const isScholar = result.is_scholar;
                                    const simplifiedId = isScholar ? `Scholar Result ${index + 1}` : extractPatentNumber(result.patent_id);
                                    const link = isScholar ? result.scholar_link || '#' : `https://patents.google.com/patent/${extractPatentNumber(result.patent_id)}`;
                                    return (
                                        <div key={result.patent_id || result.scholar_id || index} style={{ border: '1px solid #ddd', borderRadius: '8px', backgroundColor: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                                            <div style={{ backgroundColor: isScholar ? '#f0f4c3' : '#f5f7f9', padding: '12px', borderBottom: '1px solid #ddd' }}>
                                                <a href={link} target="_blank" rel="noopener noreferrer" style={{ color: '#2196f3', textDecoration: 'none', fontWeight: 500 }}>{simplifiedId}</a>
                                            </div>
                                            <div style={{ padding: '12px' }}>
                                                <h5 style={{ margin: '0 0 8px 0', color: '#333', fontSize: '14px', fontWeight: 'bold' }}>{result.title || "No title available"}</h5>
                                                {result.snippet && <p style={{ fontSize: '12px', color: '#666', borderLeft: '3px solid #eee', paddingLeft: '10px', margin: '10px 0' }}>{result.snippet}</p>}
                                                <div style={{ fontSize: '11px', color: '#777', marginTop: '10px' }}>
                                                    {isScholar ? <div><strong>Author:</strong> {result.author || 'N/A'}</div> : <div><strong>Assignee:</strong> {result.assignee || 'N/A'}</div>}
                                                    {isScholar ? <div><strong>Date:</strong> {result.publication_date || 'N/A'}</div> : <div><strong>Filing Date:</strong> {result.filing_date || 'N/A'}</div>}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </>
            )}
        </div>
    );
};

// Component to render the content of the Invention Details Modal
const SpecificInventionContent = ({ invention }) => {
    if (!invention) {
        return <p>No invention data available.</p>;
    }
    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleString();
    };
    const renderPreformattedSection = (title, data) => {
        if (!data || data.trim() === '') return null;
        return (
            <ListGroup.Item>
                <h5 className="report-section-title">{title}</h5>
                <pre style={{
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    backgroundColor: '#f8f9fa',
                    padding: '15px',
                    borderRadius: '5px',
                    border: '1px solid #dee2e6',
                    fontFamily: 'inherit'
                }}>
                    {data}
                </pre>
            </ListGroup.Item>
        );
    };
    return (
        <div className="detailed-report-view">
            <h3 className="text-center mb-4">Invention Details</h3>
            <ListGroup variant="flush">
                <ListGroup.Item>
                    <h5 className="report-section-title">Invention Title</h5>
                    <p className="report-section-content">{invention.project_title}</p>
                </ListGroup.Item>
                <ListGroup.Item>
                    <h5 className="report-section-title">Last Activity</h5>
                    <p className="report-section-content mb-1">
                        <strong>Module:</strong> {invention.lastWorkedModule || 'N/A'}
                    </p>
                    <p className="report-section-content">
                        <strong>Timestamp:</strong> {formatDate(invention.lastWorkedTimestamp)}
                    </p>
                </ListGroup.Item>
                {renderPreformattedSection("Invention Text Content", invention.pdf_text)}
            </ListGroup>
        </div>
    );
};

// Main component for the All Projects page
const AdminAllProjects = () => {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [filterStatus, setFilterStatus] = useState('all');
    const [showDeclineModal, setShowDeclineModal] = useState(false);
    const [selectedProject, setSelectedProject] = useState(null);
    const [declineReason, setDeclineReason] = useState('');
    const [actionLoading, setActionLoading] = useState(false);
    const [userRole, setUserRole] = useState(null);
    const [showReportModal, setShowReportModal] = useState(false);
    const [reportData, setReportData] = useState(null);
    const [reportLoading, setReportLoading] = useState(false);
    const [reportError, setReportError] = useState(null);
    const [showInventionModal, setShowInventionModal] = useState(false);
    const [selectedInventionDetails, setSelectedInventionDetails] = useState(null);
    const [inventionLoading, setInventionLoading] = useState(false);
    const [inventionError, setInventionError] = useState(null);
    const [isGeneratingInventionPdf, setIsGeneratingInventionPdf] = useState(false);
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem('adminToken');
        if (token) {
            try {
                const decodedToken = jwtDecode(token);
                setUserRole(decodedToken.role);
            } catch (err) { console.error("Failed to decode token:", err); }
        }
    }, []);

    useEffect(() => { fetchProjects(); }, [filterStatus]);
    
    const fetchProjects = async () => {
        try {
            setLoading(true);
            const params = filterStatus !== 'all' ? { status: filterStatus } : {};
            const response = await axios.get("http://localhost:5000/api/admin/projects", { params, headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` } });
            setProjects(response.data.data);
            setError(null);
        } catch (err) {
            console.error("Error fetching projects:", err);
            setError("Failed to fetch projects. Please try again later.");
        } finally {
            setLoading(false);
        }
    };
    
    const handleApprove = async (projectId) => {
        if (!window.confirm('Are you sure you want to approve this project?')) return;
        setActionLoading(true);
        try {
          await axios.put(`http://localhost:5000/api/admin/projects/${projectId}/approve`, {}, { headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` } });
          await fetchProjects();
          alert('Project approved successfully!');
        } catch (err) {
          console.error("Error approving project:", err);
          alert('Failed to approve project. Please try again.');
        } finally {
          setActionLoading(false);
        }
    };
    
    const handleDeclineClick = (project) => {
        setSelectedProject(project);
        setDeclineReason('');
        setShowDeclineModal(true);
    };
    
    const handleDeclineSubmit = async () => {
        if (!declineReason.trim()) { alert('Please provide a reason for declining.'); return; }
        setActionLoading(true);
        try {
          await axios.put(`http://localhost:5000/api/admin/projects/${selectedProject.project_id}/decline`, { reason: declineReason }, { headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` } });
          setShowDeclineModal(false);
          await fetchProjects();
          alert('Project declined successfully!');
        } catch (err) {
          console.error("Error declining project:", err);
          alert('Failed to decline project. Please try again.');
        } finally {
          setActionLoading(false);
        }
    };

    const handleViewReportClick = async (project) => {
        setSelectedProject(project);
        setShowReportModal(true);
        setReportLoading(true);
        setReportError(null);
        setReportData(null);
        try {
            const response = await axios.get("http://localhost:5000/api/getInnocheck", {
                params: { project_id: project.project_id },
                headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` }
            });
            if (response.data && response.data.length > 0) {
                setReportData(response.data[0]);
            } else {
                setReportError("No search report found for this project.");
            }
        } catch (error) {
            console.error("Error fetching InnoCheck report:", error);
            const errorMessage = error.response?.status === 404
                ? "No search report has been generated for this project yet."
                : "Failed to fetch the report. Please try again.";
            setReportError(errorMessage);
        } finally {
            setReportLoading(false);
        }
    };
    
    const handleGeneratePdf = () => {
        if (!reportData) return;
        setIsGeneratingPdf(true);
        const input = document.getElementById('report-content-for-pdf');
        html2canvas(input, {
            scale: 2, useCORS: true, scrollY: -window.scrollY, height: input.scrollHeight, windowHeight: input.scrollHeight
        }).then(canvas => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const canvasWidth = canvas.width;
            const canvasHeight = canvas.height;
            const ratio = canvasWidth / pdfWidth;
            const imgHeight = canvasHeight / ratio;
            let heightLeft = imgHeight;
            let position = 0;
            pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
            heightLeft -= pdfHeight;
            while (heightLeft > 0) {
                position = heightLeft - imgHeight;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
                heightLeft -= pdfHeight;
            }
            const blobUrl = pdf.output('bloburl');
            window.open(blobUrl, '_blank');
        }).finally(() => {
            setIsGeneratingPdf(false);
        });
    };

    const handleViewInventionClick = async (project) => {
        setSelectedProject(project);
        setShowInventionModal(true);
        setInventionLoading(true);
        setInventionError(null);
        setSelectedInventionDetails(null);
        try {
            const response = await axios.get(`http://localhost:5000/invention/${project.project_id}/details`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` }
            });
            if (response.data) {
                setSelectedInventionDetails(response.data);
            } else {
                setInventionError("Could not retrieve details for this invention.");
            }
        } catch (error) {
            console.error("Error fetching invention details:", error);
            const errorMessage = error.response?.data?.error || "Failed to fetch invention details.";
            setInventionError(errorMessage);
        } finally {
            setInventionLoading(false);
        }
    };

    const handleGenerateInventionPdf = () => {
        if (!selectedInventionDetails) return;
        setIsGeneratingInventionPdf(true);
        const input = document.getElementById('invention-content-for-pdf');
        html2canvas(input, {
            scale: 2, useCORS: true, scrollY: -window.scrollY, height: input.scrollHeight, windowHeight: input.scrollHeight
        }).then(canvas => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const canvasWidth = canvas.width;
            const canvasHeight = canvas.height;
            const ratio = canvasWidth / pdfWidth;
            const imgHeight = canvasHeight / ratio;
            let heightLeft = imgHeight;
            let position = 0;
            pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
            heightLeft -= pdfHeight;
            while (heightLeft > 0) {
                position = heightLeft - imgHeight;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
                heightLeft -= pdfHeight;
            }
            const blobUrl = pdf.output('bloburl');
            window.open(blobUrl, '_blank');
        }).finally(() => {
            setIsGeneratingInventionPdf(false);
        });
    };

    const getStatusBadge = (status) => {
        const variants = { pending: 'warning', approved: 'success', declined: 'danger' };
        return <Badge bg={variants[status]}>{status.toUpperCase()}</Badge>;
    };

    const getScoreBadge = (score) => {
        if (score === null || typeof score === 'undefined') {
            return <span className="text-muted">N/A</span>;
        }
        let variant;
        if (score >= 75) variant = 'success';
        else if (score >= 40) variant = 'warning';
        else variant = 'danger';
        return <Badge bg={variant} style={{ fontSize: '0.9em', fontWeight: '600' }}>{Math.round(score)}%</Badge>;
    };

    if (loading) { return ( <Container fluid className="text-center mt-5"><Spinner animation="border" /><p>Loading projects...</p></Container> ); }
    if (error) { return ( <Container fluid><Alert variant="danger" className="mt-3">{error}</Alert></Container> ); }

    return (
        <Container fluid>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2>All Projects</h2>
                <Form.Select style={{ width: '200px' }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                    <option value="all">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="declined">Declined</option>
                </Form.Select>
            </div>
            <Card>
                <Card.Body>
                    {projects.length === 0 ? ( <p>No projects found.</p> ) : (
                        <Table striped hover responsive>
                            <thead>
                                <tr>
                                    <th>Project ID</th>
                                    <th>Title</th>
                                    <th>Student</th>
                                    {/* MODIFIED: Conditional Header for Admin role */}
                                    {userRole === 'admin' && <th>Department</th>}
                                    {/* <th>Status</th> */}
                                    <th>Novelty Score</th>
                                    <th>Submitted On</th>
                                    {/* MODIFIED: New distinct columns for actions */}
                                    <th className="text-center">Details</th>
                                    <th className="text-center">Decision</th>
                                </tr>
                            </thead>
                            <tbody>
                                {projects.map((project) => (
                                    <tr key={project._id}>
                                        <td>{project.project_id}</td>
                                        <td>{project.project_title}</td>
                                        <td><div><strong>{project.student.name}</strong><br /><small>{project.student.email}</small></div></td>
                                        
                                        {/* MODIFIED: Conditional cell for Admin role */}
                                        {userRole === 'admin' && <td>{project.department?.dep_name || 'N/A'}</td>}

                                        {/* <td>{getStatusBadge(project.status)}</td> */}
                                        <td className="text-center fw-bold">{getScoreBadge(project.noveltyScore)}</td>
                                        <td>{new Date(project.createdAt).toLocaleDateString()}</td>

                                        {/* MODIFIED: 'Details' action column */}
                                        <td className="text-center">
                                            <div className="d-flex justify-content-center" style={{ gap: '0.5rem' }}>
                                                <Button variant="outline-secondary" size="sm" onClick={() => handleViewInventionClick(project)}>Invention</Button>
                                                <Button variant="outline-info" size="sm" onClick={() => handleViewReportClick(project)}>Report</Button>
                                            </div>
                                        </td>
                                        
                                        {/* MODIFIED: 'Decision' action column */}
                                        <td className="text-center">
                                            {project.status === 'pending' ? (
                                                userRole === 'professor' ? (
                                                    <div className="d-flex justify-content-center" style={{ gap: '0.5rem' }}>
                                                        <Button variant="success" size="sm" onClick={() => handleApprove(project.project_id)} disabled={actionLoading}>Approve</Button>
                                                        <Button variant="danger" size="sm" onClick={() => handleDeclineClick(project)} disabled={actionLoading}>Decline</Button>
                                                    </div>
                                                ) : (
                                                    <span className="text-muted">Awaiting Action</span>
                                                )
                                            ) : project.status === 'approved' ? (
                                                <Badge pill bg="success-subtle" text="success" className="p-2">Approved</Badge>
                                            ) : (
                                                <OverlayTrigger
                                                    placement="top"
                                                    overlay={<Tooltip id={`tooltip-${project.project_id}`}>{project.declineReason || 'No reason provided'}</Tooltip>}
                                                >
                                                    <Badge pill bg="danger-subtle" text="danger" className="p-2" style={{ cursor: 'help' }}>Declined</Badge>
                                                </OverlayTrigger>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                </Card.Body>
            </Card>

            {/* Decline Modal */}
            <Modal show={showDeclineModal} onHide={() => setShowDeclineModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Decline Project</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form.Group>
                        <Form.Label>Reason for Declining:</Form.Label>
                        <Form.Control as="textarea" rows={3} value={declineReason} onChange={(e) => setDeclineReason(e.target.value)} />
                    </Form.Group>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDeclineModal(false)}>Cancel</Button>
                    <Button variant="danger" onClick={handleDeclineSubmit} disabled={actionLoading}>
                        {actionLoading ? 'Declining...' : 'Confirm Decline'}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Report Viewer Modal */}
            <Modal show={showReportModal} onHide={() => setShowReportModal(false)} size="xl" centered scrollable>
                <Modal.Header closeButton>
                    <Modal.Title>Report for: {selectedProject?.project_title}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {reportLoading && (<div className="text-center"><Spinner animation="border" /><p>Loading report...</p></div>)}
                    {reportError && (<Alert variant="danger">{reportError}</Alert>)}
                    {reportData && (<div id="report-content-for-pdf"><ReportContent report={reportData} /></div>)}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowReportModal(false)}>Close</Button>
                    <Button variant="primary" onClick={handleGeneratePdf} disabled={!reportData || isGeneratingPdf}>
                        {isGeneratingPdf ? 'Generating PDF...' : 'Generate & View PDF'}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Invention Details Modal */}
            <Modal show={showInventionModal} onHide={() => setShowInventionModal(false)} size="xl" centered scrollable>
                <Modal.Header closeButton>
                    <Modal.Title>Invention Details</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {inventionLoading && (<div className="text-center"><Spinner animation="border" /><p>Loading Details...</p></div>)}
                    {inventionError && (<Alert variant="danger">{inventionError}</Alert>)}
                    {selectedInventionDetails && (<div id="invention-content-for-pdf"><SpecificInventionContent invention={selectedInventionDetails} /></div>)}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowInventionModal(false)}>Close</Button>
                    <Button variant="primary" onClick={handleGenerateInventionPdf} disabled={!selectedInventionDetails || isGeneratingInventionPdf}>
                        {isGeneratingInventionPdf ? 'Generating PDF...' : 'Generate & View PDF'}
                    </Button>
                </Modal.Footer>
            </Modal>
        </Container>
    );
};

export default AdminAllProjects;