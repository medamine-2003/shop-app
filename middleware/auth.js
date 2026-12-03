const jwt = require('jsonwebtoken');

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function requireUser(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(token, process.env.USER_JWT_SECRET);
    if (payload.role !== 'user') {
      return res.status(403).json({ error: 'Customer account required' });
    }
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired customer token' });
  }
}

function requireStaff(allowedRoles = ['support', 'admin']) {
  return (req, res, next) => {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Staff authentication required' });
    }
    try {
      const payload = jwt.verify(token, process.env.STAFF_JWT_SECRET);
      if (!allowedRoles.includes(payload.role)) {
        return res.status(403).json({ error: 'Insufficient staff permissions' });
      }
      req.staff = payload;
      next();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired staff token' });
    }
  };
}

function requireUserOrStaff(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(token, process.env.USER_JWT_SECRET);
    req.auth = { ...payload, scope: 'user' };
    return next();
  } catch {
    // Try staff secret next
  }
  try {
    const payload = jwt.verify(token, process.env.STAFF_JWT_SECRET);
    if (payload.role === 'support' || payload.role === 'admin') {
      req.auth = { ...payload, scope: 'staff' };
      return next();
    }
  } catch {
    // Fall through to 401
  }
  return res.status(401).json({ error: 'Invalid or expired token' });
}

module.exports = {
  requireUser,
  requireStaff,
  requireUserOrStaff,
};
