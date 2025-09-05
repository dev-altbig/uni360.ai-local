const Registration = require("./Registration");
const Professor = require("./Professor");
const Department = require("./Department"); // <-- IMPORTANT: Add this import

const loginUser = async (role, identifier, password) => {
  try {
    let user;
    const email = identifier; 

    if (role === 'student') {
        user = await Registration.findOne({ email: email });
        if (!user || user.password !== password) {
            throw new Error("Invalid email or password");
        }
        return {
            id: user.u_id,
            name: user.name,
            email: user.email,
            department: user.department, // Student department object is already complete
            role: user.role
        };

    } else if (role === 'professor') {
        user = await Professor.findOne({ email: email });
        if (!user || user.password !== password) {
            throw new Error("Invalid email or password");
        }
        
        // ******** THIS IS THE FIX ********
        // After finding the professor, find their department name
        const department = await Department.findOne({ dep_id: user.dep_id });
        // ********************************

        return {
            id: user.professor_id,
            name: user.professor_name,
            email: user.email,
            // Create a complete department object, just like the student's
            department: {
                dep_id: user.dep_id,
                dep_name: department ? department.dep_name : 'N/A' // Use the found name
            },
            role: user.role
        };
    } else {
        throw new Error("Invalid role specified.");
    }
  } catch (error) {
    throw new Error(error.message);
  }
};

module.exports = {
  loginUser,
};