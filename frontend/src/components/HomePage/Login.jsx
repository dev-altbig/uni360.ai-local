import React, { useState, useEffect } from "react";
import "../../assets/css/login.css";
import axios from "axios";
import { Modal, Button, FloatingLabel, Form } from "react-bootstrap";
import styled from "styled-components";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "../../context/ToastContext";

export default function Login() {
  const navigate = useNavigate();
  // --- Registration State ---
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [department, setDepartment] = useState({ dep_id: "", dep_name: "" });
  const [departments, setDepartments] = useState([]);
  const [loadingDepartments, setLoadingDepartments] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  
  // --- Login State ---
  const [modalShow, setModalShow] = useState(false);
  
  const { showSuccess, showError } = useToast();

  // Check if user is already logged in
  useEffect(() => {
    const user = localStorage.getItem("user");
    if (user) {
      navigate("/homeTwo");
    }
  }, [navigate]);

  // Fetch departments when component mounts
  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    setLoadingDepartments(true);
    try {
      const response = await axios.get("http://localhost:5000/api/admin/get_department", {
        timeout: 10000,
      });
      if (Array.isArray(response.data)) {
        setDepartments(response.data);
        if (response.data.length === 0) {
          showError("No departments available. Please contact administrator.");
        }
      } else {
        showError("Invalid response from server. Please try again.");
        setDepartments([]);
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Failed to load departments.';
      showError(errorMsg);
      setDepartments([]);
    } finally {
      setLoadingDepartments(false);
    }
  };

  const handleDepartmentChange = (e) => {
    const selectedDepId = parseInt(e.target.value);
    const selectedDept = departments.find(dept => dept.dep_id === selectedDepId);
    if (selectedDept) {
      setDepartment({
        dep_id: selectedDept.dep_id,
        dep_name: selectedDept.dep_name
      });
    } else {
      setDepartment({ dep_id: "", dep_name: "" });
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!name || !email || !password || !department.dep_id) {
      setErrorMessage("Please fill in all fields including department.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters long.");
      return;
    }

    try {
      const response = await axios.post("http://localhost:5000/register", {
        name,
        email,
        password,
        department: {
          dep_id: department.dep_id,
          dep_name: department.dep_name
        }
      });
      showSuccess("User registered successfully!");
      const { user } = response.data;
      localStorage.setItem("user", JSON.stringify(user));
      navigate("/homeTwo");
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Registration failed. Please try again.");
    }
  };

  const retryFetchDepartments = () => {
    fetchDepartments();
  };

  return (
    <>
      <Form className="login-form-1" onSubmit={handleRegisterSubmit}>
        <h3 className="login-heading text-left">Create new Account</h3>
        <a className="div-p1 text-left" onClick={() => setModalShow(true)}>
          <span style={{ color: "#000" }}>Already Registered? Log in </span>
          <span style={{ color: "#44B9FF", borderBottom: "1px solid #44B9FF" }}>
            here
          </span>
        </a>

        {errorMessage && (
          <div className="alert alert-danger" role="alert">
            {errorMessage}
          </div>
        )}

        <Form.Group className="mb-3" controlId="formBasicName">
          <input
            type="text"
            className="form-control form-input-stl-1"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3" controlId="formBasicEmail">
          <input
            type="email"
            className="form-control form-input-stl-1"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3" controlId="formBasicPassword">
          <input
            type="password"
            className="form-control form-input-stl-1"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength="6"
          />
        </Form.Group>

        <Form.Group className="mb-3" controlId="formBasicDepartment">
          <select
            className="form-control form-input-stl-1"
            value={department.dep_id}
            onChange={handleDepartmentChange}
            style={{ color: department.dep_id ? '#000' : '#6c757d' }}
            required
            disabled={loadingDepartments}
          >
            <option value="">
              {loadingDepartments 
                ? "Loading departments..." 
                : departments.length === 0 
                  ? "No departments available" 
                  : "Select Department"
              }
            </option>
            {departments.map(dept => (
              <option key={dept.dep_id} value={dept.dep_id}>
                {dept.dep_name}
              </option>
            ))}
          </select>
          
          {loadingDepartments && (
            <small className="text-info d-block mt-1">
              <i className="fa fa-spinner fa-spin"></i> Loading departments...
            </small>
          )}
          
          {!loadingDepartments && departments.length === 0 && (
            <div className="mt-2">
              <small className="text-danger d-block">
                Failed to load departments.
              </small>
              <button
                type="button"
                className="btn btn-link btn-sm p-0 text-primary"
                onClick={retryFetchDepartments}
              >
                Click here to retry
              </button>
            </div>
          )}
        </Form.Group>

        <a className="div-p" href="#">
          Forgot your password?
        </a>

        <div className="text-center btn-stl-1">
          <Button 
            className="btn-stl" 
            variant="primary" 
            type="submit"
            disabled={loadingDepartments || departments.length === 0}
          >
            {loadingDepartments ? "Loading..." : "Sign Up"}
          </Button>
        </div>
      </Form>

      {/* Pass navigate and toast functions to the modal */}
      <MyVerticallyCenteredModal
        show={modalShow}
        onHide={() => setModalShow(false)}
        navigate={navigate}
        showSuccess={showSuccess}
        showError={showError}
      />
    </>
  );
}

