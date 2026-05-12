// =============================================================
// ARSIP SIPIL - Google Apps Script Backend
// Version: 1.0.0
// Author: Arsip Sipil Team
// Description: Main backend handler untuk Web App GAS
// =============================================================

// ──────────────────────────────────────────────
// KONFIGURASI GLOBAL
// ──────────────────────────────────────────────
const CONFIG = {
  SPREADSHEET_ID: 'GANTI_DENGAN_SPREADSHEET_ID_ANDA',
  APP_NAME: 'Arsip Sipil',
  VERSION: '1.0.0',
  TOKEN_EXPIRY_HOURS: 24,
  // Sheet names
  SHEETS: {
    USERS: 'Users',
    SESSIONS: 'Sessions',
    PROJECTS: 'Projects',
    CALCULATIONS: 'Calculations',
    INVENTORY: 'Inventory',
    REPORTS: 'Reports',
    AUDIT_LOG: 'AuditLog'
  }
};

// ──────────────────────────────────────────────
// ENTRY POINT - HTTP GET (Serve HTML App)
// ──────────────────────────────────────────────
function doGet(e) {
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle(CONFIG.APP_NAME)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ──────────────────────────────────────────────
// ENTRY POINT - HTTP POST (API Handler)
// ──────────────────────────────────────────────
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action;
    const token = data.token || null;

    // Endpoint publik (tidak perlu login)
    const publicEndpoints = ['login', 'register'];

    // Validasi token untuk endpoint privat
    if (!publicEndpoints.includes(action)) {
      const authResult = validateToken(token);
      if (!authResult.valid) {
        return jsonResponse({ success: false, message: 'Sesi tidak valid. Silakan login kembali.' });
      }
    }

    // Router utama
    switch (action) {
      // AUTH
      case 'login':           return jsonResponse(handleLogin(data));
      case 'register':        return jsonResponse(handleRegister(data));
      case 'logout':          return jsonResponse(handleLogout(data));

      // KALKULATOR SIPIL
      case 'calc_begel':      return jsonResponse(calcBegel(data));
      case 'calc_kolom':      return jsonResponse(calcKolom(data));
      case 'calc_beton':      return jsonResponse(calcBeton(data));
      case 'calc_bekisting':  return jsonResponse(calcBekisting(data));
      case 'calc_bata':       return jsonResponse(calcBataBata(data));
      case 'calc_cat':        return jsonResponse(calcCat(data));
      case 'calc_pondasi':    return jsonResponse(calcPondasi(data));
      case 'calc_baja_ringan':return jsonResponse(calcBajaRingan(data));
      case 'calc_genteng':    return jsonResponse(calcGenteng(data));

      // PROYEK
      case 'save_project':    return jsonResponse(saveProject(data));
      case 'get_projects':    return jsonResponse(getProjects(data));
      case 'delete_project':  return jsonResponse(deleteProject(data));

      // LAPORAN
      case 'get_report':      return jsonResponse(getReport(data));
      case 'get_dashboard':   return jsonResponse(getDashboard(data));

      // USER MANAGEMENT
      case 'get_users':       return jsonResponse(getUsers(data));
      case 'update_user_role':return jsonResponse(updateUserRole(data));
      case 'delete_user':     return jsonResponse(deleteUser(data));

      // INVENTORI
      case 'get_inventory':   return jsonResponse(getInventory(data));
      case 'save_inventory':  return jsonResponse(saveInventory(data));

      default:
        return jsonResponse({ success: false, message: 'Action tidak dikenal: ' + action });
    }
  } catch (err) {
    logError('doPost', err.message);
    return jsonResponse({ success: false, message: 'Server error: ' + err.message });
  }
}

// ──────────────────────────────────────────────
// HELPER: JSON Response
// ──────────────────────────────────────────────
function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ──────────────────────────────────────────────
// HELPER: Get Spreadsheet & Sheet
// ──────────────────────────────────────────────
function getSheet(sheetName) {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    initSheetHeaders(sheet, sheetName);
  }
  return sheet;
}

function initSheetHeaders(sheet, sheetName) {
  const headers = {
    Users: ['id','username','email','password_hash','role','created_at','last_login','is_active'],
    Sessions: ['token','user_id','username','role','created_at','expires_at','is_valid'],
    Projects: ['id','user_id','project_name','location','description','status','created_at','updated_at'],
    Calculations: ['id','user_id','project_id','calc_type','input_data','result_data','created_at'],
    Inventory: ['id','user_id','item_name','category','quantity','unit','price','updated_at'],
    Reports: ['id','user_id','report_type','period','data','created_at'],
    AuditLog: ['id','user_id','action','details','ip','timestamp']
  };
  if (headers[sheetName]) {
    sheet.getRange(1, 1, 1, headers[sheetName].length).setValues([headers[sheetName]]);
    sheet.getRange(1, 1, 1, headers[sheetName].length)
      .setBackground('#1a1a2e')
      .setFontColor('#e94560')
      .setFontWeight('bold');
  }
}

// ──────────────────────────────────────────────
// HELPER: Generate ID & Hash
// ──────────────────────────────────────────────
function generateId() {
  return Utilities.getUuid();
}

function hashPassword(password) {
  const raw = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    password + 'arsip_sipil_salt_2024'
  );
  return raw.map(b => ('0' + (b < 0 ? b + 256 : b).toString(16)).slice(-2)).join('');
}

function generateToken(userId) {
  const raw = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    userId + new Date().getTime().toString() + Math.random().toString()
  );
  return raw.map(b => ('0' + (b < 0 ? b + 256 : b).toString(16)).slice(-2)).join('');
}

