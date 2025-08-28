import React from 'react';
import { Dropdown } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import useAuth from '../../../hooks/useAuth';

const AdminHeader = ({ toggleSidebar }) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    navigate('/admin/login');
  };

  return (
    <header className="admin-header navbar navbar-expand-lg navbar-light bg-white border-bottom shadow-sm">
      <div className="container-fluid">
        {/* Mobile menu toggle */}
        <button 
          className="btn d-md-none me-2" 
          type="button" 
          data-bs-toggle="offcanvas" 
          data-bs-target="#mobile-sidebar"
        >
          <i className="bi bi-list fs-4"></i>
        </button>
        
        {/* Desktop sidebar toggle */}
        <button 
          className="btn d-none d-md-inline-block me-3" 
          type="button" 
          onClick={toggleSidebar}
        >
          <i className="bi bi-list fs-4"></i>
        </button>

        <span className="navbar-brand mb-0 h1">Admin Dashboard</span>

        <div className="navbar-nav ms-auto d-flex flex-row">

          
          <Dropdown align="end">
            <Dropdown.Toggle 
              as="a" 
              href="#" 
              className="d-flex align-items-center text-dark text-decoration-none"
            >
              <img
                src="https://ui-avatars.com/api/?name=Admin&background=008CBF&color=fff"
                alt="profile"
                width="32"
                height="32"
                className="rounded-circle me-2"
              />
              <strong>{user?.username || user?.role || 'admin'}</strong>
            </Dropdown.Toggle>
            <Dropdown.Menu className="shadow">
              <Dropdown.Item href="#">View Profile</Dropdown.Item>
              <Dropdown.Divider />
              <Dropdown.Item onClick={handleLogout}>Logout</Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        </div>
      </div>
    </header>
  );
};

export default AdminHeader;