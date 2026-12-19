import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { db } from '../db/database.js';

export function authenticate(req, res, next) {
  let token = null;

  // Check HTTP-only cookie
  if (req.cookies && req.cookies.auth_token) {
    token = req.cookies.auth_token;
  }
  // Check Authorization header
  else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. No session token provided.'
    });
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const stmt = db.prepare('SELECT id, username, email, full_name, role FROM users WHERE id = ?');
    const user = stmt.get(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid session. User no longer exists.'
      });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Session expired or invalid token.'
    });
  }
}

export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have permission to access this resource.'
      });
    }
    next();
  };
}
