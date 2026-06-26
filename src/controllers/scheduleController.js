const { randomUUID } = require('crypto');
const pool = require('../config/database');
const { parseExcel, generateExportExcel } = require('../utils/excel');
const path = require('path');
const fs = require('fs');

function formatDate(val) {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().split('T')[0];
  return String(val);
}

function formatRow(row) {
  if (!row) return row;
  return { ...row, date: formatDate(row.date) };
}

// GET /api/schedules
async function getAllSchedules(req, res) {
  try {
    const result = await pool.query(
      'SELECT * FROM schedules ORDER BY date ASC, jam_ke ASC'
    );
    res.json(result.rows.map(formatRow));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/schedules
async function createSchedule(req, res) {
  const {
    class_code, class_name, subject_code, teacher_nik,
    teacher_name, date, jam_ke, time_start, time_end,
  } = req.body;

  if (!class_code || !class_name || !subject_code || !teacher_nik ||
      !teacher_name || !date || !jam_ke || !time_start || !time_end) {
    return res.status(400).json({ error: 'Semua field wajib diisi' });
  }

  try {
    const conflict = await pool.query(
      `SELECT id FROM schedules
       WHERE date = $1 AND jam_ke = $2
       AND (class_code = $3 OR teacher_nik = $4)`,
      [date, jam_ke, class_code, teacher_nik]
    );

    if (conflict.rows.length > 0) {
      return res.status(409).json({
        error: 'Jadwal bentrok: kelas atau guru sudah memiliki jadwal di jam yang sama',
      });
    }

    const id = randomUUID();
    const result = await pool.query(
      `INSERT INTO schedules
       (id, class_code, class_name, subject_code, teacher_nik, teacher_name,
        date, jam_ke, time_start, time_end)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [id, class_code, class_name, subject_code, teacher_nik,
       teacher_name, date, jam_ke, time_start, time_end]
    );
    res.status(201).json(formatRow(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// PUT /api/schedules/:id
async function updateSchedule(req, res) {
  const { id } = req.params;
  const {
    class_code, class_name, subject_code, teacher_nik,
    teacher_name, date, jam_ke, time_start, time_end,
  } = req.body;

  try {
    const existing = await pool.query('SELECT id FROM schedules WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Jadwal tidak ditemukan' });
    }

    if (date && jam_ke) {
      const conflict = await pool.query(
        `SELECT id FROM schedules
         WHERE date = $1 AND jam_ke = $2
         AND (class_code = $3 OR teacher_nik = $4)
         AND id != $5`,
        [date, jam_ke, class_code, teacher_nik, id]
      );
      if (conflict.rows.length > 0) {
        return res.status(409).json({
          error: 'Jadwal bentrok: kelas atau guru sudah memiliki jadwal di jam yang sama',
        });
      }
    }

    const result = await pool.query(
      `UPDATE schedules SET
         class_code = COALESCE($1, class_code),
         class_name = COALESCE($2, class_name),
         subject_code = COALESCE($3, subject_code),
         teacher_nik = COALESCE($4, teacher_nik),
         teacher_name = COALESCE($5, teacher_name),
         date = COALESCE($6, date),
         jam_ke = COALESCE($7, jam_ke),
         time_start = COALESCE($8, time_start),
         time_end = COALESCE($9, time_end)
       WHERE id = $10
       RETURNING *`,
      [class_code, class_name, subject_code, teacher_nik,
       teacher_name, date, jam_ke, time_start, time_end, id]
    );
    res.json(formatRow(result.rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// DELETE /api/schedules/:id
async function deleteSchedule(req, res) {
  const { id } = req.params;
  try {
    const result = await pool.query(
      'DELETE FROM schedules WHERE id = $1 RETURNING id', [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Jadwal tidak ditemukan' });
    }
    res.json({ message: 'Jadwal berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/schedules/student?class_code=XA01&date=2025-02-10
async function getStudentSchedule(req, res) {
  const { class_code, date } = req.query;
  if (!class_code || !date) {
    return res.status(400).json({ error: 'Parameter class_code dan date wajib diisi' });
  }

  try {
    const result = await pool.query(
      `SELECT class_name, date, jam_ke, subject_code, teacher_name, time_start, time_end
       FROM schedules
       WHERE class_code = $1 AND date = $2
       ORDER BY jam_ke ASC`,
      [class_code, date]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Jadwal tidak ditemukan untuk kelas dan tanggal tersebut' });
    }

    const { class_name } = result.rows[0];
    res.json({
      class_name,
      date,
      jadwal: result.rows.map(r => ({
        jam_ke: r.jam_ke,
        subject_code: r.subject_code,
        teacher_name: r.teacher_name,
        time_start: r.time_start,
        time_end: r.time_end,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/schedules/teacher?teacher_nik=...&start_date=...&end_date=...
async function getTeacherSchedule(req, res) {
  const { teacher_nik, start_date, end_date } = req.query;
  if (!teacher_nik || !start_date || !end_date) {
    return res.status(400).json({ error: 'Parameter teacher_nik, start_date, dan end_date wajib diisi' });
  }

  try {
    const result = await pool.query(
      `SELECT teacher_name, date, class_name, subject_code, jam_ke, time_start, time_end
       FROM schedules
       WHERE teacher_nik = $1 AND date BETWEEN $2 AND $3
       ORDER BY date ASC, jam_ke ASC`,
      [teacher_nik, start_date, end_date]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tidak ada jadwal ditemukan untuk guru tersebut' });
    }

    const teacher_name = result.rows[0].teacher_name;
    res.json({
      teacher_name,
      periode: { start_date, end_date },
      total_jp: result.rows.length,
      jadwal: result.rows.map(r => ({
        date: formatDate(r.date),
        class_name: r.class_name,
        subject_code: r.subject_code,
        jam_ke: r.jam_ke,
        time_start: r.time_start,
        time_end: r.time_end,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/schedules/report/rekap-jp?start_date=...&end_date=...
async function getRekapJP(req, res) {
  const { start_date, end_date } = req.query;
  if (!start_date || !end_date) {
    return res.status(400).json({ error: 'Parameter start_date dan end_date wajib diisi' });
  }

  try {
    const rekapResult = await pool.query(
      `SELECT
         teacher_nik,
         teacher_name,
         COUNT(*) AS total_jp,
         COUNT(DISTINCT class_name) AS total_kelas
       FROM schedules
       WHERE date BETWEEN $1 AND $2
       GROUP BY teacher_nik, teacher_name
       ORDER BY teacher_name ASC`,
      [start_date, end_date]
    );

    const rekap = await Promise.all(
      rekapResult.rows.map(async (row) => {
        const detailResult = await pool.query(
          `SELECT class_name, COUNT(*) AS jumlah_jp
           FROM schedules
           WHERE teacher_nik = $1 AND date BETWEEN $2 AND $3
           GROUP BY class_name
           ORDER BY class_name ASC`,
          [row.teacher_nik, start_date, end_date]
        );
        return {
          teacher_nik: row.teacher_nik,
          teacher_name: row.teacher_name,
          total_jp: parseInt(row.total_jp),
          total_kelas: parseInt(row.total_kelas),
          detail: detailResult.rows.map(d => ({
            class_name: d.class_name,
            jumlah_jp: parseInt(d.jumlah_jp),
          })),
        };
      })
    );

    res.json({
      periode: { start_date, end_date },
      total_pengajar: rekap.length,
      rekap,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/schedules/upload
async function uploadSchedule(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: 'File Excel wajib diunggah' });
  }

  try {
    const rows = await parseExcel(req.file.path);
    let inserted = 0;
    const errors = [];

    for (const row of rows) {
      const {
        class_code, class_name, subject_code, teacher_nik,
        teacher_name, date, jam_ke, time_start, time_end,
      } = row;

      if (!class_code || !class_name || !subject_code || !teacher_nik ||
          !teacher_name || !date || !jam_ke || !time_start || !time_end) {
        errors.push({ row, reason: 'Data tidak lengkap' });
        continue;
      }

      const conflict = await pool.query(
        `SELECT id FROM schedules WHERE date = $1 AND jam_ke = $2 AND (class_code = $3 OR teacher_nik = $4)`,
        [date, jam_ke, class_code, teacher_nik]
      );

      if (conflict.rows.length > 0) {
        errors.push({ row, reason: 'Bentrok jadwal' });
        continue;
      }

      const id = randomUUID();
      await pool.query(
        `INSERT INTO schedules
         (id, class_code, class_name, subject_code, teacher_nik, teacher_name,
          date, jam_ke, time_start, time_end)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [id, class_code, class_name, subject_code, teacher_nik,
         teacher_name, date, jam_ke, time_start, time_end]
      );
      inserted++;
    }

    fs.unlinkSync(req.file.path);

    res.json({
      message: `Upload sukses, ${inserted} baris data ditambahkan.`,
      total_rows: rows.length,
      inserted,
      skipped: errors.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: err.message });
  }
}

// GET /api/schedules/export?start_date=...&end_date=...
async function exportSchedule(req, res) {
  const { start_date, end_date } = req.query;
  if (!start_date || !end_date) {
    return res.status(400).json({ error: 'Parameter start_date dan end_date wajib diisi' });
  }

  try {
    const result = await pool.query(
      `SELECT teacher_nik, teacher_name, class_name, date
       FROM schedules
       WHERE date BETWEEN $1 AND $2
       ORDER BY teacher_nik, date ASC`,
      [start_date, end_date]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tidak ada data untuk periode tersebut' });
    }

    const filename = `rekap_${start_date}_${end_date}.xlsx`;
    const filePath = path.join(__dirname, '../../reports', filename);

    await generateExportExcel(result.rows, start_date, end_date, filePath);

    const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
    res.json({
      message: 'Laporan berhasil dibuat',
      download_url: `${baseUrl}/reports/${filename}`,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  getAllSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  getStudentSchedule,
  getTeacherSchedule,
  getRekapJP,
  uploadSchedule,
  exportSchedule,
};
