const ExcelJS = require('exceljs');

/**
 * Parse .xlsx file into array of schedule row objects.
 * Expected columns (row 1 = header):
 * class_code | class_name | subject_code | teacher_nik | teacher_name | date | jam_ke | time_start | time_end
 */
async function parseExcel(filePath) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);

  const sheet = workbook.worksheets[0];
  const rows = [];

  // Row 1 = header, data starts at row 2
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;

    const values = row.values; // index starts at 1

    const formatTime = (val) => {
      if (!val) return null;
      if (val instanceof Date) {
        const h = String(val.getHours()).padStart(2, '0');
        const m = String(val.getMinutes()).padStart(2, '0');
        return `${h}:${m}:00`;
      }
      return String(val);
    };

    const formatDate = (val) => {
      if (!val) return null;
      if (val instanceof Date) {
        return val.toISOString().split('T')[0];
      }
      return String(val);
    };

    rows.push({
      class_code: values[1] ? String(values[1]).trim() : null,
      class_name: values[2] ? String(values[2]).trim() : null,
      subject_code: values[3] ? String(values[3]).trim() : null,
      teacher_nik: values[4] ? String(values[4]).trim() : null,
      teacher_name: values[5] ? String(values[5]).trim() : null,
      date: formatDate(values[6]),
      jam_ke: values[7] ? parseInt(values[7]) : null,
      time_start: formatTime(values[8]),
      time_end: formatTime(values[9]),
    });
  });

  return rows;
}

/**
 * Generate recap Excel report grouped by teacher with weekly JP breakdown.
 */
async function generateExportExcel(rows, startDate, endDate, outputPath) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Rekap JP Pengajar');

  // Hitung pekan dalam periode
  const start = new Date(startDate);
  const end = new Date(endDate);
  const weeks = getWeeks(start, end);

  // Header baris 1 (merge)
  const lastCol = 4 + weeks.length + 1;
  sheet.mergeCells(1, 1, 2, 1); // No
  sheet.mergeCells(1, 2, 2, 2); // NIK
  sheet.mergeCells(1, 3, 2, 3); // Nama Pengajar
  sheet.mergeCells(1, 4, 2, 4); // Kelas yg Diajar
  sheet.mergeCells(1, 5, 1, 5 + weeks.length - 1); // Total JP Per Pekan
  sheet.mergeCells(1, 5 + weeks.length, 2, 5 + weeks.length); // Total JP

  const headerRow1 = sheet.getRow(1);
  headerRow1.getCell(1).value = 'No';
  headerRow1.getCell(2).value = 'NIK';
  headerRow1.getCell(3).value = 'Nama Pengajar';
  headerRow1.getCell(4).value = 'Kelas yg Diajar';
  headerRow1.getCell(5).value = 'Total Jam Pelajaran Per Pekan';
  headerRow1.getCell(5 + weeks.length).value = 'Total JP';

  const headerRow2 = sheet.getRow(2);
  weeks.forEach((_, i) => {
    headerRow2.getCell(5 + i).value = `Pekan ${i + 1}`;
  });

  // Style header
  [headerRow1, headerRow2].forEach(row => {
    row.eachCell(cell => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = {
        top: { style: 'thin' }, bottom: { style: 'thin' },
        left: { style: 'thin' }, right: { style: 'thin' },
      };
    });
  });

  // Kelompokkan data per guru
  const teacherMap = {};
  for (const row of rows) {
    const nik = row.teacher_nik;
    if (!teacherMap[nik]) {
      teacherMap[nik] = {
        teacher_nik: nik,
        teacher_name: row.teacher_name,
        classes: new Set(),
        weeklyJP: Array(weeks.length).fill(0),
      };
    }
    teacherMap[nik].classes.add(row.class_name);

    const rowDate = new Date(row.date);
    const weekIndex = getWeekIndex(rowDate, weeks);
    if (weekIndex >= 0) {
      teacherMap[nik].weeklyJP[weekIndex]++;
    }
  }

  // Tulis data
  let rowNum = 3;
  let no = 1;
  for (const nik of Object.keys(teacherMap)) {
    const t = teacherMap[nik];
    const dataRow = sheet.getRow(rowNum);
    dataRow.getCell(1).value = no++;
    dataRow.getCell(2).value = t.teacher_nik;
    dataRow.getCell(3).value = t.teacher_name;
    dataRow.getCell(4).value = Array.from(t.classes).join(', ');
    t.weeklyJP.forEach((jp, i) => {
      dataRow.getCell(5 + i).value = jp;
    });
    dataRow.getCell(5 + weeks.length).value = t.weeklyJP.reduce((a, b) => a + b, 0);

    dataRow.eachCell(cell => {
      cell.border = {
        top: { style: 'thin' }, bottom: { style: 'thin' },
        left: { style: 'thin' }, right: { style: 'thin' },
      };
      cell.alignment = { vertical: 'middle' };
    });

    rowNum++;
  }

  // Auto width
  sheet.columns.forEach(col => {
    let maxLen = 10;
    col.eachCell(cell => {
      const len = cell.value ? String(cell.value).length : 0;
      if (len > maxLen) maxLen = len;
    });
    col.width = maxLen + 2;
  });

  await workbook.xlsx.writeFile(outputPath);
}

function getWeeks(start, end) {
  const weeks = [];
  let current = new Date(start);
  // Mulai dari Senin pertama
  const day = current.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  current.setDate(current.getDate() + diff);

  while (current <= end) {
    const weekStart = new Date(current);
    const weekEnd = new Date(current);
    weekEnd.setDate(weekEnd.getDate() + 6);
    weeks.push({ start: weekStart, end: weekEnd });
    current.setDate(current.getDate() + 7);
    if (weeks.length >= 5) break;
  }
  return weeks;
}

function getWeekIndex(date, weeks) {
  for (let i = 0; i < weeks.length; i++) {
    if (date >= weeks[i].start && date <= weeks[i].end) return i;
  }
  return -1;
}

module.exports = { parseExcel, generateExportExcel };
