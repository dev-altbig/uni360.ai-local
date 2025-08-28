// backend/routes/adminRoutes.js

const express = require("express");
const router = express.Router();

// Import all the models we need to query
const Registration = require("../models/Registration");
const Department = require("../models/Department");
const Invention = require("../models/Invention");

// @route   GET /api/admin/stats
// @desc    Get dashboard statistics (student, professor, department, project counts)
// @access  Private (should be protected by admin middleware in a real app)
router.get("/stats", async (req, res) => {
  try {
    // We use Promise.all to run all our database queries in parallel for maximum efficiency.
    const [studentCount, professorCount, departmentCount, projectCount] =
      await Promise.all([
        Registration.countDocuments({ role: "student" }), // Count users with role 'student'
        Registration.countDocuments({ role: "professor" }), // Count users with role 'professor'
        Department.countDocuments(), // Count all documents in the Department collection
        Invention.countDocuments(), // Count all documents in the Invention collection
      ]);

    // Send all the counts back in a single JSON object
    res.json({
      studentCount,
      professorCount,
      departmentCount,
      projectCount,
    });
  } catch (error) {
    console.error("Error fetching admin dashboard stats:", error);
    res.status(500).json({ error: "Failed to fetch dashboard statistics" });
  }
});

module.exports = router;