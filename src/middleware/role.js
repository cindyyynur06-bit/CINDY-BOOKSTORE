const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Unauthorized - No user data'
        });
      }

      if (!req.user.role) {
        return res.status(403).json({
          success: false,
          error: 'User role not found'
        });
      }

      if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          error: `Access denied. Role ${req.user.role} not allowed. Required: ${allowedRoles.join(', ')}`
        });
      }

      next();
    } catch (error) {
      console.error('Role middleware error:', error);
      return res.status(500).json({
        success: false,
        error: 'Internal server error in role check'
      });
    }
  };
};

module.exports = requireRole;