// This assumes you have an auth middleware that attaches user info to req.user
const authMiddleware = require('../middleware/authMiddleware'); 
const roleMiddleware = require('../middleware/roleMiddleware');

// Add a new route
router.get(
  '/professor/projects',
  authMiddleware,
  roleMiddleware('professor', 'admin'), // Protect this route
  projectController.getProjectsForProfessor
);