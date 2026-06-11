// MediConnect Plus Backend API Server
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bcryptjs = require('bcryptjs');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors({ origin: '*' })); // Allow all origins for development
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// MySQL Connection Pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'Akhil@1999',
  database: process.env.DB_NAME || 'mediconnect_plus',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Utility function to generate ID
function generateId() {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Simple JWT-like token generator
function generateToken(user) {
  return `mock-jwt-${user.id}-${Date.now()}`;
}

// Middleware to verify token
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  // For now, just accept any token (mock implementation)
  next();
};

// Helper to safely parse JSON
function safeJsonParse(value, defaultValue = null) {
  if (!value) return defaultValue;
  try {
    return typeof value === 'string' ? JSON.parse(value) : value;
  } catch {
    return defaultValue;
  }
}

// ========================
// AUTH ROUTES
// ========================

// POST /api/auth/register
app.post('/api/auth/register', async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      blood_group,
      bloodGroup,
      dob,
      specialization,
      qualifications,
      consultation_fee,
      consultationFee,
      availability,
    } = req.body;

    // Validate required fields
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Use consultationFee if provided, otherwise consultation_fee
    const finalConsultationFee = consultationFee || consultation_fee;
    // Use bloodGroup if provided, otherwise blood_group
    const finalBloodGroup = bloodGroup || blood_group;

    // Hash password
    const password_hash = await bcryptjs.hash(password, 10);
    const id = generateId();

    // Prepare insert based on role
    let query = '';
    let values = [];

    if (role === 'Doctor') {
      query = `
        INSERT INTO users 
        (id, name, email, password_hash, role, phone, dob, specialization, qualifications, consultation_fee, availability, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;
      // Handle qualifications - if array, convert to string; if string, keep as is
      const qualsValue = Array.isArray(qualifications) ? qualifications.join(', ') : (qualifications || null);
      values = [
        id,
        name,
        email,
        password_hash,
        role,
        phone || null,
        dob || null,
        specialization || null,
        qualsValue,
        finalConsultationFee || 0,
        JSON.stringify(availability || []),
      ];
    } else if (role === 'Blood Donor') {
      query = `
        INSERT INTO users 
        (id, name, email, password_hash, role, phone, dob, blood_group, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;
      values = [id, name, email, password_hash, role, phone || null, dob || null, finalBloodGroup || null];
    } else {
      query = `
        INSERT INTO users 
        (id, name, email, password_hash, role, phone, dob, blood_group, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;
      values = [id, name, email, password_hash, role, phone || null, dob || null, finalBloodGroup || null];
    }

    await connection.query(query, values);

    const token = generateToken({ id, email, role });
    
    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id, name, email, role },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: error.message || 'Registration failed' });
  } finally {
    connection.release();
  }
});

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Find user by email
    const [rows] = await connection.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = rows[0];

    // Verify password
    const passwordMatch = await bcryptjs.compare(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = generateToken(user);

    // Return user data with parsed JSON fields
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        blood_group: user.blood_group,
        dob: user.dob,
        specialization: user.specialization,
        qualifications: user.qualifications || null,
        consultation_fee: user.consultation_fee,
        credits: user.credits,
        last_donation_date: user.last_donation_date,
        availability: safeJsonParse(user.availability, []),
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message || 'Login failed' });
  } finally {
    connection.release();
  }
});

// ========================
// USER ROUTES (Protected)
// ========================

// GET /api/users
app.get('/api/users', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const [rows] = await connection.query('SELECT * FROM users');

    const users = rows.map(user => ({
      ...user,
      availability: safeJsonParse(user.availability, []),
      qualifications: safeJsonParse(user.qualifications),
    }));

    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch users' });
  } finally {
    connection.release();
  }
});

// PATCH /api/users/:id/availability
app.patch('/api/users/:id/availability', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const { id } = req.params;
    const { slots } = req.body;

    if (!Array.isArray(slots)) {
      return res.status(400).json({ error: 'Slots must be an array' });
    }

    await connection.query(
      'UPDATE users SET availability = ?, updated_at = NOW() WHERE id = ?',
      [JSON.stringify(slots), id]
    );

    res.json({ message: 'Availability updated successfully' });
  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({ error: error.message || 'Failed to update availability' });
  } finally {
    connection.release();
  }
});

// ========================
// APPOINTMENT ROUTES (Protected)
// ========================

// GET /api/appointments
app.get('/api/appointments', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const [rows] = await connection.query('SELECT * FROM appointments');
    res.json(rows);
  } catch (error) {
    console.error('Get appointments error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch appointments' });
  } finally {
    connection.release();
  }
});

// POST /api/appointments
app.post('/api/appointments', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const {
      id,
      patientId,
      doctorId,
      patientName,
      doctorName,
      doctorSpecialization,
      patient_name,
      doctor_name,
      doctor_specialization,
      date,
      time,
      status,
    } = req.body;

    // Handle both camelCase and snake_case
    const finalPatientId = patientId;
    const finalDoctorId = doctorId;
    const finalPatientName = patientName || patient_name || 'Unknown';
    let finalDoctorName = doctorName || doctor_name;
    let finalDoctorSpec = doctorSpecialization || doctor_specialization;
    let consultationFee = null;

    // Fetch doctor info from database to ensure accuracy
    const [doctorRows] = await connection.query(
      'SELECT id, name, specialization, consultation_fee FROM users WHERE id = ?',
      [finalDoctorId]
    );

    if (doctorRows && doctorRows.length > 0) {
      const doctor = doctorRows[0];
      finalDoctorName = doctor.name;
      finalDoctorSpec = doctor.specialization;
      consultationFee = doctor.consultation_fee;
    }

    if (!id || !finalPatientId || !finalDoctorId || !date || !time) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    await connection.query(
      `INSERT INTO appointments 
       (id, patient_id, doctor_id, patient_name, doctor_name, doctor_specialization, consultation_fee, date, time, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [id, finalPatientId, finalDoctorId, finalPatientName, finalDoctorName, finalDoctorSpec, consultationFee, date, time, status || 'Pending']
    );

    res.status(201).json({ message: 'Appointment created successfully', id });
  } catch (error) {
    console.error('Create appointment error:', error);
    res.status(500).json({ error: error.message || 'Failed to create appointment' });
  } finally {
    connection.release();
  }
});

