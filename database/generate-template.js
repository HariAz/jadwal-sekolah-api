/**
 * Jalankan: node database/generate-template.js
 * Menghasilkan file template_upload.xlsx untuk panduan upload
 */
const ExcelJS = require('exceljs');
const path = require('path');

async function generateTemplate() {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Jadwal');

  sheet.columns = [
    { header: 'class_code',   key: 'class_code',   width: 12 },
    { header: 'class_name',   key: 'class_name',   width: 12 },
    { header: 'subject_code', key: 'subject_code', width: 14 },
    { header: 'teacher_nik',  key: 'teacher_nik',  width: 16 },
    { header: 'teacher_name', key: 'teacher_name', width: 28 },
    { header: 'date',         key: 'date',         width: 14 },
    { header: 'jam_ke',       key: 'jam_ke',       width: 10 },
    { header: 'time_start',   key: 'time_start',   width: 12 },
    { header: 'time_end',     key: 'time_end',     width: 12 },
  ];

  // Style header
  const headerRow = sheet.getRow(1);
  headerRow.eachCell(cell => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { horizontal: 'center' };
  });

  // Contoh baris
  sheet.addRow({
    class_code: 'XA01',
    class_name: 'X-A',
    subject_code: 'CHEM',
    teacher_nik: '20222029',
    teacher_name: 'Najdin Aqmarina, S.Pd.',
    date: '2025-02-10',
    jam_ke: 1,
    time_start: '07:30:00',
    time_end: '08:10:00',
  });

  const outputPath = path.join(__dirname, '..', 'template_upload.xlsx');
  await workbook.xlsx.writeFile(outputPath);
  console.log('Template berhasil dibuat: template_upload.xlsx');
}

generateTemplate().catch(console.error);