// ──────────────────────────────────────────────
// AUTH: Login
// ──────────────────────────────────────────────
function handleLogin(data) {
  const { username, password } = data;
  if (!username || !password) return { success: false, message: 'Username dan password wajib diisi.' };

  const sheet = getSheet(CONFIG.SHEETS.USERS);
  const rows = sheet.getDataRange().getValues();
  const hash = hashPassword(password);

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    // [id, username, email, password_hash, role, created_at, last_login, is_active]
    if ((row[1] === username || row[2] === username) && row[3] === hash && row[7] === true) {
      // Update last login
      sheet.getRange(i + 1, 7).setValue(new Date().toISOString());

      // Buat session token
      const token = generateToken(row[0]);
      const expiry = new Date();
      expiry.setHours(expiry.getHours() + CONFIG.TOKEN_EXPIRY_HOURS);

      const sessionSheet = getSheet(CONFIG.SHEETS.SESSIONS);
      sessionSheet.appendRow([token, row[0], row[1], row[4], new Date().toISOString(), expiry.toISOString(), true]);

      logAudit(row[0], 'LOGIN', 'User login berhasil');

      return {
        success: true,
        message: 'Login berhasil!',
        token: token,
        user: { id: row[0], username: row[1], email: row[2], role: row[4] }
      };
    }
  }
  return { success: false, message: 'Username/password salah atau akun tidak aktif.' };
}

// ──────────────────────────────────────────────
// AUTH: Register
// ──────────────────────────────────────────────
function handleRegister(data) {
  const { username, email, password, invite_code } = data;
  if (!username || !email || !password) return { success: false, message: 'Semua field wajib diisi.' };

  const sheet = getSheet(CONFIG.SHEETS.USERS);
  const rows = sheet.getDataRange().getValues();

  // Cek duplikasi
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][1] === username) return { success: false, message: 'Username sudah digunakan.' };
    if (rows[i][2] === email) return { success: false, message: 'Email sudah terdaftar.' };
  }

  // Role: jika tidak ada user sama sekali, jadikan admin
  const isFirstUser = rows.length <= 1;
  const role = isFirstUser ? 'admin' : 'viewer';

  const newId = generateId();
  sheet.appendRow([
    newId, username, email, hashPassword(password),
    role, new Date().toISOString(), '', true
  ]);

  logAudit(newId, 'REGISTER', 'Akun baru dibuat: ' + username);

  return { success: true, message: 'Registrasi berhasil! Silakan login.', role: role };
}

// ──────────────────────────────────────────────
// AUTH: Logout
// ──────────────────────────────────────────────
function handleLogout(data) {
  const { token } = data;
  const sheet = getSheet(CONFIG.SHEETS.SESSIONS);
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === token) {
      sheet.getRange(i + 1, 7).setValue(false);
      return { success: true, message: 'Logout berhasil.' };
    }
  }
  return { success: true, message: 'Sesi dihapus.' };
}

// ──────────────────────────────────────────────
// AUTH: Validate Token
// ──────────────────────────────────────────────
function validateToken(token) {
  if (!token) return { valid: false };
  const sheet = getSheet(CONFIG.SHEETS.SESSIONS);
  const rows = sheet.getDataRange().getValues();
  const now = new Date();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === token && rows[i][6] === true) {
      const expiry = new Date(rows[i][5]);
      if (now < expiry) {
        return { valid: true, userId: rows[i][1], username: rows[i][2], role: rows[i][3] };
      }
    }
  }
  return { valid: false };
}


// =============================================================
// KALKULATOR SIPIL — MODUL 1: BEGEL
// =============================================================
/**
 * Hitung kebutuhan begel (sengkang) untuk kolom/balok
 * Rumus: Keliling begel = (panjang x2) + (lebar x2) + tambahan tekukan (2x diameter besi x 6)
 * Jumlah per batang = floor(1200 / jarak_begel)
 * Berat = jumlah_total_begel * panjang_per_begel(m) * berat_per_meter(kg/m)
 */
function calcBegel(data) {
  const { panjang_cm, lebar_cm, diameter_besi, jarak_begel_cm, jumlah_kolom, panjang_besi_m } = data;
  if (!panjang_cm || !lebar_cm || !diameter_besi) {
    return { success: false, message: 'Parameter tidak lengkap.' };
  }

  const p = parseFloat(panjang_cm);
  const l = parseFloat(lebar_cm);
  const d = parseFloat(diameter_besi);
  const jarak = parseFloat(jarak_begel_cm) || 15;
  const jml_kolom = parseInt(jumlah_kolom) || 1;
  const pjg_besi = parseFloat(panjang_besi_m) || 12;

  // Panjang 1 begel (cm): keliling + tekukan (hooknya = 6d * 2 ujung)
  const keliling = (p * 2) + (l * 2);
  const tambahan_tekukan = 12 * d; // hook 135° = 6d per ujung, 2 ujung
  const panjang_1_begel_cm = keliling + tambahan_tekukan;
  const panjang_1_begel_m = panjang_1_begel_cm / 100;

  // Jumlah begel per batang besi 12m
  const begel_per_batang = Math.floor((pjg_besi * 100) / panjang_1_begel_cm);

  // Kebutuhan begel per kolom berdasarkan tinggi dan jarak
  // (diasumsikan input sebagai jumlah begel yang diinginkan, atau hitung dari tinggi)
  const tinggi_cm = parseFloat(data.tinggi_cm) || 400; // default 4m
  const jumlah_begel_per_kolom = Math.ceil(tinggi_cm / jarak) + 1;
  const total_begel = jumlah_begel_per_kolom * jml_kolom;

  // Kebutuhan batang besi
  const batang_dibutuhkan = Math.ceil(total_begel / begel_per_batang);

  // Berat besi berdasarkan diameter (kg/m) — rumus SNI: (d²/162)
  const berat_per_meter = (d * d) / 162;
  const total_panjang_begel_m = total_begel * panjang_1_begel_m;
  const total_berat_kg = total_panjang_begel_m * berat_per_meter;

  const result = {
    success: true,
    data: {
      panjang_1_begel_cm: panjang_1_begel_cm.toFixed(1),
      panjang_1_begel_m: panjang_1_begel_m.toFixed(3),
      begel_per_batang: begel_per_batang,
      jumlah_begel_per_kolom: jumlah_begel_per_kolom,
      total_begel_semua_kolom: total_begel,
      batang_besi_dibutuhkan: batang_dibutuhkan,
      berat_per_meter_kg: berat_per_meter.toFixed(3),
      total_berat_kg: total_berat_kg.toFixed(2),
      rincian: `Begel ${p}×${l} cm, besi ø${d}mm | 1 begel = ${panjang_1_begel_cm.toFixed(0)} cm | ` +
               `1 batang @${pjg_besi}m → ${begel_per_batang} begel | ` +
               `Total ${total_begel} begel = ${batang_dibutuhkan} batang | Berat total: ${total_berat_kg.toFixed(2)} kg`
    }
  };
  saveCalculation(data.token, data.project_id, 'begel', data, result.data);
  return result;
}

