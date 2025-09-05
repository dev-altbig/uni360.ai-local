// frontend/src/components/HomePage/Navbar.jsx

import React, { useState, useMemo } from "react"; // MODIFIED: Added useMemo
import "../../assets/css/navbar.css";
import logo1 from "../../assets/images/logo/ino360-logo-new.png";
import { Link, useNavigate } from "react-router-dom";
import { MyVerticallyCenteredModal } from "./Login";
import UserProfileDropdown from "../shared/UserProfileDropdown";
import axios from "axios";
import { MdLogin } from "react-icons/md";
import { useToast } from "../../context/ToastContext";

export default function Navbar() {
  const navigate = useNavigate();
  const [modalShow, setModalShow] = useState(false);
  const { showSuccess, showError } = useToast();

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginErrorMessage, setLoginErrorMessage] = useState("");

  const user = JSON.parse(localStorage.getItem("user"));

  // --- ADDED: Get project data and memoize it to avoid re-parsing ---
  // This hook ensures that projectData is only re-calculated when the item in localStorage changes.
  const projectData = useMemo(() => {
    const data = localStorage.getItem("projectData");
    try {
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error("Failed to parse projectData from localStorage", e);
      return null;
    }
  }, [localStorage.getItem("projectData")]);

  // --- ADDED: The approval checking logic ---
  const isModuleAllowed = (project, moduleName) => {
    // If no project is loaded, all modules are "available" to start a new project.
    if (!project) {
      return true;
    }
    // 'innocheck' is the entry point and is always allowed.
    if (moduleName.toLowerCase() === "innocheck") {
      return true;
    }
    // Check the allowedModules array from the project data. Default to only 'innocheck' if missing.
    const allowed = project.allowedModules || ["innocheck"];
    return allowed.includes(moduleName.toLowerCase());
  };

  const handlePage = () => {
    if (user) {
      navigate("/homeTwo");
    } else {
      navigate("/");
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();

    setLoginErrorMessage(""); 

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


  // --- MODIFIED: The core logic update is here ---
  const handleCardClick = (path, moduleKey) => {
    return (e) => {
      e.preventDefault();

      // Normalize module name (e.g., provisional -> provisiodraft)
      const moduleName = moduleKey === "provisional" ? "provisiodraft" : moduleKey;

      // Check for permission first if a project is active
      if (projectData && !isModuleAllowed(projectData, moduleName)) {
        showError("This module requires approval of the TTO Office");
        return; // Stop execution if not allowed
      }

      // If a project is active, navigate directly to its specific page
      if (projectData) {
        switch (moduleKey) {
          case "provisional":
            navigate("/provisioDraft");
            break;
          case "innocheck":
            navigate("/innoCheckNext");
            break;
          case "draftmaster":
            navigate("/draftMaster");
            break;
          case "idsPro":
            navigate("/idsPro");
            break;
          case "quickForms":
            navigate("/quickForms");
            break;
          default:
            navigate(path); // Fallback
        }
      } else {
        // If no project is active, start a new project flow
        const userData = localStorage.getItem("user");
        const preserveKeys = ['user', 'activeTabs'];
        Object.keys(localStorage).forEach(key => {
            if (!preserveKeys.includes(key)) {
                localStorage.removeItem(key);
            }
        });
        navigate(`${path}?q=${moduleKey}`);
      }
    };
  };

  return (
    <>
      <header className="header">
        <a href="#" className="logo">
          <img
            className="logo-stl"
            src={logo1}
            alt="Logo"
            onClick={handlePage}
          />
        </a>

        <input className="menu-btn" type="checkbox" id="menu-btn" />
        <label className="menu-icon" htmlFor="menu-btn">
          <span className="navicon"></span>
        </label>
        <ul className="menu">
          {/* --- MODIFIED: Added className for dynamic styling based on permissions --- */}
          <li>
            <Link
              to="/innoCheck"
              onClick={handleCardClick("/innoCheck", "innocheck")}
              className={!isModuleAllowed(projectData, "innocheck") ? "disabled-link" : ""}
            >
              InnoCheck
            </Link>
          </li>
          <li>
            <Link
              to="/innoCheck"
              onClick={handleCardClick("/innoCheck", "provisional")}
              className={!isModuleAllowed(projectData, "provisiodraft") ? "disabled-link" : ""}
            >
              ProvisioDraft
            </Link>
          </li>
          <li>
            <Link
              to="/innoCheck"
              onClick={handleCardClick("/innoCheck", "draftmaster")}
              className={!isModuleAllowed(projectData, "draftmaster") ? "disabled-link" : ""}
            >
              DraftMaster
            </Link>
          </li>
          <li>
            <Link 
              to="/innoCheck" 
              onClick={handleCardClick("/innoCheck", "idsPro")}
              className={!isModuleAllowed(projectData, "idspro") ? "disabled-link" : ""}
            >
              IDS Pro
            </Link>
          </li>
          <li>
            <Link
              to="/innoCheck"
              onClick={handleCardClick("/innoCheck", "quickForms")}
              className={!isModuleAllowed(projectData, "quickforms") ? "disabled-link" : ""}
            >
              Quick Forms
            </Link>
          </li>
          {user ? (
            <li className="pad-right">
              <Link to="/projects">
                Projects
              </Link>
            </li>
          ) : (
            <li className="pad-right">
              <Link className="disabled-link">Projects</Link>
            </li>
          )}

          {!user ? (
            <li>
              <a className="history-button" onClick={() => setModalShow(true)}>
                <MdLogin className="history-icon" />
                Login
              </a>
            </li>
          ) : (
            <li className="user-dropdown-container">
              <UserProfileDropdown />
            </li>
          )}
        </ul>
      </header>

      {/* Login Modal */}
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