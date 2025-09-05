import React, { useState, useEffect } from "react";
import axios from "axios";
import { Container, Card, Form, Button, Alert } from 'react-bootstrap';

const AdminAddProfessor = () => {
  const [departments, setDepartments] = useState([]);
  
  // FIXED: Changed 'professor_email' to 'email' to match the backend Professor model.
  const [formData, setFormData] = useState({
    professor_name: "",
    email: "", // Use 'email' key
    dep_id: "",
    password: ""
  });
  
  const [alert, setAlert] = useState({ show: false, message: '', variant: '' });

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      const response = await axios.get("http://localhost:5000/api/admin/get_department", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        }
      });
      setDepartments(response.data);
    } catch (error) {
      console.error("Failed to fetch departments", error);
      setAlert({ show: true, message: "Could not load departments for selection.", variant: 'danger' });
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // The formData sent now correctly contains the 'email' field the backend expects.
      await axios.post("http://localhost:5000/api/admin/add_professor", formData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('adminToken')}`
        }
      });
      setAlert({ show: true, message: "Professor added successfully!", variant: 'success' });
      
      // FIXED: Correctly reset all form fields, including the email.
      setFormData({
        professor_name: "",
        email: "",
        dep_id: "",
        password: ""
      });
    } catch (error) {
      const errorMessage = error.response?.data?.message || "Error adding professor";
      setAlert({ show: true, message: errorMessage, variant: 'danger' });
      console.error(error);
    }
  };

  return (
    <Container fluid>
      <h2 className="mb-4">Add Professor</h2>
      {alert.show && (
        <Alert variant={alert.variant} dismissible onClose={() => setAlert({ show: false })}>
          {alert.message}
        </Alert>
      )}
      <Card>
        <Card.Body>
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Professor Name</Form.Label>
              <Form.Control
                type="text"
                name="professor_name"
                value={formData.professor_name}
                onChange={handleChange}
                placeholder="Enter professor name"
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              {/* FIXED: Corrected typo from Form.label to Form.Label */}
              <Form.Label>Professor Email</Form.Label>
              <Form.Control 
                type="email"
                // FIXED: Changed name attribute to 'email' to match state and backend model
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter professor's login email"
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Department</Form.Label>
              <Form.Select
                name="dep_id"
                value={formData.dep_id}
                onChange={handleChange}
                required
              >
                <option value="" disabled>--Select a Department--</option>
                {departments.map(dep => (
                  <option key={dep.dep_id} value={dep.dep_id}>
                    {dep.dep_name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Password</Form.Label>
              <Form.Control
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter password"
                required
                autoComplete="new-password"
              />
            </Form.Group>

            <Button variant="primary" type="submit">
              <i className="bi bi-save me-2"></i>
              Save Professor
            </Button>
          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default AdminAddProfessor;