// =============================================================
// KALKULATOR SIPIL — MODUL 2: TULANGAN KOLOM
// =============================================================
/**
 * Hitung kebutuhan besi tulangan utama kolom
 * Rumus: Panjang per besi = tinggi kolom + overlap (40d) + stek bawah (40d)
 * Total = jumlah_besi_per_kolom * jumlah_kolom * panjang_per_besi
 */
function calcKolom(data) {
  const { ukuran_kolom_cm, diameter_besi, jumlah_besi_per_kolom, tinggi_kolom_m, jumlah_kolom, panjang_besi_m } = data;

  const uk = parseFloat(ukuran_kolom_cm) || 50;
  const d = parseFloat(diameter_besi) || 16;
  const jml_besi = parseInt(jumlah_besi_per_kolom) || 16;
  const tinggi = parseFloat(tinggi_kolom_m) || 4;
  const jml_kolom = parseInt(jumlah_kolom) || 1;
  const pjg_besi = parseFloat(panjang_besi_m) || 12;

  // Overlap/penyaluran = 40 x diameter (dalam meter)
  const overlap_m = (40 * d) / 1000;
  const stek_m = (40 * d) / 1000;
  const panjang_per_besi_m = tinggi + overlap_m + stek_m;

  // Kebutuhan batang per tulangan
  const batang_per_besi = Math.ceil(panjang_per_besi_m / pjg_besi);

  // Total kebutuhan
  const total_panjang_m = jml_besi * jml_kolom * panjang_per_besi_m;
  const total_batang = Math.ceil(total_panjang_m / pjg_besi);

  // Berat
  const berat_per_meter = (d * d) / 162;
  const total_berat_kg = total_panjang_m * berat_per_meter;

  const result = {
    success: true,
    data: {
      ukuran_kolom: `${uk}×${uk} cm`,
      diameter_besi: `ø${d} mm`,
      overlap_cm: (overlap_m * 100).toFixed(0),
      panjang_per_besi_m: panjang_per_besi_m.toFixed(2),
      batang_per_besi: batang_per_besi,
      jumlah_besi_per_kolom: jml_besi,
      jumlah_kolom: jml_kolom,
      total_panjang_m: total_panjang_m.toFixed(2),
      total_batang_dibutuhkan: total_batang,
      berat_per_meter_kg: berat_per_meter.toFixed(3),
      total_berat_kg: total_berat_kg.toFixed(2),
      rincian: `Kolom ${uk}×${uk}cm | ø${d}mm × ${jml_besi} biji × ${jml_kolom} kolom | ` +
               `Panjang/besi: ${panjang_per_besi_m.toFixed(2)}m | Total: ${total_batang} batang | Berat: ${total_berat_kg.toFixed(2)} kg`
    }
  };
  saveCalculation(data.token, data.project_id, 'kolom_tulangan', data, result.data);
  return result;
}

// =============================================================
// KALKULATOR SIPIL — MODUL 3: VOLUME BETON
// =============================================================
/**
 * Hitung volume beton (m³) untuk kolom, balok, plat, atau pondasi
 * Kolom: panjang × lebar × tinggi
 * Balok: panjang × lebar × tinggi
 * Plat: panjang × lebar × tebal
 */
function calcBeton(data) {
  const { tipe, panjang_cm, lebar_cm, tinggi_cm, jumlah } = data;

  const p = parseFloat(panjang_cm) / 100;
  const l = parseFloat(lebar_cm) / 100;
  const t = parseFloat(tinggi_cm) / 100;
  const jml = parseInt(jumlah) || 1;

  const volume_per_unit_m3 = p * l * t;
  const total_volume_m3 = volume_per_unit_m3 * jml;

  // Kebutuhan material beton per m³ (mix design 1:2:3)
  // Semen: 8 zak (40kg) per m³, Pasir: 0.54 m³, Kerikil: 0.77 m³, Air: 215 liter
  const semen_zak = total_volume_m3 * 8;
  const pasir_m3 = total_volume_m3 * 0.54;
  const kerikil_m3 = total_volume_m3 * 0.77;
  const air_liter = total_volume_m3 * 215;

  // Tambah faktor waste 10%
  const factor = 1.10;

  const result = {
    success: true,
    data: {
      dimensi: `${panjang_cm}×${lebar_cm}×${tinggi_cm} cm`,
      tipe: tipe || 'Kolom',
      jumlah_unit: jml,
      volume_per_unit_m3: volume_per_unit_m3.toFixed(4),
      total_volume_m3: total_volume_m3.toFixed(4),
      kebutuhan_material: {
        semen_zak_40kg: Math.ceil(semen_zak * factor),
        pasir_m3: (pasir_m3 * factor).toFixed(3),
        kerikil_m3: (kerikil_m3 * factor).toFixed(3),
        air_liter: Math.ceil(air_liter * factor)
      },
      catatan: 'Sudah termasuk faktor waste 10%. Mix design 1:2:3 (semen:pasir:kerikil)',
      rincian: `${tipe || 'Kolom'} ${panjang_cm}×${lebar_cm}×${tinggi_cm}cm × ${jml} unit = ${total_volume_m3.toFixed(4)} m³ | ` +
               `Semen: ${Math.ceil(semen_zak * factor)} zak | Pasir: ${(pasir_m3 * factor).toFixed(2)} m³ | Kerikil: ${(kerikil_m3 * factor).toFixed(2)} m³`
    }
  };
  saveCalculation(data.token, data.project_id, 'beton', data, result.data);
  return result;
}