// PATCH /api/appointments/:id/status
app.patch('/api/appointments/:id/status', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status required' });
    }

    await connection.query(
      'UPDATE appointments SET status = ?, updated_at = NOW() WHERE id = ?',
      [status, id]
    );

    res.json({ message: 'Appointment status updated successfully', status });
  } catch (error) {
    console.error('Update appointment status error:', error);
    res.status(500).json({ error: error.message || 'Failed to update appointment' });
  } finally {
    connection.release();
  }
});

// ========================
// PRESCRIPTION ROUTES (Protected)
// ========================

// GET /api/prescriptions
app.get('/api/prescriptions', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const [rows] = await connection.query('SELECT * FROM prescriptions');

    const prescriptions = rows.map(pres => ({
      ...pres,
      medicines: safeJsonParse(pres.medicines, []),
    }));

    res.json(prescriptions);
  } catch (error) {
    console.error('Get prescriptions error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch prescriptions' });
  } finally {
    connection.release();
  }
});

// POST /api/prescriptions
app.post('/api/prescriptions', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const { id, appointmentId, doctor_name, patient_name, date, notes, medicines } = req.body;

    if (!id || !doctor_name || !patient_name || !date) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    await connection.query(
      `INSERT INTO prescriptions 
       (id, appointment_id, doctor_name, patient_name, date, notes, medicines, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [id, appointmentId || 'manual', doctor_name, patient_name, date, notes || null, JSON.stringify(medicines || [])]
    );

    res.status(201).json({ message: 'Prescription created successfully', id });
  } catch (error) {
    console.error('Create prescription error:', error);
    res.status(500).json({ error: error.message || 'Failed to create prescription' });
  } finally {
    connection.release();
  }
});

// ========================
// BLOOD INVENTORY ROUTES (Protected)
// ========================

// GET /api/inventory
app.get('/api/inventory', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const [rows] = await connection.query('SELECT * FROM blood_inventory ORDER BY blood_type');
    res.json(rows);
  } catch (error) {
    console.error('Get inventory error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch inventory' });
  } finally {
    connection.release();
  }
});

// PUT /api/inventory
app.put('/api/inventory', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const { bloodType, units } = req.body;

    if (!bloodType || units === undefined) {
      return res.status(400).json({ error: 'Blood type and units required' });
    }

    await connection.query(
      'UPDATE blood_inventory SET units = ?, updated_at = NOW() WHERE blood_type = ?',
      [units, bloodType]
    );

    res.json({ message: 'Inventory updated successfully', bloodType, units });
  } catch (error) {
    console.error('Update inventory error:', error);
    res.status(500).json({ error: error.message || 'Failed to update inventory' });
  } finally {
    connection.release();
  }
});

// ========================
// BLOOD DRIVE ROUTES (Protected)
// ========================

// GET /api/drives
app.get('/api/drives', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const [rows] = await connection.query('SELECT * FROM blood_drives ORDER BY date DESC');
    res.json(rows);
  } catch (error) {
    console.error('Get drives error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch blood drives' });
  } finally {
    connection.release();
  }
});

// POST /api/drives
app.post('/api/drives', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const { id, name, location, date, start_time, end_time, slots_available } = req.body;

    if (!id || !name || !location || !date || !start_time || !end_time || slots_available === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    await connection.query(
      `INSERT INTO blood_drives 
       (id, name, location, date, start_time, end_time, slots_available, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [id, name, location, date, start_time, end_time, slots_available]
    );

    res.status(201).json({ message: 'Blood drive created successfully', id });
  } catch (error) {
    console.error('Create drive error:', error);
    res.status(500).json({ error: error.message || 'Failed to create blood drive' });
  } finally {
    connection.release();
  }
});

