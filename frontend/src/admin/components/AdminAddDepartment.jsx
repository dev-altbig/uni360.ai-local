import React, { useState } from "react";
import axios from "axios";
import { Container, Card, Form, Button, Alert } from 'react-bootstrap';

const AdminAddDepartment = () => {
  const [formData, setFormData] = useState({
    dep_name: ""
  });
  const [alert, setAlert] = useState({ show: false, message: '', variant: '' });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post("http://localhost:5000/api/admin/department", formData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        }
      });
      setAlert({ show: true, message: "Department added successfully!", variant: 'success' });
      setFormData({ dep_name: "" });
    } catch (error) {
      setAlert({ show: true, message: "Error adding department", variant: 'danger' });
      console.error(error);
    }
  };

  return (
    <Container fluid>
      <h2 className="mb-4">Add Department</h2>
      {alert.show && (
        <Alert variant={alert.variant} dismissible onClose={() => setAlert({ show: false })}>
          {alert.message}
        </Alert>
      )}
      <Card>
        <Card.Body>
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Department Name</Form.Label>
              <Form.Control
                type="text"
                name="dep_name"
                value={formData.dep_name}
                onChange={handleChange}
                placeholder="Enter department name"
                required
              />
            </Form.Group>
            <Button variant="primary" type="submit">
              <i className="bi bi-save me-2"></i>
              Save Department
            </Button>
          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default AdminAddDepartment;