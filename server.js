const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;
// Hardcoded weight value applied at API level
const HARDCODED_WEIGHT = 325.2;

// Middleware
app.use(cors());
app.use(express.json());

// PostgreSQL connection
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'arduino_data',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// Create table if it doesn't exist
const createTableQuery = `
  CREATE TABLE IF NOT EXISTS sensor_data (
    id SERIAL PRIMARY KEY,
    sensor_id VARCHAR(100),
    data JSONB NOT NULL,
    received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
`;

// Initialize database
async function initDatabase() {
  try {
    await pool.query(createTableQuery);
    console.log('Database table initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
  }
}

// Routes

app.post('/data', async (req, res) => {
  try {
    const jsonData = req.body;
    // Overwrite/assign hardcoded weight
    jsonData.weight = HARDCODED_WEIGHT;
    
    // Extract sensor_id if present in the data, otherwise use null
    const sensorId = jsonData.sensor_id || null;
    
    // Insert data into database and return full row
    const query = 'INSERT INTO sensor_data (sensor_id, data) VALUES ($1, $2) RETURNING id, sensor_id, data, received_at';
    const values = [sensorId, JSON.stringify(jsonData)];
    
    const result = await pool.query(query, values);
    const insertedRow = result.rows[0];
    
    console.log('Data received and stored:', insertedRow);

    res.status(200).json({
      success: true,
      message: 'Data received and stored successfully',
      row: insertedRow
    });
    
  } catch (error) {
    console.error('Error storing data:', error);
    res.status(500).json({
      success: false,
      message: 'Error storing data',
      error: error.message
    });
  }
});

// New: Get the most recent row
app.get('/latest', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, sensor_id, data, received_at FROM sensor_data ORDER BY received_at DESC, id DESC LIMIT 1'
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'No data found' });
    }
    res.json({ success: true, row: result.rows[0] });
  } catch (error) {
    console.error('Error retrieving latest row:', error);
    res.status(500).json({ success: false, message: 'Error retrieving latest row', error: error.message });
  }
});

// Optional: Get all data (for testing purposes)
app.get('/data', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM sensor_data ORDER BY received_at DESC LIMIT 100');
    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('Error retrieving data:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving data',
      error: error.message
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});

// Start server
async function startServer() {
  await initDatabase();
  
  app.listen(port, () => {
    console.log(`Arduino data server running on port ${port}`);
    console.log(`POST data to: http://localhost:${port}/data`);
    console.log(`View data at: http://localhost:${port}/data`);
    console.log(`Health check: http://localhost:${port}/health`);
  });
}

startServer().catch(console.error);
