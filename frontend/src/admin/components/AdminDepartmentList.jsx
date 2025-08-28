import React, { useEffect, useState } from "react";
import axios from "axios";
import { Container, Card, Table, Button, Alert, Spinner } from 'react-bootstrap';

const AdminDepartmentList = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/admin/get_department", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        }
      });
      setDepartments(res.data);
      setError(null);
    } catch (err) {
      console.error("Failed to fetch departments:", err);
      setError("Could not retrieve departments. Please ensure the server is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container fluid>
      <h2 className="mb-4">Department List</h2>
      <Card>
        <Card.Body>
          {loading ? (
            <div className="text-center">
              <Spinner animation="border" />
              <p className="mt-2">Loading departments...</p>
            </div>
          ) : error ? (
            <Alert variant="danger">{error}</Alert>
          ) : departments.length === 0 ? (
            <p>No departments found. You can add one from the 'Add Department' page.</p>
          ) : (
            <Table striped hover responsive>
              <thead>
                <tr>
                  <th>Department ID</th>
                  <th>Department Name</th>
                  {/* <th>Actions</th> */}
                </tr>
              </thead>
              <tbody>
                {departments.map((dept) => (
                  <tr key={dept._id}>
                    <td>{dept.dep_id}</td>
                    <td>{dept.dep_name}</td>
                    {/* <td>
                      <Button variant="primary" size="sm" className="me-2">
                        <i className="bi bi-pencil-square"></i> Edit
                      </Button>
                      <Button variant="danger" size="sm">
                        <i className="bi bi-trash"></i> Delete
                      </Button>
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

export default AdminDepartmentList;