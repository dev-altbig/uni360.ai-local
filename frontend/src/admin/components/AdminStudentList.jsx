import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { Container, Card, Button, Alert, Spinner, Badge, Form, InputGroup } from 'react-bootstrap';
import DataTable from 'react-data-table-component';
import {BsEye, BsTrash} from 'react-icons/bs'
// Custom component for the search/filter bar
const FilterComponent = ({ filterText, onFilter, onClear }) => (
  <InputGroup className="mb-3" style={{ maxWidth: '300px' }}>
    <Form.Control
      id="search"
      type="text"
      placeholder="Search by name or email..."
      aria-label="Search Input"
      value={filterText}
      onChange={onFilter}
    />
    <Button variant="secondary" onClick={onClear}>X</Button>
  </InputGroup>
);

const AdminStudentList = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterInfo, setFilterInfo] = useState(null);
  const [filterText, setFilterText] = useState('');
  const [resetPaginationToggle, setResetPaginationToggle] = useState(false);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const response = await axios.get("http://localhost:5000/api/admin/student", {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('adminToken')}`
          }
        });
        setStudents(response.data.data);
        setFilterInfo(response.data.filteredBy);
        setError(null);
      } catch (err) {
        console.error("Error fetching students:", err);
        setError("Failed to fetch students. Please try again later.");
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, []);

  // Filtered data for the table, memoized for performance
  const filteredItems = students.filter(
    item => (item.name && item.name.toLowerCase().includes(filterText.toLowerCase())) ||
           (item.email && item.email.toLowerCase().includes(filterText.toLowerCase()))
  );

  // Memoize the sub-header component for performance
  const subHeaderComponentMemo = useMemo(() => {
    const handleClear = () => {
      if (filterText) {
        setResetPaginationToggle(!resetPaginationToggle);
        setFilterText('');
      }
    };
    return (
      <FilterComponent onFilter={e => setFilterText(e.target.value)} onClear={handleClear} filterText={filterText} />
    );
  }, [filterText, resetPaginationToggle]);

  // Define the columns for the data table
  const columns = [
    {
      name: '#',
      selector: (row, index) => index + 1, // Display a simple 1, 2, 3...
      sortable: false, // Sorting by index is not very useful
      width: '60px',
    },
    {
      name: 'Full Name',
      selector: row => row.name,
      sortable: true,
      grow: 2, // Allow this column to take more space
    },
    {
      name: 'Email',
      selector: row => row.email,
      sortable: true,
      grow: 2,
    },
    {
      name: 'Department',
      selector: row => row.department?.dep_name || 'N/A',
      sortable: true,
    },
    {
      name: 'Invention Score',
      selector: row => row.inventionScore,
      sortable: true,
      format: row => `${Math.round(row.inventionScore)}%`, // Format score as a percentage
      center: true, // Center align the score
    },
    {
      name: 'Registration Date',
      selector: row => row.createdAt, // Sort by the actual date
      sortable: true,
      format: row => new Date(row.createdAt).toLocaleDateString(), // Display a readable date
    },
    // {
    //   name: 'Actions',
    //   button: true,
    //   cell: (row) => (
    //     <div>
    //       <Button variant="primary" size="sm" className="me-2" onClick={() => console.log('View student:', row.u_id)}>
    //     <BsEye className="me-1" /> View
    //   </Button>
    //   <Button variant="danger" size="sm" onClick={() => console.log('Delete student:', row.u_id)}>
    //     <BsTrash className="me-1" /> Delete
    //   </Button>
    //     </div>
    //   ),
    // },
  ];

  if (error) {
    return (
      <Container fluid>
        <Alert variant="danger" className="mt-3">{error}</Alert>
      </Container>
    );
  }

  return (
    <Container fluid>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Student List</h2>
        {filterInfo === 'department' && (
          <Badge bg="info">Showing students from your department only</Badge>
        )}
      </div>
      <Card>
        <Card.Body>
          <DataTable
            columns={columns}
            data={filteredItems}
            progressPending={loading}
            progressComponent={
                <div className="py-5 text-center">
                    <Spinner animation="border" variant="primary" />
                    <p className="mt-2">Loading Students...</p>
                </div>
            }
            pagination
            paginationResetDefaultPage={resetPaginationToggle} // Resets page on search
            subHeader
            subHeaderComponent={subHeaderComponentMemo}
            highlightOnHover
            responsive
            striped
            noDataComponent={<div className="py-5 text-center text-muted">No students found.</div>}
          />
        </Card.Body>
      </Card>
    </Container>
  );
};

export default AdminStudentList;