// ========================
// DONATION ROUTES (Protected)
// ========================

// GET /api/donations
app.get('/api/donations', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const [rows] = await connection.query('SELECT * FROM donations ORDER BY date DESC');
    res.json(rows);
  } catch (error) {
    console.error('Get donations error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch donations' });
  } finally {
    connection.release();
  }
});

// POST /api/donations/record
app.post('/api/donations/record', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const { donorId, bloodGroup } = req.body;

    if (!donorId || !bloodGroup) {
      return res.status(400).json({ error: 'Donor ID and blood group required' });
    }

    const donationId = generateId();
    const today = new Date().toISOString().split('T')[0];

    // Start transaction
    await connection.beginTransaction();

    try {
      // 1. Insert donation record
      await connection.query(
        `INSERT INTO donations 
         (id, donor_id, drive_name, location, date, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [donationId, donorId, 'Self Donation', 'Clinic', today, 'Completed']
      );

      // 2. Update credits and last_donation_date
      await connection.query(
        'UPDATE users SET credits = credits + 50, last_donation_date = NOW() WHERE id = ?',
        [donorId]
      );

      // 3. Increment blood inventory
      await connection.query(
        'UPDATE blood_inventory SET units = units + 1, updated_at = NOW() WHERE blood_type = ?',
        [bloodGroup]
      );

      // 4. Insert notification
      const notifId = generateId();
      const message = `Thank you for donating! You have earned 50 credits.`;
      await connection.query(
        `INSERT INTO notifications 
         (id, user_id, message, date, is_read, created_at)
         VALUES (?, ?, ?, NOW(), FALSE, NOW())`,
        [notifId, donorId, message]
      );

      await connection.commit();

      res.status(201).json({
        message: 'Donation recorded successfully',
        donation: { id: donationId, donorId, bloodGroup, status: 'Completed' },
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  } catch (error) {
    console.error('Record donation error:', error);
    res.status(500).json({ error: error.message || 'Failed to record donation' });
  } finally {
    connection.release();
  }
});

// ========================
// NOTIFICATION ROUTES (Protected)
// ========================

// GET /api/notifications
app.get('/api/notifications', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const userId = req.query.user_id;
    let query = 'SELECT * FROM notifications';
    let params = [];

    if (userId) {
      query += ' WHERE user_id = ?';
      params.push(userId);
    }

    query += ' ORDER BY date DESC';

    const [rows] = await connection.query(query, params);
    res.json(rows);
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch notifications' });
  } finally {
    connection.release();
  }
});

// PATCH /api/notifications/:id/read
app.patch('/api/notifications/:id/read', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    const { id } = req.params;

    await connection.query(
      'UPDATE notifications SET is_read = TRUE WHERE id = ?',
      [id]
    );

    res.json({ message: 'Notification marked as read' });
  } catch (error) {
    console.error('Update notification error:', error);
    res.status(500).json({ error: error.message || 'Failed to update notification' });
  } finally {
    connection.release();
  }
});

// ========================
// Health Check
// ========================

app.get('/health', (req, res) => {
  res.json({ status: 'Server is running', port: process.env.PORT || 8001 });
});

// ========================
// Error Handling
// ========================

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ========================
// Start Server
// ========================

const PORT = process.env.PORT || 8002;
app.listen(PORT, '127.0.0.1', () => {
  console.log(`🚀 MediConnect Plus Backend Server running on http://localhost:${PORT}`);
  console.log(`📡 API Base URL: http://localhost:${PORT}/api`);
  console.log(`🗄️  Database: ${process.env.DB_NAME || 'mediconnect_plus'}`);
  console.log(`✅ CORS enabled for all origins (development mode)`);
});
