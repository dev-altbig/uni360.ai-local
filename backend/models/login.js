// Update login function to compare plain text passwords
const Registration = require("./Registration");

const loginUser = async (email, password) => {
  try {
    const user = await Registration.findOne({ email });
    if (!user) {
      throw new Error("Invalid credentials");
    }
    
    // CHANGED: Direct comparison for plain text password
    if (password !== user.password) {
      throw new Error("Invalid credentials");
    }
    
    return user;
  } catch (error) {
    throw new Error(error.message);
  }
};

module.exports = {
  loginUser,
};