// Styled components (no changes)
const StyledModal = styled(Modal)`
  .modal-content {
    border-radius: 20px;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    background: #f5f9ff;
  }
  .modal-header {
    border-bottom: none;
    padding: 20px;
  }
  .modal-title {
    font-size: 24px;
    font-weight: bold;
    color: #333;
  }
  .modal-body {
    padding: 20px;
  }
  .modal-footer {
    border-top: none;
    padding: 10px 20px 20px;
    justify-content: center;
  }
`;

const StyledFormControl = styled(Form.Control)`
  border-radius: 10px;
  border: 1px solid #ccc;
  padding: 12px;
  margin-bottom: 15px;
  font-size: 16px;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.05);

  &:focus {
    border-color: #007bff;
    box-shadow: 0 0 5px rgba(0, 123, 255, 0.3);
    outline: none;
  }
`;

// --- MODIFIED LOGIN MODAL ---
export function MyVerticallyCenteredModal(props) {
  const { navigate, showSuccess, showError, ...modalProps } = props;
  
  // State is now managed inside the modal for better encapsulation
  const [loginRole, setLoginRole] = useState("student");
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginErrorMessage, setLoginErrorMessage] = useState("");

  const handleRoleChange = (e) => {
    setLoginRole(e.target.value);
    setLoginIdentifier(""); // Reset identifier on role change
    setLoginErrorMessage("");
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginErrorMessage("");

    if (!loginIdentifier || !loginPassword) {
      setLoginErrorMessage("Please fill in all fields.");
      return;
    }

    try {
      const response = await axios.post("http://localhost:5000/login", {
        role: loginRole,
        identifier: loginIdentifier,
        password: loginPassword,
      });

      if (response.status === 200) {
        showSuccess("Login successful!");
        const { user } = response.data;
        localStorage.setItem("user", JSON.stringify(user));
        navigate("/homeTwo");
      }
    } catch (error) {
      setLoginErrorMessage(error.response?.data?.message || "Login failed. Please try again.");
    }
  };

  // Dynamic label and placeholder based on role
  const getIdentifierLabel = () => loginRole === 'student' ? 'Email address' : 'Professor ID';
  const getIdentifierPlaceholder = () => loginRole === 'student' ? 'name@example.com' : 'Enter your Professor ID';
  const getIdentifierType = () => loginRole === 'student' ? 'email' : 'text';

  return (
    <StyledModal {...modalProps} size="lg" aria-labelledby="contained-modal-title-vcenter" centered>
      <Modal.Header closeButton>
        <Modal.Title id="contained-modal-title-vcenter" style={{ color: "#008cbf" }}>
          Login
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {loginErrorMessage && (
          <div className="alert alert-danger" role="alert">
            {loginErrorMessage}
          </div>
        )}

        <Form onSubmit={handleLoginSubmit}>
          <Form.Group className="mb-3">
            <Form.Label>Select Role</Form.Label>
            <Form.Select value={loginRole} onChange={handleRoleChange}>
              <option value="student">Student</option>
              <option value="professor">Professor / TTO</option>
            </Form.Select>
          </Form.Group>

          <FloatingLabel
            controlId="floatingInput"
            label={getIdentifierLabel()}
            className="mb-3"
          >
            <StyledFormControl
              type={getIdentifierType()}
              placeholder={getIdentifierPlaceholder()}
              value={loginIdentifier}
              onChange={(e) => setLoginIdentifier(e.target.value)}
              required
            />
          </FloatingLabel>

          <FloatingLabel controlId="floatingPassword" label="Password">
            <StyledFormControl
              type="password"
              placeholder="Password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              required
            />
          </FloatingLabel>
        </Form>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" style={{ width: "100px" }} onClick={props.onHide}>
          Close
        </Button>
        <Button
          variant="primary"
          style={{ width: "100px", backgroundColor: "#008cbf" }}
          onClick={handleLoginSubmit}
        >
          Login
        </Button>
      </Modal.Footer>
    </StyledModal>
  );
}