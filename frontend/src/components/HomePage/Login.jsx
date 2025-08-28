import React, { useState, useEffect } from "react";
import "../../assets/css/login.css";
import axios from "axios";
import { Modal, Button, FloatingLabel, Form } from "react-bootstrap";
import styled from "styled-components";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "../../context/ToastContext";

export default function Login() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [department, setDepartment] = useState({ dep_id: "", dep_name: "" });
  const [departments, setDepartments] = useState([]);
  const [loadingDepartments, setLoadingDepartments] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const { showSuccess, showError } = useToast();
  const [modalShow, setModalShow] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginErrorMessage, setLoginErrorMessage] = useState("");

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

  // UPDATED: Using existing fetched_department API
  const fetchDepartments = async () => {
    setLoadingDepartments(true);
    try {
      console.log("Fetching departments from existing API endpoint...");
      
      // Using your existing department API
      const response = await axios.get("http://localhost:5000/api/admin/get_department", {
        timeout: 10000, // 10 second timeout
      });
      
      console.log("Department API response:", response.data);
      
      // Your existing API returns array directly, not wrapped in success object
      if (Array.isArray(response.data) && response.data.length >= 0) {
        setDepartments(response.data);
        console.log(`Successfully loaded ${response.data.length} departments`);
        
        if (response.data.length === 0) {
          showError("No departments available. Please contact administrator.");
        }
      } else {
        console.error("Invalid response format:", response.data);
        showError("Invalid response from server. Please try again.");
        setDepartments([]);
      }
      
    } catch (error) {
      console.error('Error fetching departments:', error);
      
      // Detailed error handling
      if (error.response) {
        // Server responded with error status
        console.error('Server responded with error:', error.response.status, error.response.data);
        const errorMsg = error.response.data?.message || 'Server error occurred';
        showError(`Failed to load departments: ${errorMsg}`);
      } else if (error.request) {
        // Request was made but no response received
        console.error('No response from server:', error.request);
        showError('Could not connect to server. Please check your internet connection.');
      } else {
        // Something else happened
        console.error('Request setup error:', error.message);
        showError('An unexpected error occurred. Please try again.');
      }
      
      setDepartments([]);
      
    } finally {
      setLoadingDepartments(false);
    }
  };

  const handleDepartmentChange = (e) => {
    const selectedDepId = parseInt(e.target.value);
    console.log("Selected department ID:", selectedDepId);
    
    const selectedDept = departments.find(dept => dept.dep_id === selectedDepId);
    
    if (selectedDept) {
      setDepartment({
        dep_id: selectedDept.dep_id,
        dep_name: selectedDept.dep_name
      });
      console.log('Selected department:', selectedDept);
    } else {
      setDepartment({ dep_id: "", dep_name: "" });
      console.log('No department selected');
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();

    setErrorMessage(""); // Clear previous error messages

    // Validation
    if (!name || !email || !password || !department.dep_id) {
      setErrorMessage("Please fill in all fields including department.");
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    // Password validation
    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters long.");
      return;
    }

    try {
      console.log("Submitting registration with data:", {
        name,
        email,
        department: department
      });

      const response = await axios.post("http://localhost:5000/register", {
        name,
        email,
        password,
        department: {
          dep_id: department.dep_id,
          dep_name: department.dep_name
        }
      });

      console.log("Registration successful:", response.data);
      showSuccess("User registered successfully!");
      
      const { user } = response.data;
      localStorage.setItem("user", JSON.stringify(user));
      navigate("/homeTwo");
      
    } catch (error) {
      console.error("Registration error:", error);
      
      if (error.response && error.response.data && error.response.data.message) {
        setErrorMessage(error.response.data.message);
      } else {
        setErrorMessage("Registration failed. Please try again later.");
      }
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();

    setLoginErrorMessage(""); // Clear previous login error messages

    if (!loginEmail || !loginPassword) {
      setLoginErrorMessage("Please fill in all fields.");
      return;
    }

    try {
      const response = await axios.post("http://localhost:5000/login", {
        email: loginEmail,
        password: loginPassword,
      });

      if (response.status === 200) {
        showSuccess("Login successful!");
        const { user } = response.data;
        localStorage.setItem("user", JSON.stringify(user));
        navigate("/homeTwo");
      }
    } catch (error) {
      if (error.response) {
        setLoginErrorMessage(error.response.data.message);
      } else {
        setLoginErrorMessage("An error occurred, please try again later.");
      }
    }
  };

  // Retry function for departments
  const retryFetchDepartments = () => {
    console.log("Retrying department fetch...");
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
          
          {/* Loading indicator */}
          {loadingDepartments && (
            <small className="text-info d-block mt-1">
              <i className="fa fa-spinner fa-spin"></i> Loading departments...
            </small>
          )}
          
          {/* Error state with retry */}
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

      <MyVerticallyCenteredModal
        show={modalShow}
        onHide={() => setModalShow(false)}
        loginEmail={loginEmail}
        setLoginEmail={setLoginEmail}
        loginPassword={loginPassword}
        setLoginPassword={setLoginPassword}
        handleLoginSubmit={handleLoginSubmit}
        loginErrorMessage={loginErrorMessage}
      />
    </>
  );
}

// Rest of the styled components remain the same...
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

const SignupButton = styled(Button)`
  background-color: #007bff;
  border: none;
  border-radius: 10px;
  padding: 10px 30px;
  font-size: 16px;
  width: 100%;
  margin-top: 10px;

  &:hover {
    background-color: #0056b3;
  }
`;

const ForgotPassword = styled.p`
  font-size: 14px;
  color: #007bff;
  text-align: center;
  margin-top: 10px;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
`;

const LoginLink = styled.p`
  font-size: 14px;
  color: #666;
  text-align: center;
  margin-top: 10px;

  a {
    color: #007bff;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
`;

// Login Modal Component
export function MyVerticallyCenteredModal(props) {
  const { showSuccess } = useToast();
  return (
    <StyledModal
      {...props}
      size="lg"
      aria-labelledby="contained-modal-title-vcenter"
      centered
    >
      <Modal.Header closeButton>
        <Modal.Title
          id="contained-modal-title-vcenter"
          style={{ color: "#008cbf" }}
        >
          Login
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {props.loginErrorMessage && (
          <div className="alert alert-danger" role="alert">
            {props.loginErrorMessage}
          </div>
        )}

        <FloatingLabel
          controlId="floatingInput"
          label="Email address"
          className="mb-3"
        >
          <StyledFormControl
            type="email"
            placeholder="name@example.com"
            value={props.loginEmail}
            onChange={(e) => props.setLoginEmail(e.target.value)}
          />
        </FloatingLabel>

        <FloatingLabel controlId="floatingPassword" label="Password">
          <StyledFormControl
            type="password"
            placeholder="Password"
            value={props.loginPassword}
            onChange={(e) => props.setLoginPassword(e.target.value)}
          />
        </FloatingLabel>
      </Modal.Body>
      <Modal.Footer>
        <Button
          variant="secondary"
          style={{ width: "100px" }}
          onClick={props.onHide}
        >
          Close
        </Button>
        <Button
          variant="primary"
          style={{ width: "100px", backgroundColor: "#008cbf" }}
          onClick={props.handleLoginSubmit}
        >
          Login
        </Button>
      </Modal.Footer>
    </StyledModal>
  );
}