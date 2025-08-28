import React, { useEffect, useState } from 'react';

export const useViewOnlyAccess = () => {
  const [isViewOnly, setIsViewOnly] = useState(false);
  const [userRole, setUserRole] = useState('owner');

  useEffect(() => {
    const role = localStorage.getItem('userRole') || 'owner';
    const viewOnly = localStorage.getItem('isViewOnly') === 'true';
    
    setUserRole(role);
    setIsViewOnly(viewOnly);
  }, []);

  return { isViewOnly, userRole };
};

export const ViewOnlyWrapper = ({ children, showBanner = true }) => {
  const { isViewOnly } = useViewOnlyAccess();

  if (!showBanner || !isViewOnly) return children;

  return (
    <>
      <div style={{
        backgroundColor: '#fff3cd',
        border: '1px solid #ffeaa7',
        borderRadius: '8px',
        padding: '12px 20px',
        marginBottom: '20px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px'
      }}>
        <i className="bi bi-eye" style={{ fontSize: '20px', color: '#856404' }}></i>
        <div>
          <strong style={{ color: '#856404' }}>View-Only Access</strong>
          <p style={{ margin: '0', fontSize: '14px', color: '#856404' }}>
            You have read-only access to this project. You can view all content but cannot make edits.
          </p>
        </div>
      </div>
      {children}
    </>
  );
};