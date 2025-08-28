import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Container, Card, Table, Button, Alert, Spinner } from 'react-bootstrap';

const AdminProfessorList = () => {
  const [professors, setProfessors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchProfessors();
  }, []);

  const fetchProfessors = async () => {
    try {
      const response = await axios.get("http://localhost:5000/api/admin/get_professor", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        }
      });
      setProfessors(response.data);
      setError(null);
    } catch (err) {
      console.error("Error fetching professors:", err);
      setError("Failed to fetch professors. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Container fluid className="text-center mt-5">
        <Spinner animation="border" />
        <p className="mt-2">Loading professors...</p>
      </Container>
    );
  }

  if (error) {
    return (
      <Container fluid>
        <Alert variant="danger" className="mt-3">{error}</Alert>
      </Container>
    );
  }

  return (
    <Container fluid>
      <h2 className="mb-4">Professor List</h2>
      <Card>
        <Card.Body>
          {professors.length === 0 ? (
            <p>No professors found.</p>
          ) : (
            <Table striped hover responsive>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Password</th>
                  {/* <th>Actions</th> */}
                </tr>
              </thead>
              <tbody>
                {professors.map((prof) => (
                  <tr key={prof.professor_id}>
                    <td>{prof.professor_id}</td>
                    <td>{prof.professor_name}</td>
                    <td>{prof.dep_id?.dep_name || 'N/A'}</td>
                    <td>{prof.password}</td>
                    {/* <td>
                      <Button variant="primary" size="sm" className="me-2">Edit</Button>
                      <Button variant="danger" size="sm">Delete</Button>
                    </td> */}
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>
    </Container>
  );
};

export default AdminProfessorList;