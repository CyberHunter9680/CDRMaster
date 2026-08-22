import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { db } from './db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_police_cyber_key_2026_!#';

export function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      badgeNumber: user.badgeNumber || '',
      department: user.department || ''
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing or invalid token' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Unauthorized: Token expired or invalid' });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Admin access required' });
  }
  next();
}

export async function loginUser(email, password) {
  const user = await db.getUserByEmail(email);
  if (!user) {
    return { success: false, error: 'Officer or Admin not found with this email' };
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return { success: false, error: 'Invalid password credentials' };
  }

  const token = generateToken(user);
  return {
    success: true,
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      badgeNumber: user.badgeNumber,
      department: user.department
    }
  };
}

export async function registerUser({ name, email, password, role = 'officer', badgeNumber = '', department = '' }) {
  const existing = await db.getUserByEmail(email);
  if (existing) {
    return { success: false, error: 'User already registered with this email' };
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const newUser = {
    id: 'usr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
    name,
    email,
    password: hashedPassword,
    role: role === 'admin' ? 'admin' : 'officer',
    badgeNumber: badgeNumber || `IO-${Math.floor(1000 + Math.random() * 9000)}`,
    department: department || 'Investigation Branch',
    createdAt: new Date().toISOString()
  };

  await db.createUser(newUser);
  await db.addAuditLog('USER_REGISTERED', newUser.name, `New ${newUser.role} account created for ${newUser.email}`);

  const token = generateToken(newUser);
  return {
    success: true,
    token,
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      badgeNumber: newUser.badgeNumber,
      department: newUser.department
    }
  };
}
