require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const swaggerUi = require('swagger-ui-express');

['reports', 'uploads'].forEach(dir => {
  const p = path.join(__dirname, dir);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});
const swaggerSpec = require('./src/swagger/swagger');
const apiKeyAuth = require('./src/middleware/auth');
const scheduleRoutes = require('./src/routes/schedules');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use('/reports', express.static(path.join(__dirname, 'reports')));
app.use(express.static(path.join(__dirname, 'public')));

// Swagger docs (tidak perlu auth)
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'API Jadwal Sekolah',
  swaggerOptions: {
    persistAuthorization: true,
  },
}));

// Health check JSON (tidak perlu auth)
app.get('/health', (req, res) => {
  res.json({
    message: 'API Jadwal Pelajaran Sekolah berjalan',
    docs: `${process.env.BASE_URL || `http://localhost:${PORT}`}/api-docs`,
    version: '1.0.0',
  });
});

// API routes (semua dilindungi API Key)
app.use('/api/schedules', apiKeyAuth, scheduleRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`Server berjalan di port ${PORT}`);
  console.log(`Frontend    : http://localhost:${PORT}/`);
  console.log(`Swagger docs: http://localhost:${PORT}/api-docs`);
});

module.exports = app;
