// =============================================================
// ARSIP SIPIL — Spreadsheet Initialization Script
// =============================================================
// CARA PAKAI:
//   1. Buka Google Apps Script Editor (extensions > Apps Script)
//   2. Paste script ini (atau jalankan dari Code.gs)
//   3. Jalankan fungsi: initializeSpreadsheet()
//   4. Cek Spreadsheet Anda — semua sheet & header sudah dibuat
// =============================================================

/**
 * FUNGSI UTAMA: Inisialisasi semua sheet, header, dan validasi data.
 * Jalankan SATU KALI setelah deploy.
 */
function initializeSpreadsheet() {
  Logger.log('🚀 Memulai inisialisasi Arsip Sipil Spreadsheet...');

  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  // Rename spreadsheet (rename hanya support via getActiveSpreadsheet, gunakan try/catch)
  try {
    ss.rename('Arsip Sipil Database');
  } catch (e) {
    Logger.log('  ⚠️  Tidak dapat mengubah nama spreadsheet: ' + e.message);
  }

  // ── 1. USERS ──────────────────────────────────────────────
  const usersSheet = getOrCreateSheet(ss, 'Users');
  setupSheet(usersSheet, [
    'id', 'username', 'email', 'password_hash', 'role',
    'created_at', 'last_login', 'is_active'
  ], {
    colWidths: [220, 150, 220, 320, 80, 180, 180, 80],
    frozenRows: 1,
    headerColor: '#1a1a2e',
    headerFontColor: '#e94560'
  });

  // ── 2. SESSIONS ───────────────────────────────────────────
  const sessionsSheet = getOrCreateSheet(ss, 'Sessions');
  setupSheet(sessionsSheet, [
    'token', 'user_id', 'username', 'role',
    'created_at', 'expires_at', 'is_valid'
  ], {
    colWidths: [320, 220, 150, 80, 180, 180, 80],
    frozenRows: 1,
    headerColor: '#1a1a2e',
    headerFontColor: '#4361ee'
  });

  // ── 3. PROJECTS ───────────────────────────────────────────
  const projectsSheet = getOrCreateSheet(ss, 'Projects');
  setupSheet(projectsSheet, [
    'id', 'user_id', 'project_name', 'location',
    'description', 'status', 'created_at', 'updated_at'
  ], {
    colWidths: [220, 220, 200, 200, 300, 100, 180, 180],
    frozenRows: 1,
    headerColor: '#1a1a2e',
    headerFontColor: '#2ec4b6'
  });

  // Dropdown validasi status kolom
  const statusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['aktif', 'selesai', 'pending', 'dihentikan'], true)
    .setAllowInvalid(false)
    .build();
  projectsSheet.getRange('F2:F1000').setDataValidation(statusRule);

  // ── 4. CALCULATIONS ───────────────────────────────────────
  const calcSheet = getOrCreateSheet(ss, 'Calculations');
  setupSheet(calcSheet, [
    'id', 'user_id', 'project_id', 'calc_type',
    'input_data', 'result_data', 'created_at'
  ], {
    colWidths: [220, 220, 220, 120, 400, 400, 180],
    frozenRows: 1,
    headerColor: '#1a1a2e',
    headerFontColor: '#f4a261'
  });

  // ── 5. INVENTORY ──────────────────────────────────────────
  const invSheet = getOrCreateSheet(ss, 'Inventory');
  setupSheet(invSheet, [
    'id', 'user_id', 'item_name', 'category',
    'quantity', 'unit', 'price', 'updated_at'
  ], {
    colWidths: [220, 220, 200, 160, 100, 100, 150, 180],
    frozenRows: 1,
    headerColor: '#1a1a2e',
    headerFontColor: '#a855f7'
  });

  // Dropdown validasi kategori inventori
  const categoryRule = SpreadsheetApp.newDataValidation()
    .requireValueInList([
      'Besi & Baja', 'Semen & Mortar', 'Pasir & Kerikil',
      'Bata & Keramik', 'Cat', 'Kayu', 'Atap', 'Lainnya'
    ], true)
    .setAllowInvalid(true)
    .build();
  invSheet.getRange('D2:D1000').setDataValidation(categoryRule);

  // ── 6. REPORTS ────────────────────────────────────────────
  const reportsSheet = getOrCreateSheet(ss, 'Reports');
  setupSheet(reportsSheet, [
    'id', 'user_id', 'report_type', 'period',
    'data', 'created_at'
  ], {
    colWidths: [220, 220, 120, 120, 500, 180],
    frozenRows: 1,
    headerColor: '#1a1a2e',
    headerFontColor: '#fbbf24'
  });

  // ── 7. AUDIT LOG ──────────────────────────────────────────
  const auditSheet = getOrCreateSheet(ss, 'AuditLog');
  setupSheet(auditSheet, [
    'id', 'user_id', 'action', 'details', 'ip', 'timestamp'
  ], {
    colWidths: [220, 220, 180, 400, 150, 180],
    frozenRows: 1,
    headerColor: '#1a1a2e',
    headerFontColor: '#64748b'
  });

  // ── 8. HAPUS SHEET DEFAULT "Sheet1" ────────────────────────
  try {
    const defaultSheet = ss.getSheetByName('Sheet1') || ss.getSheetByName('Lembar1');
    if (defaultSheet) ss.deleteSheet(defaultSheet);
  } catch (e) { /* sheet mungkin sudah tidak ada */ }

  // ── 9. PROTECT HEADER ROWS ────────────────────────────────
  const allSheets = ['Users', 'Sessions', 'Projects', 'Calculations', 'Inventory', 'Reports', 'AuditLog'];
  allSheets.forEach(name => {
    const sheet = ss.getSheetByName(name);
    if (sheet) {
      const protection = sheet.getRange('1:1').protect();
      protection.setDescription('Header — Jangan diedit manual!');
      protection.setWarningOnly(true);
    }
  });

  Logger.log('✅ Inisialisasi selesai! Spreadsheet siap digunakan.');
  Logger.log('📋 Sheet yang dibuat: ' + allSheets.join(', '));

  // Tampilkan pesan di Spreadsheet
  SpreadsheetApp.getActiveSpreadsheet()
    .toast('✅ Arsip Sipil berhasil diinisialisasi! ' + allSheets.length + ' sheet dibuat.', 'Inisialisasi Selesai', 10);
}