// =============================================================
// KALKULATOR SIPIL — MODUL 4: BEKISTING
// =============================================================
/**
 * Hitung kebutuhan triplek bekisting
 * Kolom: 4 sisi (p,l masing2 2 sisi) × panjang
 * Balok: 3 sisi (2 samping + 1 bawah) × panjang
 * 1 lembar triplek = 1.22 × 2.44 m = 2.977 m²
 */
function calcBekisting(data) {
  const { tipe, sisi, panjang_m, jumlah } = data;
  // sisi: array of {nama, lebar_cm}

  const p = parseFloat(panjang_m);
  const jml = parseInt(jumlah) || 1;
  const LUAS_TRIPLEK_M2 = 1.22 * 2.44; // = 2.9768 m²

  let total_luas_m2 = 0;
  const rincian_sisi = [];

  if (sisi && Array.isArray(sisi)) {
    sisi.forEach(s => {
      const lebar = parseFloat(s.lebar_cm) / 100;
      const luas = lebar * p * jml;
      total_luas_m2 += luas;
      rincian_sisi.push({ nama: s.nama, lebar_cm: s.lebar_cm, luas_m2: luas.toFixed(3) });
    });
  }

  // Faktor waste bekisting: 15%
  const luas_dengan_waste = total_luas_m2 * 1.15;
  const jumlah_triplek = Math.ceil(luas_dengan_waste / LUAS_TRIPLEK_M2);

  // Kebutuhan kayu kaso (5/7) untuk rangka bekisting
  // Estimasi: 4 m panjang kaso per m² bekisting
  const panjang_kaso_m = Math.ceil(luas_dengan_waste * 4);
  const batang_kaso = Math.ceil(panjang_kaso_m / 4); // 1 kaso = 4m

  const result = {
    success: true,
    data: {
      tipe: tipe || 'Kolom',
      panjang_m: p,
      jumlah_unit: jml,
      rincian_sisi: rincian_sisi,
      total_luas_m2: total_luas_m2.toFixed(3),
      luas_dengan_waste_m2: luas_dengan_waste.toFixed(3),
      jumlah_triplek_lembar: jumlah_triplek,
      ukuran_triplek: '122×244 cm (1 lembar = 2.977 m²)',
      panjang_kaso_m: panjang_kaso_m,
      batang_kaso_4m: batang_kaso,
      catatan: 'Waste factor 15% sudah ditambahkan',
      rincian: `Bekisting ${tipe} | Total luas: ${total_luas_m2.toFixed(2)} m² | ` +
               `Triplek: ${jumlah_triplek} lembar | Kaso 5/7: ${batang_kaso} batang`
    }
  };
  saveCalculation(data.token, data.project_id, 'bekisting', data, result.data);
  return result;
}


// =============================================================
// KALKULATOR SIPIL — MODUL 5: PEMASANGAN BATU BATA
// =============================================================
/**
 * Hitung kebutuhan batu bata merah & mortar
 * Standar bata merah: 22×11×5.5 cm
 * Siar (nat): 1 cm horizontal + 1 cm vertikal
 * Jumlah bata per m²: 45 biji (pasangan ½ bata) atau 89 biji (1 bata penuh)
 * Mortar: semen:pasir = 1:4 → ±10 kg semen + 0.04 m³ pasir per m²
 */
function calcBataBata(data) {
  const { panjang_m, tinggi_m, tebal_pasangan, jumlah_lubang, luas_lubang_m2 } = data;

  const p = parseFloat(panjang_m);
  const t = parseFloat(tinggi_m);
  const tebal = tebal_pasangan || 'setengah'; // 'setengah' atau 'penuh'
  const lubang = parseFloat(jumlah_lubang) || 0;
  const luas_lubang = parseFloat(luas_lubang_m2) || 0;

  const luas_dinding_bruto = p * t;
  const luas_lubang_total = lubang * luas_lubang;
  const luas_dinding_neto = luas_dinding_bruto - luas_lubang_total;

  // Jumlah bata per m²
  const bata_per_m2 = tebal === 'penuh' ? 89 : 45;
  const jumlah_bata_neto = Math.ceil(luas_dinding_neto * bata_per_m2);

  // Waste 10%
  const jumlah_bata_total = Math.ceil(jumlah_bata_neto * 1.10);

  // Mortar (1 semen : 4 pasir)
  const semen_kg_per_m2 = tebal === 'penuh' ? 20 : 10;
  const pasir_m3_per_m2 = tebal === 'penuh' ? 0.08 : 0.04;
  const total_semen_kg = Math.ceil(luas_dinding_neto * semen_kg_per_m2 * 1.10);
  const total_pasir_m3 = (luas_dinding_neto * pasir_m3_per_m2 * 1.10).toFixed(3);
  const semen_zak = Math.ceil(total_semen_kg / 50); // 1 zak = 50 kg

  const result = {
    success: true,
    data: {
      panjang_m: p,
      tinggi_m: t,
      tebal_pasangan: tebal,
      luas_bruto_m2: luas_dinding_bruto.toFixed(2),
      luas_lubang_total_m2: luas_lubang_total.toFixed(2),
      luas_neto_m2: luas_dinding_neto.toFixed(2),
      bata_per_m2: bata_per_m2,
      jumlah_bata_total: jumlah_bata_total,
      mortar: {
        semen_kg: total_semen_kg,
        semen_zak_50kg: semen_zak,
        pasir_m3: total_pasir_m3
      },
      catatan: 'Waste 10% sudah ditambahkan. Standar bata merah 22×11×5.5 cm',
      rincian: `Dinding ${p}×${t}m (${tebal} bata) | Neto: ${luas_dinding_neto.toFixed(2)} m² | ` +
               `Bata: ${jumlah_bata_total} biji | Semen: ${semen_zak} zak | Pasir: ${total_pasir_m3} m³`
    }
  };
  saveCalculation(data.token, data.project_id, 'bata', data, result.data);
  return result;
}

