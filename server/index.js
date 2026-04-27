import express from 'express';
import cors from 'cors';
import pkg from '@prisma/client';
const { PrismaClient } = pkg;
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import cron from 'node-cron';



const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-local-dev';

app.use(cors());
app.use(express.json());

// --- Email Setup ---
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_PORT === '465',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  },
  tls: {
    ciphers: 'SSLv3',
    rejectUnauthorized: false
  }
});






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
app.put('/api/subscriptions/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, category, cost, totalSeats, billing, end } = req.body;
    
    // Verify ownership
    const existing = await prisma.subscription.findUnique({ where: { id } });
    if (!existing || existing.userId !== req.user.userId) return res.sendStatus(403);
    
    const updated = await prisma.subscription.update({
      where: { id },
      data: {
        name,
        category,
        cost: parseFloat(cost),
        totalSeats: parseInt(totalSeats),
        billing,
        end,
        lastAlertSent: null // Reset alert history for renewal
      }
    });
    
    res.json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update subscription' });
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

// --- EMAIL ROUTES ---

// Send Renewal Alert to ITS
app.post('/api/admin/send-renewal-alert', authenticateToken, async (req, res) => {
  try {
    const { subscriptionId } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
    const itsEmail = user?.itsEmail;
    
    if (!itsEmail) return res.status(400).json({ error: 'No recipient email configured in settings.' });
    
    console.log(`[Email] Manual alert triggered for sub ${subscriptionId} -> ${itsEmail}`);



    
    const sub = await prisma.subscription.findUnique({
      where: { id: parseInt(subscriptionId) },
      include: { user: true }
    });
    
    if (!sub || sub.userId !== req.user.userId) return res.sendStatus(403);
    
    // Get assigned employees
    const assignments = await prisma.employeeSubscription.findMany({
      where: { subscriptionId: sub.id },
      include: { employee: true }
    });
    const employees = assignments.map(a => a.employee);
    
    const userLines = employees.map(u => `<li>${u.name} (${u.email}) - ${u.department}</li>`).join('');
    
    const mailOptions = {
      from: process.env.SMTP_FROM || 'noreply@procentris.com',
      to: itsEmail,
      subject: `RENEWAL ALERT: ${sub.name} subscription expiring soon`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; border: 1px solid #eee; padding: 20px;">
          <h2 style="color: #534AB7;">SaaS Renewal Notification</h2>
          <p>This is an automated alert for the upcoming renewal of <b>${sub.name}</b>.</p>
          <hr/>
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr><td style="padding: 8px 0; color: #666;">Category:</td><td style="font-weight: 600;">${sub.category}</td></tr>
            <tr><td style="padding: 8px 0; color: #666;">Renewal Date:</td><td style="font-weight: 600; color: #dc2626;">${sub.end}</td></tr>
            <tr><td style="padding: 8px 0; color: #666;">Cost (${sub.billing}):</td><td style="font-weight: 600;">₹${sub.cost.toLocaleString()}</td></tr>
            <tr><td style="padding: 8px 0; color: #666;">Seats Used:</td><td style="font-weight: 600;">${employees.length} / ${sub.totalSeats}</td></tr>
          </table>
          <hr/>
          <h3 style="color: #374151; font-size: 16px;">Assigned Users:</h3>
          <ul style="font-size: 13px; line-height: 1.6; color: #444;">
            ${userLines || '<li>None assigned</li>'}
          </ul>
          <p style="font-size: 13px; color: #666; margin-top: 20px;">
            Please review if this subscription is still required or if any seat adjustments are needed.
          </p>
          <hr/>
          <p style="color: #888; font-size: 11px; margin-top: 20px;">SaaS Subscription Tracker - Automated Notification</p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    res.json({ success: true, message: 'Alert sent to ITS' });
  } catch (error) {
    console.error('[Email] Error sending renewal alert:', error);
    res.status(500).json({ error: 'Failed to send email alert' });
  }
});

// Helper for automated alerts
async function sendAutomatedAlert(sub, threshold) {
  const user = await prisma.user.findUnique({ where: { id: sub.userId } });
  const itsEmail = user?.itsEmail;
  
  if (!itsEmail) {
    console.error(`[Cron] Skipping alert for ${sub.name}: No ITS email configured for user ${sub.userId}`);
    return;
  }

  console.log(`[Cron] Sending ${threshold}-day alert for ${sub.name} -> ${itsEmail}`);

  const assignments = await prisma.employeeSubscription.findMany({
    where: { subscriptionId: sub.id },
    include: { employee: true }
  });
  const employees = assignments.map(a => a.employee);
  const userLines = employees.map(u => `<li>${u.name} (${u.email}) - ${u.department}</li>`).join('');

  const mailOptions = {
    from: process.env.SMTP_FROM || 'noreply@procentris.com',
    to: itsEmail,
    subject: `[${threshold} DAYS] RENEWAL ALERT: ${sub.name}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; border: 1px solid #eee; padding: 20px;">
        <h2 style="color: #dc2626;">Automated Renewal Alert: ${threshold} Days Left</h2>
        <p>This is an automated notification for the upcoming renewal of <b>${sub.name}</b>.</p>
        <hr/>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr><td style="padding: 8px 0; color: #666;">Category:</td><td style="font-weight: 600;">${sub.category}</td></tr>
          <tr><td style="padding: 8px 0; color: #666;">Renewal Date:</td><td style="font-weight: 600; color: #dc2626;">${sub.end}</td></tr>
          <tr><td style="padding: 8px 0; color: #666;">Cost (${sub.billing}):</td><td style="font-weight: 600;">₹${sub.cost.toLocaleString()}</td></tr>
          <tr><td style="padding: 8px 0; color: #666;">Seats Used:</td><td style="font-weight: 600;">${employees.length} / ${sub.totalSeats}</td></tr>
        </table>
        <hr/>
        <h3 style="color: #374151; font-size: 16px;">Assigned Users:</h3>
        <ul style="font-size: 13px; line-height: 1.6; color: #444;">
          ${userLines || '<li>None assigned</li>'}
        </ul>
        <hr/>
        <p style="color: #888; font-size: 11px; margin-top: 20px;">SaaS Subscription Tracker - Automated ${threshold}-Day Alert</p>
      </div>
    `
  };

  await transporter.sendMail(mailOptions);
  
  await prisma.subscription.update({
    where: { id: sub.id },
    data: { lastAlertSent: threshold }
  });
}

// Daily check function
async function checkRenewals() {
  console.log('[Cron] Checking for renewals...');
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const subs = await prisma.subscription.findMany();
  const thresholds = [60, 30, 15, 7, 1];

  for (const sub of subs) {
    const endDate = new Date(sub.end);
    endDate.setHours(0, 0, 0, 0);
    
    const diffTime = endDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) continue; // Already expired

    // Find the highest threshold that we are currently at or below
    // and that we haven't already sent an alert for.
    for (const t of thresholds) {
      if (diffDays <= t) {
        // If we haven't sent an alert for this threshold yet (lastAlertSent is null or > t)
        if (sub.lastAlertSent === null || sub.lastAlertSent > t) {
          console.log(`[Cron] Sending ${t}-day alert for ${sub.name}`);
          try {
            await sendAutomatedAlert(sub, t);
          } catch (err) {
            console.error(`[Cron] Failed to send alert for ${sub.name}:`, err);
          }
          break; // Only send one alert per sub per check
        }
      }
    }
  }
}

// Schedule: Daily at 10:00 AM
cron.schedule('0 10 * * *', checkRenewals);

// Run a check on startup
setTimeout(checkRenewals, 5000);


// Test SMTP Configuration
app.post('/api/admin/test-email', authenticateToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
    const itsEmail = user?.itsEmail;

    if (!itsEmail) return res.status(400).json({ error: 'Please save a recipient email first.' });

    console.log(`[Email] Test email requested -> ${itsEmail}`);

    const mailOptions = {
      from: process.env.SMTP_FROM || 'noreply@procentris.com',
      to: itsEmail,

      subject: 'SMTP Configuration Test - SaaS Tracker',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; border: 1px solid #eee; padding: 20px;">
          <h2 style="color: #534AB7;">SMTP Connection Successful</h2>
          <p>Your email configuration for the <b>SaaS Subscription Tracker</b> is working correctly!</p>
          <hr/>
          <p style="color: #888; font-size: 11px; margin-top: 20px;">SaaS Subscription Tracker - Test Notification</p>
        </div>
      `
    };
    await transporter.sendMail(mailOptions);
    res.json({ success: true, message: 'Test email sent to ' + itsEmail });
  } catch (error) {
    console.error('[Email] SMTP Test Failed:', error);
    res.status(500).json({ error: 'SMTP Test Failed: ' + error.message });
  }
});

app.get('/api/admin/settings', authenticateToken, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
  res.json({ itsEmail: user?.itsEmail || '' });
});


app.post('/api/admin/settings', authenticateToken, async (req, res) => {
  const { itsEmail } = req.body;
  if (itsEmail) {
    await prisma.user.update({
      where: { id: req.user.userId },
      data: { itsEmail }
    });
    res.json({ success: true, message: 'Settings updated' });
  } else {
    res.status(400).json({ error: 'Invalid email' });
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
