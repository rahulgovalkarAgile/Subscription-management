import express from 'express';
import cors from 'cors';
import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-local-dev';

app.use(cors());
app.use(express.json());

// Auth Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// --- AUTH ROUTES ---
app.post('/api/auth/register', async (req, res) => {
  const { email, password, name } = req.body;
  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) return res.status(400).json({ error: 'Email already in use' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, passwordHash, name }
    });

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) return res.status(400).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
    if (!user) return res.sendStatus(404);
    res.json({ id: user.id, email: user.email, name: user.name });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// --- API ROUTES ---

// Get all data for dashboard
app.get('/api/dashboard', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const employees = await prisma.employee.findMany({
      where: { userId },
      include: { subscriptions: true }
    });
    
    const subscriptions = await prisma.subscription.findMany({
      where: { userId }
    });
    
    // Format the response to match what the frontend expects
    const formattedEmps = employees.map(emp => ({
      id: emp.id.toString(),
      name: emp.name,
      email: emp.email,
      department: emp.department,
      subs: emp.subscriptions.map(s => s.subscriptionId.toString())
    }));
    
    const formattedSubs = subscriptions.map(sub => ({
      id: sub.id.toString(),
      name: sub.name,
      category: sub.category,
      cost: sub.cost,
      totalSeats: sub.totalSeats,
      billing: sub.billing,
      end: sub.end
    }));
    
    res.json({ emps: formattedEmps, subs: formattedSubs });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// Add Subscription
app.post('/api/subscriptions', authenticateToken, async (req, res) => {
  try {
    const sub = await prisma.subscription.create({
      data: {
        userId: req.user.userId,
        ...req.body
      }
    });
    res.json({ id: sub.id.toString(), ...sub });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to add subscription' });
  }
});

// Delete Subscription
app.delete('/api/subscriptions/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    
    // First, verify ownership
    const sub = await prisma.subscription.findUnique({ where: { id } });
    if (!sub || sub.userId !== req.user.userId) return res.sendStatus(403);
    
    await prisma.subscription.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete subscription' });
  }
});

// Add Employee
app.post('/api/employees', authenticateToken, async (req, res) => {
  try {
    const emp = await prisma.employee.create({
      data: {
        userId: req.user.userId,
        ...req.body
      }
    });
    res.json({ id: emp.id.toString(), ...emp });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to add employee' });
  }
});

// Delete Employee
app.delete('/api/employees/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    
    // Verify ownership
    const emp = await prisma.employee.findUnique({ where: { id } });
    if (!emp || emp.userId !== req.user.userId) return res.sendStatus(403);
    
    await prisma.employee.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete employee' });
  }
});

// Bulk Import Employees
app.post('/api/employees/bulk', authenticateToken, async (req, res) => {
  try {
    const employeesData = req.body.map(emp => ({
      userId: req.user.userId,
      ...emp
    }));
    
    const result = await prisma.employee.createMany({
      data: employeesData
    });
    
    res.json({ count: result.count });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to bulk import' });
  }
});

// Assign Subscription to Employee
app.post('/api/assign', authenticateToken, async (req, res) => {
  try {
    const { employeeId, subscriptionId } = req.body;
    
    // Check ownership of both
    const emp = await prisma.employee.findUnique({ where: { id: parseInt(employeeId) } });
    const sub = await prisma.subscription.findUnique({ where: { id: parseInt(subscriptionId) } });
    
    if (!emp || emp.userId !== req.user.userId || !sub || sub.userId !== req.user.userId) {
      return res.sendStatus(403);
    }
    
    await prisma.employeeSubscription.create({
      data: {
        employeeId: parseInt(employeeId),
        subscriptionId: parseInt(subscriptionId)
      }
    });
    
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to assign' });
  }
});

// Unassign Subscription
app.post('/api/unassign', authenticateToken, async (req, res) => {
  try {
    const { employeeId, subscriptionId } = req.body;
    
    // Check ownership
    const emp = await prisma.employee.findUnique({ where: { id: parseInt(employeeId) } });
    if (!emp || emp.userId !== req.user.userId) return res.sendStatus(403);
    
    await prisma.employeeSubscription.delete({
      where: {
        employeeId_subscriptionId: {
          employeeId: parseInt(employeeId),
          subscriptionId: parseInt(subscriptionId)
        }
      }
    });
    
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to unassign' });
  }
});

// Serve Static Files (Frontend)
const distPath = path.join(__dirname, '../dist');
app.use(express.static(distPath));

// Catch-all route to serve the frontend (for SPA routing)
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) return; // Don't intercept API calls
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