// =============================================================
// KALKULATOR SIPIL — MODUL 6: KEBUTUHAN CAT
// =============================================================
/**
 * Hitung kebutuhan cat dinding
 * 1 liter cat = ±10 m² (1 lapis), rata-rata 2-3 lapis
 * Cat dasar (plamir/sealer): 1 kg = 5 m²
 */
function calcCat(data) {
  const { panjang_m, tinggi_m, jumlah_lapis, jenis_cat, jumlah_lubang, luas_lubang_m2 } = data;

  const p = parseFloat(panjang_m);
  const t = parseFloat(tinggi_m);
  const lapis = parseInt(jumlah_lapis) || 2;
  const lubang = parseFloat(jumlah_lubang) || 0;
  const luas_lubang = parseFloat(luas_lubang_m2) || 0;

  const luas_bruto = p * t;
  const luas_lubang_total = lubang * luas_lubang;
  const luas_neto = luas_bruto - luas_lubang_total;

  // Daya sebar cat: 10 m²/liter (cat tembok standar)
  const daya_sebar = 10;
  const kebutuhan_cat_liter = (luas_neto * lapis) / daya_sebar;
  // Waste 10%
  const total_cat_liter = kebutuhan_cat_liter * 1.10;
  const cat_5liter = Math.ceil(total_cat_liter / 5);
  const cat_1liter = Math.ceil(total_cat_liter % 5);

  // Cat dasar/plamir: 5 m²/kg, 1 lapis
  const plamir_kg = Math.ceil((luas_neto / 5) * 1.10);

  const result = {
    success: true,
    data: {
      luas_bruto_m2: luas_bruto.toFixed(2),
      luas_neto_m2: luas_neto.toFixed(2),
      jumlah_lapis: lapis,
      jenis_cat: jenis_cat || 'Cat Tembok Interior',
      kebutuhan_cat_liter: total_cat_liter.toFixed(2),
      kemasan: {
        kaleng_5_liter: cat_5liter,
        kaleng_1_liter: cat_1liter
      },
      plamir_kg: plamir_kg,
      catatan: 'Daya sebar 10 m²/liter per lapis. Waste 10% sudah ditambahkan.',
      rincian: `Cat ${luas_neto.toFixed(1)} m² × ${lapis} lapis = ${total_cat_liter.toFixed(1)} liter | ` +
               `Kemasan: ${cat_5liter} kaleng 5L + ${cat_1liter} kaleng 1L | Plamir: ${plamir_kg} kg`
    }
  };
  saveCalculation(data.token, data.project_id, 'cat', data, result.data);
  return result;
}

// =============================================================
// KALKULATOR SIPIL — MODUL 7: PONDASI
// =============================================================
/**
 * Hitung kebutuhan pondasi batu kali/batu belah
 * Bentuk trapesium: lebar atas (a), lebar bawah (b), tinggi (h)
 * Volume = ((a+b)/2) × h × panjang_total
 * Komposisi: campuran 1:4 (semen:pasir)
 * 1 m³ pondasi batu kali: 1.2 m³ batu kali, 163 kg semen, 0.52 m³ pasir
 */
function calcPondasi(data) {
  const { lebar_atas_cm, lebar_bawah_cm, tinggi_cm, panjang_total_m, tipe } = data;

  const a = parseFloat(lebar_atas_cm) / 100;
  const b = parseFloat(lebar_bawah_cm) / 100;
  const h = parseFloat(tinggi_cm) / 100;
  const L = parseFloat(panjang_total_m);

  // Volume pondasi (trapesium × panjang)
  const volume_m3 = ((a + b) / 2) * h * L;
  const volume_waste = volume_m3 * 1.10;

  // Material per m³ pondasi batu kali (SNI)
  const batu_kali_m3 = volume_waste * 1.2;
  const semen_kg = volume_waste * 163;
  const pasir_m3 = volume_waste * 0.52;
  const semen_zak = Math.ceil(semen_kg / 50);

  // Galian tanah: lebar bawah + 20cm tiap sisi, dalam = tinggi + 15cm
  const lebar_galian = b + 0.40;
  const dalam_galian = h + 0.15;
  const volume_galian = lebar_galian * dalam_galian * L;

  const result = {
    success: true,
    data: {
      tipe: tipe || 'Batu Kali',
      dimensi: `Atas ${lebar_atas_cm}cm | Bawah ${lebar_bawah_cm}cm | Tinggi ${tinggi_cm}cm`,
      panjang_total_m: L,
      volume_pondasi_m3: volume_m3.toFixed(3),
      volume_galian_m3: volume_galian.toFixed(3),
      material: {
        batu_kali_m3: batu_kali_m3.toFixed(3),
        semen_kg: Math.ceil(semen_kg),
        semen_zak_50kg: semen_zak,
        pasir_m3: pasir_m3.toFixed(3)
      },
      catatan: 'Volume galian tanah sudah dihitung. Waste 10% ditambahkan.',
      rincian: `Pondasi ${tipe || 'Batu Kali'} | Vol: ${volume_m3.toFixed(3)} m³ | ` +
               `Batu kali: ${batu_kali_m3.toFixed(2)} m³ | Semen: ${semen_zak} zak | Pasir: ${pasir_m3.toFixed(2)} m³`
    }
  };
  saveCalculation(data.token, data.project_id, 'pondasi', data, result.data);
  return result;
}

