const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const controller = require('../controllers/scheduleController');

const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `upload_${Date.now()}.xlsx`),
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.xlsx') {
      return cb(Object.assign(new Error('Hanya file .xlsx yang diizinkan'), { status: 400 }));
    }
    cb(null, true);
  },
});

/**
 * @swagger
 * /api/schedules:
 *   get:
 *     summary: Ambil semua jadwal
 *     tags: [Schedules]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Daftar semua jadwal
 */
router.get('/', controller.getAllSchedules);

/**
 * @swagger
 * /api/schedules:
 *   post:
 *     summary: Tambah jadwal baru
 *     tags: [Schedules]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ScheduleInput'
 *     responses:
 *       201:
 *         description: Jadwal berhasil ditambahkan
 *       400:
 *         description: Data tidak lengkap
 *       409:
 *         description: Jadwal bentrok
 */
router.post('/', controller.createSchedule);

/**
 * @swagger
 * /api/schedules/student:
 *   get:
 *     summary: Jadwal siswa berdasarkan kelas dan tanggal
 *     tags: [Siswa]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: query
 *         name: class_code
 *         required: true
 *         schema:
 *           type: string
 *         example: XA01
 *       - in: query
 *         name: date
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         example: "2025-02-10"
 *     responses:
 *       200:
 *         description: Jadwal harian siswa
 */
router.get('/student', controller.getStudentSchedule);

/**
 * @swagger
 * /api/schedules/teacher:
 *   get:
 *     summary: Jadwal mengajar guru dalam periode tertentu beserta total JP
 *     tags: [Guru]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: query
 *         name: teacher_nik
 *         required: true
 *         schema:
 *           type: string
 *         example: "20222029"
 *       - in: query
 *         name: start_date
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         example: "2025-02-10"
 *       - in: query
 *         name: end_date
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         example: "2025-02-14"
 *     responses:
 *       200:
 *         description: Jadwal mengajar dan total JP
 */
router.get('/teacher', controller.getTeacherSchedule);

/**
 * @swagger
 * /api/schedules/report/rekap-jp:
 *   get:
 *     summary: Rekapitulasi JP semua guru (untuk Yayasan)
 *     tags: [Yayasan]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: query
 *         name: start_date
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         example: "2025-02-01"
 *       - in: query
 *         name: end_date
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         example: "2025-02-28"
 *     responses:
 *       200:
 *         description: Rekap JP semua guru
 */
router.get('/report/rekap-jp', controller.getRekapJP);

/**
 * @swagger
 * /api/schedules/upload:
 *   post:
 *     summary: Upload jadwal dari file Excel (.xlsx)
 *     tags: [Excel]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Upload berhasil
 */
router.post('/upload', (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(err.status || 400).json({ error: err.message });
    }
    next();
  });
}, controller.uploadSchedule);

/**
 * @swagger
 * /api/schedules/export:
 *   get:
 *     summary: Export rekap JP pengajar ke Excel
 *     tags: [Excel]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: query
 *         name: start_date
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         example: "2025-02-01"
 *       - in: query
 *         name: end_date
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         example: "2025-02-28"
 *     responses:
 *       200:
 *         description: URL download file Excel
 */
router.get('/export', controller.exportSchedule);

/**
 * @swagger
 * /api/schedules/{id}:
 *   put:
 *     summary: Update jadwal berdasarkan ID
 *     tags: [Schedules]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ScheduleInput'
 *     responses:
 *       200:
 *         description: Jadwal berhasil diupdate
 *       404:
 *         description: Jadwal tidak ditemukan
 */
router.put('/:id', controller.updateSchedule);

/**
 * @swagger
 * /api/schedules/{id}:
 *   delete:
 *     summary: Hapus jadwal berdasarkan ID
 *     tags: [Schedules]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Jadwal berhasil dihapus
 *       404:
 *         description: Jadwal tidak ditemukan
 */
router.delete('/:id', controller.deleteSchedule);

module.exports = router;
