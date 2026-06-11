const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Jadwal Pelajaran Sekolah',
      version: '1.0.0',
      description: `
REST API untuk Sistem Jadwal Pelajaran Sekolah.

**Autentikasi:** Semua endpoint memerlukan header \`x-api-key: SECRET123\`

**Kelompok Pengguna:**
- **Siswa** – Melihat jadwal per kelas dan tanggal
- **Guru** – Melihat jadwal mengajar dan total JP
- **Yayasan** – Rekap JP semua guru, export Excel
      `,
      contact: {
        name: 'Admin Sekolah',
      },
    },
    servers: [
      {
        url: process.env.BASE_URL || 'https://jadwal-sekolah-api-production.up.railway.app',
        description: 'Server aktif',
      },
    ],
    components: {
      securitySchemes: {
        ApiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'x-api-key',
        },
      },
      schemas: {
        ScheduleInput: {
          type: 'object',
          required: [
            'class_code', 'class_name', 'subject_code', 'teacher_nik',
            'teacher_name', 'date', 'jam_ke', 'time_start', 'time_end',
          ],
          properties: {
            class_code: { type: 'string', example: 'XA01' },
            class_name: { type: 'string', example: 'X-A' },
            subject_code: { type: 'string', example: 'CHEM' },
            teacher_nik: { type: 'string', example: '20222029' },
            teacher_name: { type: 'string', example: 'Najdin Aqmarina, S.Pd.' },
            date: { type: 'string', format: 'date', example: '2025-02-10' },
            jam_ke: { type: 'integer', example: 2 },
            time_start: { type: 'string', example: '08:40:00' },
            time_end: { type: 'string', example: '09:20:00' },
          },
        },
        Schedule: {
          allOf: [
            { $ref: '#/components/schemas/ScheduleInput' },
            {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
              },
            },
          ],
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
    security: [{ ApiKeyAuth: [] }],
    tags: [
      { name: 'Schedules', description: 'CRUD Jadwal Pelajaran' },
      { name: 'Siswa', description: 'Endpoint untuk Frontend Siswa' },
      { name: 'Guru', description: 'Endpoint untuk Frontend Guru' },
      { name: 'Yayasan', description: 'Endpoint untuk Frontend Yayasan' },
      { name: 'Excel', description: 'Upload & Export Excel' },
    ],
  },
  apis: ['./src/routes/*.js'],
};

module.exports = swaggerJsdoc(options);