// =============================================================
// KALKULATOR SIPIL — MODUL 8: BAJA RINGAN
// =============================================================
/**
 * Hitung kebutuhan baja ringan untuk atap
 * Rangka Kuda-kuda: jarak antar kuda-kuda umumnya 1.2 - 1.5 m
 * Reng: jarak antar reng tergantung jenis genteng (umumnya 25-33 cm)
 * Komponen: Kuda-kuda, Reng, Murplat, Bracing
 */
function calcBajaRingan(data) {
  const { panjang_m, lebar_m, sudut_atap, jarak_kuda_kuda_m, jenis_genteng } = data;

  const p = parseFloat(panjang_m);
  const l = parseFloat(lebar_m);
  const sudut = parseFloat(sudut_atap) || 30;
  const jarak_kk = parseFloat(jarak_kuda_kuda_m) || 1.2;

  // Panjang miring atap
  const sudut_rad = (sudut * Math.PI) / 180;
  const setengah_lebar = l / 2;
  const panjang_miring = setengah_lebar / Math.cos(sudut_rad);
  const tinggi_atap = setengah_lebar * Math.tan(sudut_rad);

  // Luas atap (2 sisi)
  const luas_atap = panjang_miring * p * 2;

  // Jumlah kuda-kuda
  const jml_kuda_kuda = Math.ceil(p / jarak_kk) + 1;

  // Panjang 1 kuda-kuda = 2 × panjang miring + 10% sambungan
  const panjang_1_kk = panjang_miring * 2 * 1.1;
  const total_panjang_kk = jml_kuda_kuda * panjang_1_kk;

  // Reng: jarak 25 cm (genteng beton) / 30 cm (genteng tanah)
  const jarak_reng = jenis_genteng === 'beton' ? 0.25 : 0.30;
  const baris_reng = Math.ceil(panjang_miring / jarak_reng) + 1;
  const total_panjang_reng = baris_reng * p * 2 * 1.05; // 2 sisi + waste 5%

  // Murplat (ringbalk atas): keliling atap
  const total_murplat = (p * 2 + l * 2) * 1.05;

  // Bracing: 20% dari total kuda-kuda
  const total_bracing = total_panjang_kk * 0.20;

  // Total panjang baja ringan (batang 6m)
  const grand_total = total_panjang_kk + total_panjang_reng + total_murplat + total_bracing;
  const batang_6m = Math.ceil(grand_total / 6);

  const result = {
    success: true,
    data: {
      dimensi_atap: `${p}×${l} m`,
      sudut_atap: `${sudut}°`,
      tinggi_atap_m: tinggi_atap.toFixed(2),
      panjang_miring_m: panjang_miring.toFixed(2),
      luas_atap_m2: luas_atap.toFixed(2),
      jumlah_kuda_kuda: jml_kuda_kuda,
      detail_kebutuhan: {
        kuda_kuda_m: total_panjang_kk.toFixed(2),
        reng_m: total_panjang_reng.toFixed(2),
        murplat_m: total_murplat.toFixed(2),
        bracing_m: total_bracing.toFixed(2),
        total_panjang_m: grand_total.toFixed(2),
        batang_6m: batang_6m
      },
      catatan: `Waste 5-10% sudah ditambahkan. Jarak reng ${jarak_reng*100} cm.`,
      rincian: `Atap ${p}×${l}m | Sudut ${sudut}° | Luas: ${luas_atap.toFixed(1)} m² | ` +
               `${jml_kuda_kuda} kuda-kuda | Total baja ringan: ${batang_6m} batang @6m`
    }
  };
  saveCalculation(data.token, data.project_id, 'baja_ringan', data, result.data);
  return result;
}

// =============================================================
// KALKULATOR SIPIL — MODUL 9: GENTENG
// =============================================================
/**
 * Hitung kebutuhan genteng berdasarkan luas atap
 * Standar:
 * - Genteng Tanah Liat: 25 bh/m² (ukuran 20×25cm)
 * - Genteng Beton: 10 bh/m² (ukuran 33×42cm)
 * - Genteng Metal/Spandek: dalam m' atau lembar
 */
