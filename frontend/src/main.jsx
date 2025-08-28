import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider, useRouteError, Link } from "react-router-dom";

// Global CSS imports
import "./assets/css/customQuillStyles.css";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./assets/css/responsive.css";

import { ToastProvider } from "./context/ToastContext";
import { SidebarProvider } from "./context/sidebarContext.jsx";

// User components
import Home from "./components/HomePage/Home";
import InnoCheckPage from "./components/Innocheck/InnoCheckPage";
import ProvisioDraft from "./components/ProvisioDraft/ProvisioDraftPage";
import HomeTwo from "./components/HomePage2/HomeTwo";
import InnoCheckNext from "./components/InnoCheckNext/InnoCheckNext";
import DraftMaster from "./components/DraftMaster/DraftMasterPage";
import Projects from "./components/Projects/Projects";
import CreateIDFPage from "./components/CreateIDF/CreateIDFPage";
import IDSPro from "./components/IDSPro/IDSPro";
import QuickForms from "./components/QuickForms/QuickForms";

// Admin components
import AdminLayout from "./admin/components/AdminLayout";
import AdminDashboard from "./admin/components/AdminDashboard";
import AdminAddDepartment from "./admin/components/AdminAddDepartment";
import AdminDepartmentList from "./admin/components/AdminDepartmentList";
import AdminAddProfessor from "./admin/components/AdminAddProfessor";
import AdminProfessorList from "./admin/components/AdminProfessorList";
import AdminStudentList from "./admin/components/AdminStudentList";
import AdminLogin from "./admin/AdminLogin";
import AdminProtectedRoute from "./admin/components/AdminProtectedRoute";
import AdminAllProjects from "./admin/components/AdminAllProject"

import App from "./App.jsx";

function RootBoundary() {
  const error = useRouteError();
  console.error("Root Boundary Error:", error);

  let errorMessage = "An unexpected error occurred.";
  if (error.statusText) {
    errorMessage = error.statusText;
  } else if (error.message) {
    errorMessage = error.message;
  }

  return (
    <div style={{ padding: '20px', textAlign: 'center' }}>
      <h1>Oops! Something went wrong.</h1>
      <p><i>{errorMessage}</i></p>
      <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', textAlign: 'left', background: '#f0f0f0', padding: '10px', borderRadius: '5px', maxHeight: '200px', overflowY: 'auto' }}>
        {process.env.NODE_ENV === 'development' ? error.stack : "Please try refreshing the page or contact support."}
      </pre>
      <Link to="/">Go back to Home</Link>
    </div>
  );
}

// Define the router configuration
const router = createBrowserRouter([
  {
    element: <App />,
    errorElement: <RootBoundary />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/homeTwo", element: <HomeTwo /> },
      { path: "/innoCheck", element: <InnoCheckPage /> },
      { path: "/innoCheckNext", element: <InnoCheckNext /> },
      { path: "/provisioDraft", element: <ProvisioDraft /> },
      { path: "/draftMaster", element: <DraftMaster /> },
      { path: "/projects", element: <Projects /> },
      { path: "/CreateIDF", element: <CreateIDFPage /> },
      { path: "/idsPro", element: <IDSPro /> },
      { path: "/quickForms", element: <QuickForms /> },
    ],
  },
  // Admin routes
  {
    path: "/admin/login",
    element: <AdminLogin />,
  },
  {
    path: "/admin",
    element: <AdminLayout />,
    children: [
      {
        index: true,
        element: (
          <AdminProtectedRoute allowedRoles={['admin', 'professor']}>
            <AdminDashboard />
          </AdminProtectedRoute>
        ),
      },
      {
        path: "add-department",
        element: (
          <AdminProtectedRoute allowedRoles={['admin']}>
            <AdminAddDepartment />
          </AdminProtectedRoute>
        ),
      },
      {
        path: "departments",
        element: (
          <AdminProtectedRoute allowedRoles={['admin']}>
            <AdminDepartmentList />
          </AdminProtectedRoute>
        ),
      },
      {
        path: "add-professor",
        element: (
          <AdminProtectedRoute allowedRoles={['admin']}>
            <AdminAddProfessor />
          </AdminProtectedRoute>
        ),
      },
      {
        path: "professors",
        element: (
          <AdminProtectedRoute allowedRoles={['admin']}>
            <AdminProfessorList />
          </AdminProtectedRoute>
        ),
      },
      {
        path: "students",
        element: (
          <AdminProtectedRoute allowedRoles={['admin', 'professor']}>
            <AdminStudentList />
          </AdminProtectedRoute>
        ),
      },
      {
        path: "projects",
        element: (
          <AdminProtectedRoute allowedRoles={['admin', 'professor']}>
            <AdminAllProjects />
          </AdminProtectedRoute>
        ),
      },
    ],
  },
]);

// Render the application
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <SidebarProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </SidebarProvider>
  </React.StrictMode>
);