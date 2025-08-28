import { useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';

const useAuth = () => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        try {
            // Check for regular user token
            const userToken = localStorage.getItem('token');
            // Check for admin token
            const adminToken = localStorage.getItem('adminToken');
            
            if (adminToken) {
                const decodedUser = jwtDecode(adminToken);
                setUser(decodedUser);
            } else if (userToken) {
                const decodedUser = jwtDecode(userToken);
                setUser(decodedUser);
            }
        } catch (error) {
            console.error("Invalid or expired token:", error);
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    return { user, loading };
};

export default useAuth;