function calcGenteng(data) {
  const { panjang_m, lebar_m, sudut_atap, jenis_genteng, jumlah_sisi } = data;

  const p = parseFloat(panjang_m);
  const l = parseFloat(lebar_m);
  const sudut = parseFloat(sudut_atap) || 30;
  const sisi = parseInt(jumlah_sisi) || 2;

  const sudut_rad = (sudut * Math.PI) / 180;
  const setengah_lebar = l / 2;
  const panjang_miring = setengah_lebar / Math.cos(sudut_rad);
  const luas_per_sisi = panjang_miring * p;
  const luas_total = luas_per_sisi * sisi;

  const jenis = jenis_genteng || 'tanah_liat';
  let bh_per_m2, nama_genteng, panjang_nok_m, genteng_nok;

  switch (jenis) {
    case 'beton':
      bh_per_m2 = 10; nama_genteng = 'Genteng Beton (33×42 cm)';
      break;
    case 'metal':
      bh_per_m2 = null; nama_genteng = 'Genteng Metal/Spandek';
      break;
    default:
      bh_per_m2 = 25; nama_genteng = 'Genteng Tanah Liat (20×25 cm)';
  }

  // Nok/wuwung atap = panjang bubungan
  panjang_nok_m = p;
  genteng_nok = jenis !== 'metal' ? Math.ceil(panjang_nok_m / 0.25 * 1.05) : 0;

  let hasil = {};
  if (jenis === 'metal') {
    // Spandek: lebar efektif 0.8m, panjang sesuai panjang miring
    const lembar = Math.ceil((p / 0.8) * sisi * 1.05);
    hasil = {
      luas_total_m2: luas_total.toFixed(2),
      jenis: nama_genteng,
      lebar_efektif_m: 0.8,
      panjang_per_lembar_m: panjang_miring.toFixed(2),
      jumlah_lembar: lembar,
      nok_lembar: Math.ceil(p / 2 * 1.05),
      catatan: 'Waste 5% sudah ditambahkan. 1 lembar lebar efektif 80cm.'
    };
  } else {
    const jumlah_genteng = Math.ceil(luas_total * bh_per_m2 * 1.05);
    hasil = {
      luas_total_m2: luas_total.toFixed(2),
      jenis: nama_genteng,
      bh_per_m2: bh_per_m2,
      jumlah_genteng_bh: jumlah_genteng,
      genteng_nok_bh: genteng_nok,
      catatan: 'Waste 5% sudah ditambahkan.'
    };
  }

  const result = {
    success: true,
    data: {
      ...hasil,
      panjang_miring_m: panjang_miring.toFixed(2),
      rincian: `${nama_genteng} | Luas: ${luas_total.toFixed(1)} m² | ` +
               (jenis === 'metal' ? `${hasil.jumlah_lembar} lembar` : `${hasil.jumlah_genteng_bh} biji + ${genteng_nok} nok`)
    }
  };
  saveCalculation(data.token, data.project_id, 'genteng', data, result.data);
  return result;
}


// =============================================================
// PROYEK MANAGEMENT
// =============================================================
function saveProject(data) {
  const auth = validateToken(data.token);
  if (!auth.valid) return { success: false, message: 'Tidak terautentikasi.' };

  const sheet = getSheet(CONFIG.SHEETS.PROJECTS);
  const id = data.project_id || generateId();
  const now = new Date().toISOString();

  if (data.project_id) {
    // Update
    const rows = sheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === data.project_id && rows[i][1] === auth.userId) {
        sheet.getRange(i + 1, 3, 1, 5).setValues([[
          data.project_name, data.location, data.description, data.status || 'aktif', now
        ]]);
        return { success: true, message: 'Proyek diperbarui.', project_id: id };
      }
    }
  }

  sheet.appendRow([id, auth.userId, data.project_name, data.location || '', data.description || '', data.status || 'aktif', now, now]);
  logAudit(auth.userId, 'SAVE_PROJECT', 'Proyek: ' + data.project_name);
  return { success: true, message: 'Proyek disimpan.', project_id: id };
}

function getProjects(data) {
  const auth = validateToken(data.token);
  if (!auth.valid) return { success: false, message: 'Tidak terautentikasi.' };

  const sheet = getSheet(CONFIG.SHEETS.PROJECTS);
  const rows = sheet.getDataRange().getValues();
  const headers = rows[0];
  const projects = [];

  for (let i = 1; i < rows.length; i++) {
    // Admin bisa lihat semua, user biasa hanya miliknya
    if (auth.role === 'admin' || rows[i][1] === auth.userId) {
      const obj = {};
      headers.forEach((h, idx) => obj[h] = rows[i][idx]);
      projects.push(obj);
    }
  }
  return { success: true, data: projects };
}

function deleteProject(data) {
  const auth = validateToken(data.token);
  if (!auth.valid) return { success: false, message: 'Tidak terautentikasi.' };

  const sheet = getSheet(CONFIG.SHEETS.PROJECTS);
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === data.project_id) {
      if (auth.role !== 'admin' && rows[i][1] !== auth.userId) {
        return { success: false, message: 'Tidak memiliki izin.' };
      }
      sheet.deleteRow(i + 1);
      return { success: true, message: 'Proyek dihapus.' };
    }
  }
  return { success: false, message: 'Proyek tidak ditemukan.' };
}

// =============================================================
// SIMPAN PERHITUNGAN
// =============================================================
function saveCalculation(token, projectId, calcType, inputData, resultData) {
  try {
    const auth = validateToken(token);
    const userId = auth.valid ? auth.userId : 'guest';
    const sheet = getSheet(CONFIG.SHEETS.CALCULATIONS);
    sheet.appendRow([
      generateId(), userId, projectId || '',
      calcType, JSON.stringify(inputData), JSON.stringify(resultData),
      new Date().toISOString()
    ]);
  } catch (e) { /* silent fail */ }
}