// ──────────────────────────────────────────────
// HELPER: Get or Create Sheet
// ──────────────────────────────────────────────
function getOrCreateSheet(ss, name) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    Logger.log('  📄 Sheet baru dibuat: ' + name);
  } else {
    Logger.log('  ✔️  Sheet sudah ada: ' + name);
  }
  return sheet;
}

// ──────────────────────────────────────────────
// HELPER: Setup Sheet Headers & Formatting
// ──────────────────────────────────────────────
function setupSheet(sheet, headers, options = {}) {
  const {
    colWidths    = [],
    frozenRows   = 1,
    headerColor  = '#1a1a2e',
    headerFontColor = '#e2e8f0'
  } = options;

  // Isi header jika baris pertama kosong
  const firstRow = sheet.getRange(1, 1, 1, headers.length);
  const existing = firstRow.getValues()[0];
  if (existing.every(cell => cell === '')) {
    firstRow.setValues([headers]);
  }

  // Styling header
  firstRow
    .setBackground(headerColor)
    .setFontColor(headerFontColor)
    .setFontWeight('bold')
    .setFontSize(11)
    .setFontFamily('Arial')
    .setVerticalAlignment('middle')
    .setHorizontalAlignment('center')
    .setWrap(false);

  // Bekukan baris header
  sheet.setFrozenRows(frozenRows);

  // Set lebar kolom
  colWidths.forEach((w, i) => {
    if (w > 0) sheet.setColumnWidth(i + 1, w);
  });

  // Styling data rows
  const dataRange = sheet.getRange(2, 1, Math.max(sheet.getMaxRows() - 1, 1), headers.length);
  dataRange
    .setFontFamily('Arial')
    .setFontSize(10)
    .setVerticalAlignment('middle')
    .setBackground('#0f0f23')
    .setFontColor('#e2e8f0');

  // Alternating row colors untuk readability
  for (let r = 2; r <= 100; r += 2) {
    sheet.getRange(r, 1, 1, headers.length)
      .setBackground('#16213e');
  }

  // Tinggi baris
  sheet.setRowHeight(1, 36);

  Logger.log('    → Headers diset: ' + headers.join(', '));
}

// ──────────────────────────────────────────────
// UTILITY: Reset semua sheet (HATI-HATI!)
// Jalankan hanya jika ingin mulai ulang dari nol.
// ──────────────────────────────────────────────
function DANGER_resetAllSheets() {
  const confirmed = Browser.msgBox(
    '⚠️ PERINGATAN!',
    'Ini akan MENGHAPUS SEMUA DATA dari semua sheet. Lanjutkan?',
    Browser.Buttons.YES_NO
  );
  if (confirmed !== 'yes') {
    Logger.log('Reset dibatalkan.');
    return;
  }

  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheetNames = ['Users', 'Sessions', 'Projects', 'Calculations', 'Inventory', 'Reports', 'AuditLog'];

  sheetNames.forEach(name => {
    const sheet = ss.getSheetByName(name);
    if (sheet) {
      // Hapus semua data kecuali baris header
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        sheet.deleteRows(2, lastRow - 1);
      }
      Logger.log('🗑️  Sheet dikosongkan: ' + name);
    }
  });

  Logger.log('⚠️  Semua sheet telah dikosongkan. Jalankan initializeSpreadsheet() lagi jika perlu.');
}

// ──────────────────────────────────────────────
// UTILITY: Cek statistik database
// ──────────────────────────────────────────────
function checkDatabaseStats() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheetNames = ['Users', 'Sessions', 'Projects', 'Calculations', 'Inventory', 'Reports', 'AuditLog'];

  Logger.log('📊 Statistik Database Arsip Sipil:');
  Logger.log('─────────────────────────────────');

  let total = 0;
  sheetNames.forEach(name => {
    const sheet = ss.getSheetByName(name);
    if (sheet) {
      const count = Math.max(sheet.getLastRow() - 1, 0);
      total += count;
      Logger.log(`  ${name.padEnd(16)}: ${count} baris`);
    } else {
      Logger.log(`  ${name.padEnd(16)}: ❌ Sheet tidak ditemukan`);
    }
  });

  Logger.log('─────────────────────────────────');
  Logger.log(`  Total records : ${total}`);
  Logger.log('');

  // Cek user admin
  const usersSheet = ss.getSheetByName('Users');
  if (usersSheet) {
    const rows = usersSheet.getDataRange().getValues();
    const adminCount = rows.slice(1).filter(r => r[4] === 'admin').length;
    Logger.log(`  Admin users   : ${adminCount}`);
  }
}
