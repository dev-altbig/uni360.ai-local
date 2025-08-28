// frontend/src/admin/components/AdminDashboard.jsx

import React,{useEffect,useState} from 'react';
import axios from 'axios';


const AdminDashboard = () => {



  const [counts, setCounts] = useState({
    registration:0,
    professor:0,
    department:0,
    invention:0
  })


  useEffect(() =>{
    const fetchCounts = async() => {
      try{
        const response = await axios.get("http://localhost:5000/api/admin/count");
        setCounts(response.data);
      } catch(err){
        console.error("Error fetching Counts",err);
      }
    }

    fetchCounts();

  }, [])

  // The main JSX, now using dynamic data from the state
  return (
    <div className="dashboard-container">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h3 mb-0">Welcome to the Admin Dashboard</h1>
      </div>
      
      <p className="text-muted mb-4">Hello, admin! Here are the latest statistics.</p>
      
      <div className="row g-4 mb-4">
        {/* Total Students Card */}
        <div className="col-xl-3 col-md-6">
          <div className="card text-center h-100">
            <div className="card-body">
              <div className="text-primary mb-3">
                <i className="bi bi-people fs-1"></i>
              </div>
              <h3 className="card-title fs-2 fw-bold text-dark">{counts.registration}</h3>
              <p className="card-text text-muted">Total Students</p>
            </div>
          </div>
        </div>
        
        {/* Total Professors Card */}
        <div className="col-xl-3 col-md-6">
          <div className="card text-center h-100">
            <div className="card-body">
              <div className="text-success mb-3">
                <i className="bi bi-person-badge fs-1"></i>
              </div>
              <h3 className="card-title fs-2 fw-bold text-dark">{counts.professor}</h3>
              <p className="card-text text-muted">Total Professors</p>
            </div>
          </div>
        </div>
        
        {/* Departments Card */}
        <div className="col-xl-3 col-md-6">
          <div className="card text-center h-100">
            <div className="card-body">
              <div className="text-info mb-3">
                <i className="bi bi-building fs-1"></i>
              </div>
              <h3 className="card-title fs-2 fw-bold text-dark">{counts.department}</h3>
              <p className="card-text text-muted">Departments</p>
            </div>
          </div>
        </div>
        
        {/* Projects Card */}
        <div className="col-xl-3 col-md-6">
          <div className="card text-center h-100">
            <div className="card-body">
              <div className="text-warning mb-3">
                <i className="bi bi-folder fs-1"></i>
              </div>
              <h3 className="card-title fs-2 fw-bold text-dark">{counts.invention}</h3>
              <p className="card-text text-muted">Projects</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;