import React from "react";
import Dropdown from "react-bootstrap/Dropdown";
import { NavLink, useNavigate } from 'react-router-dom';
import useAuth from '../../../hooks/useAuth';

const SidebarContent = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    navigate('/admin/login');
  };

  return (
    <>
      <div className="sidebar-header d-flex align-items-center mb-3 text-white">
        <i className="bi bi-mortarboard fs-4 me-3"></i>
        <span className="fs-5 fw-bold sidebar-text">Admin Panel</span>
      </div>
      <hr className="border-light" />
      
      <ul className="nav nav-pills flex-column mb-auto">
        <li className="nav-item mb-1">
          <NavLink 
            to="/admin" 
            end 
            className={({ isActive }) => 
              `nav-link text-white d-flex align-items-center ${isActive ? 'active bg-primary' : ''}`
            }
          >
            <i className="bi bi-speedometer2 me-3"></i>
            <span className="sidebar-text">Dashboard</span>
          </NavLink>
        </li>
        
        <li className="nav-item mb-1">
          <NavLink 
            to="/admin/students" 
            className={({ isActive }) => 
              `nav-link text-white d-flex align-items-center ${isActive ? 'active bg-primary' : ''}`
            }
          >
            <i className="bi bi-person me-3"></i>
            <span className="sidebar-text">All Students</span>
          </NavLink>
        </li>
        

        <li className="nav-item mb-1">
          <NavLink 
            to="/admin/projects" 
            className={({ isActive }) => 
              `nav-link text-white d-flex align-items-center ${isActive ? 'active bg-primary' : ''}`
            }
          >
            <i className="bi bi-person me-3"></i>
            <span className="sidebar-text">All Projects</span>
          </NavLink>
        </li>

        {/* Admin-Only Links */}
        {user && user.role === 'admin' && (
          <>
            <li className="nav-item mb-1">
              <NavLink 
                to="/admin/add-department" 
                className={({ isActive }) => 
                  `nav-link text-white d-flex align-items-center ${isActive ? 'active bg-primary' : ''}`
                }
              >
                <i className="bi bi-building-add me-3"></i>
                <span className="sidebar-text">Add Department</span>
              </NavLink>
            </li>
            
            <li className="nav-item mb-1">
              <NavLink 
                to="/admin/departments" 
                className={({ isActive }) => 
                  `nav-link text-white d-flex align-items-center ${isActive ? 'active bg-primary' : ''}`
                }
              >
                <i className="bi bi-list-ul me-3"></i>
                <span className="sidebar-text">All Departments</span>
              </NavLink>
            </li>
            
            <li className="nav-item mb-1">
              <NavLink 
                to="/admin/add-professor" 
                className={({ isActive }) => 
                  `nav-link text-white d-flex align-items-center ${isActive ? 'active bg-primary' : ''}`
                }
              >
                <i className="bi bi-person-plus me-3"></i>
                <span className="sidebar-text">Add Professor</span>
              </NavLink>
            </li>
            
            <li className="nav-item mb-1">
              <NavLink 
                to="/admin/professors" 
                className={({ isActive }) => 
                  `nav-link text-white d-flex align-items-center ${isActive ? 'active bg-primary' : ''}`
                }
              >
                <i className="bi bi-people me-3"></i>
                <span className="sidebar-text">All Professors</span>
              </NavLink>
            </li>
          </>
        )}
      </ul>
      
      <hr className="border-light" />
      
      <Dropdown>
        <Dropdown.Toggle 
          as="div" 
          className="d-flex align-items-center text-white text-decoration-none cursor-pointer"
        >
          <img
            src="https://ui-avatars.com/api/?name=Admin&background=008CBF&color=fff"
            alt="profile"
            width="32"
            height="32"
            className="rounded-circle me-2"
          />
          <strong className="sidebar-text">{user?.username || user?.role || 'admin'}</strong>
        </Dropdown.Toggle>
        <Dropdown.Menu className="dropdown-menu-dark text-small shadow">
          <Dropdown.Item href="#">View Profile</Dropdown.Item>
          <Dropdown.Divider />
          <Dropdown.Item onClick={handleLogout}>Logout</Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown>
    </>
  );
};

const AdminSidebar = ({ isCollapsed }) => {
  return (
    <>
      {/* Desktop Sidebar */}
      <div className={`admin-sidebar ${isCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-content">
          <SidebarContent />
        </div>
      </div>
      
      {/* Mobile Sidebar */}
      <div className="offcanvas offcanvas-start bg-dark text-white d-md-none" tabIndex="-1" id="mobile-sidebar">
        <div className="offcanvas-header">
          <h5 className="offcanvas-title text-white">Menu</h5>
          <button type="button" className="btn-close btn-close-white" data-bs-dismiss="offcanvas"></button>
        </div>
        <div className="offcanvas-body">
          <SidebarContent />
        </div>
      </div>
    </>
  );
};

export default AdminSidebar;
