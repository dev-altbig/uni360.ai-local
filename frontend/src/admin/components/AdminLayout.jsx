import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import AdminHeader from './includes/AdminHeader';
import AdminSidebar from './includes/AdminSidebar';
import AdminFooter from './includes/AdminFooter';
import './AdminLayout.css'; // Add CSS file

const AdminLayout = () => {
  const [isSidebarCollapsed, setSidebarCollapsed] = useState(false);

  const toggleSidebar = () => {
    setSidebarCollapsed(!isSidebarCollapsed);
  };

  return (
    <div className="admin-app-container">
      <AdminSidebar isCollapsed={isSidebarCollapsed} />
      
      <div className={`admin-content-wrapper ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <AdminHeader toggleSidebar={toggleSidebar} />
        <main className="admin-main-content">
          <div className="container-fluid py-4">
            <Outlet />
          </div>
        </main>
        <AdminFooter />
      </div>
    </div>
  );
};

export default AdminLayout;