// =============================================================
// LAPORAN
// =============================================================
function getReport(data) {
  const auth = validateToken(data.token);
  if (!auth.valid) return { success: false, message: 'Tidak terautentikasi.' };

  const { period, report_type } = data; // period: 'daily'|'weekly'|'monthly'
  const calcSheet = getSheet(CONFIG.SHEETS.CALCULATIONS);
  const rows = calcSheet.getDataRange().getValues();

  const now = new Date();
  let startDate;
  if (period === 'daily') {
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (period === 'weekly') {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  const filtered = [];
  for (let i = 1; i < rows.length; i++) {
    const rowDate = new Date(rows[i][6]);
    if (rowDate >= startDate) {
      if (auth.role === 'admin' || rows[i][1] === auth.userId) {
        filtered.push({
          id: rows[i][0], user_id: rows[i][1],
          project_id: rows[i][2], calc_type: rows[i][3],
          created_at: rows[i][6]
        });
      }
    }
  }

  const summary = {};
  filtered.forEach(r => {
    summary[r.calc_type] = (summary[r.calc_type] || 0) + 1;
  });

  return {
    success: true,
    data: {
      period: period,
      total_calculations: filtered.length,
      summary_by_type: summary,
      calculations: filtered
    }
  };
}

function getDashboard(data) {
  const auth = validateToken(data.token);
  if (!auth.valid) return { success: false, message: 'Tidak terautentikasi.' };

  const projectSheet = getSheet(CONFIG.SHEETS.PROJECTS);
  const calcSheet = getSheet(CONFIG.SHEETS.CALCULATIONS);
  const userSheet = getSheet(CONFIG.SHEETS.USERS);

  const projects = projectSheet.getDataRange().getValues();
  const calcs = calcSheet.getDataRange().getValues();
  const users = userSheet.getDataRange().getValues();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let totalProjects = 0, totalCalcs = 0, todayCalcs = 0, activeProjects = 0;

  for (let i = 1; i < projects.length; i++) {
    if (auth.role === 'admin' || projects[i][1] === auth.userId) {
      totalProjects++;
      if (projects[i][5] === 'aktif') activeProjects++;
    }
  }
  for (let i = 1; i < calcs.length; i++) {
    if (auth.role === 'admin' || calcs[i][1] === auth.userId) {
      totalCalcs++;
      if (new Date(calcs[i][6]) >= today) todayCalcs++;
    }
  }

  return {
    success: true,
    data: {
      total_projects: totalProjects,
      active_projects: activeProjects,
      total_calculations: totalCalcs,
      today_calculations: todayCalcs,
      total_users: auth.role === 'admin' ? users.length - 1 : null
    }
  };
}

// =============================================================
// USER MANAGEMENT (Admin Only)
// =============================================================
function getUsers(data) {
  const auth = validateToken(data.token);
  if (!auth.valid || auth.role !== 'admin') return { success: false, message: 'Akses ditolak.' };

  const sheet = getSheet(CONFIG.SHEETS.USERS);
  const rows = sheet.getDataRange().getValues();
  const headers = rows[0];
  const users = [];
  for (let i = 1; i < rows.length; i++) {
    const obj = {};
    headers.forEach((h, idx) => {
      if (h !== 'password_hash') obj[h] = rows[i][idx];
    });
    users.push(obj);
  }
  return { success: true, data: users };
}

function updateUserRole(data) {
  const auth = validateToken(data.token);
  if (!auth.valid || auth.role !== 'admin') return { success: false, message: 'Akses ditolak.' };

  const sheet = getSheet(CONFIG.SHEETS.USERS);
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === data.user_id) {
      sheet.getRange(i + 1, 5).setValue(data.new_role);
      sheet.getRange(i + 1, 8).setValue(data.is_active !== undefined ? data.is_active : rows[i][7]);
      logAudit(auth.userId, 'UPDATE_USER', `User ${rows[i][1]} role → ${data.new_role}`);
      return { success: true, message: 'User diperbarui.' };
    }
  }
  return { success: false, message: 'User tidak ditemukan.' };
}

function deleteUser(data) {
  const auth = validateToken(data.token);
  if (!auth.valid || auth.role !== 'admin') return { success: false, message: 'Akses ditolak.' };
  if (data.user_id === auth.userId) return { success: false, message: 'Tidak dapat menghapus akun sendiri.' };

  const sheet = getSheet(CONFIG.SHEETS.USERS);
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === data.user_id) {
      sheet.deleteRow(i + 1);
      logAudit(auth.userId, 'DELETE_USER', `Hapus user: ${rows[i][1]}`);
      return { success: true, message: 'User dihapus.' };
    }
  }
  return { success: false, message: 'User tidak ditemukan.' };
}

// =============================================================
// INVENTORI
// =============================================================
function getInventory(data) {
  const auth = validateToken(data.token);
  if (!auth.valid) return { success: false, message: 'Tidak terautentikasi.' };

  const sheet = getSheet(CONFIG.SHEETS.INVENTORY);
  const rows = sheet.getDataRange().getValues();
  const headers = rows[0];
  const items = [];
  for (let i = 1; i < rows.length; i++) {
    if (auth.role === 'admin' || rows[i][1] === auth.userId) {
      const obj = {};
      headers.forEach((h, idx) => obj[h] = rows[i][idx]);
      items.push(obj);
    }
  }
  return { success: true, data: items };
}

function saveInventory(data) {
  const auth = validateToken(data.token);
  if (!auth.valid) return { success: false, message: 'Tidak terautentikasi.' };

  const sheet = getSheet(CONFIG.SHEETS.INVENTORY);
  const now = new Date().toISOString();

  if (data.item_id) {
    const rows = sheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === data.item_id) {
        sheet.getRange(i + 1, 3, 1, 6).setValues([[
          data.item_name, data.category, data.quantity, data.unit, data.price, now
        ]]);
        return { success: true, message: 'Inventori diperbarui.' };
      }
    }
  }
  const id = generateId();
  sheet.appendRow([id, auth.userId, data.item_name, data.category || '', data.quantity || 0, data.unit || '', data.price || 0, now]);
  return { success: true, message: 'Item ditambahkan.', item_id: id };
}

// =============================================================
// AUDIT LOG
// =============================================================
function logAudit(userId, action, details) {
  try {
    const sheet = getSheet(CONFIG.SHEETS.AUDIT_LOG);
    sheet.appendRow([generateId(), userId, action, details, '', new Date().toISOString()]);
  } catch (e) { /* silent */ }
}

function logError(source, message) {
  console.error(`[${source}] ${message}`);
  try {
    const sheet = getSheet(CONFIG.SHEETS.AUDIT_LOG);
    sheet.appendRow([generateId(), 'SYSTEM', 'ERROR:' + source, message, '', new Date().toISOString()]);
  } catch (e) { /* silent */ }
}

// =============================================================
// INCLUDE HTML PARTIALS
// =============================================================
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}
