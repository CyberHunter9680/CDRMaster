import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_FILE = path.join(DATA_DIR, 'cdr_police.db');
const sqlite = sqlite3.verbose();

class SQLiteDB {
  constructor() {
    this.db = null;
    this.ready = this.init();
  }

  async init() {
    return new Promise((resolve, reject) => {
      this.db = new sqlite.Database(DB_FILE, async (err) => {
        if (err) {
          console.error('Failed to open SQLite database:', err);
          return reject(err);
        }
        console.log('High-Performance SQLite DB connected at:', DB_FILE);
        try {
          await this.initTables();
          resolve();
        } catch (initErr) {
          reject(initErr);
        }
      });
    });
  }

  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });
  }

  async initTables() {
    await this.run('PRAGMA journal_mode = WAL;');
    await this.run('PRAGMA synchronous = NORMAL;');
    await this.run('PRAGMA cache_size = -64000;');
    await this.run('PRAGMA temp_store = MEMORY;');

    await this.run(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT,
        email TEXT UNIQUE,
        password TEXT,
        role TEXT,
        badgeNumber TEXT,
        department TEXT,
        createdAt TEXT
      )
    `);

    await this.run(`
      CREATE TABLE IF NOT EXISTS cases (
        id TEXT PRIMARY KEY,
        caseNumber TEXT UNIQUE,
        caseName TEXT,
        officerName TEXT,
        officerEmail TEXT,
        category TEXT,
        priority TEXT,
        incidentDate TEXT,
        status TEXT,
        description TEXT,
        totalRecords INTEGER DEFAULT 0,
        uniqueNumbersCount INTEGER DEFAULT 0,
        filesJson TEXT DEFAULT '[]',
        createdAt TEXT,
        updatedAt TEXT
      )
    `);

    await this.run(`
      CREATE TABLE IF NOT EXISTS cdr_records (
        id TEXT PRIMARY KEY,
        caseId TEXT NOT NULL,
        caseNumber TEXT,
        caller TEXT NOT NULL,
        called TEXT,
        targetNumber TEXT,
        callType TEXT,
        timestamp TEXT,
        timestampFormatted TEXT,
        duration INTEGER DEFAULT 0,
        cellId TEXT,
        locationName TEXT,
        lat REAL,
        lng REAL,
        azimuth INTEGER DEFAULT 0,
        imei TEXT,
        imsi TEXT,
        sourceFile TEXT
      )
    `);

    await this.run(`
      CREATE TABLE IF NOT EXISTS suspects (
        id TEXT PRIMARY KEY,
        phoneNumber TEXT UNIQUE,
        name TEXT,
        alias TEXT,
        riskLevel TEXT,
        notes TEXT,
        flaggedBy TEXT,
        firstFlaggedAt TEXT,
        casesInvolvedJson TEXT DEFAULT '[]',
        updatedAt TEXT
      )
    `);

    await this.run(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        timestamp TEXT,
        action TEXT,
        officerName TEXT,
        details TEXT
      )
    `);

    await this.run(`CREATE INDEX IF NOT EXISTS idx_cdr_case ON cdr_records(caseId);`);
    await this.run(`CREATE INDEX IF NOT EXISTS idx_cdr_caller ON cdr_records(caseId, caller);`);
    await this.run(`CREATE INDEX IF NOT EXISTS idx_cdr_called ON cdr_records(caseId, called);`);
    await this.run(`CREATE INDEX IF NOT EXISTS idx_cdr_time ON cdr_records(caseId, timestamp);`);
    await this.run(`CREATE INDEX IF NOT EXISTS idx_cdr_geo ON cdr_records(caseId, lat, lng);`);
    await this.run(`CREATE INDEX IF NOT EXISTS idx_susp_phone ON suspects(phoneNumber);`);
  }

  // ================= USERS =================
  async getUsers() {
    await this.ready;
    return await this.all('SELECT * FROM users ORDER BY createdAt DESC');
  }

  async getUserById(id) {
    await this.ready;
    return await this.get('SELECT * FROM users WHERE id = ?', [id]);
  }

  async getUserByEmail(email) {
    await this.ready;
    return await this.get('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [email]);
  }

  async createUser(user) {
    await this.ready;
    await this.run(
      `INSERT INTO users (id, name, email, password, role, badgeNumber, department, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [user.id, user.name, user.email, user.password, user.role, user.badgeNumber || '', user.department || '', user.createdAt]
    );
    return user;
  }

  // ================= CASES =================
  async getCases() {
    await this.ready;
    const rows = await this.all('SELECT * FROM cases ORDER BY createdAt DESC');
    return rows.map(r => ({
      ...r,
      files: JSON.parse(r.filesJson || '[]')
    }));
  }

  async getCaseById(id) {
    await this.ready;
    const row = await this.get('SELECT * FROM cases WHERE id = ?', [id]);
    if (!row) return null;
    return {
      ...row,
      files: JSON.parse(row.filesJson || '[]')
    };
  }

  async getCaseByNumber(caseNumber) {
    await this.ready;
    const row = await this.get('SELECT * FROM cases WHERE LOWER(caseNumber) = LOWER(?)', [caseNumber.trim()]);
    if (!row) return null;
    return {
      ...row,
      files: JSON.parse(row.filesJson || '[]')
    };
  }

  async createCase(caseData) {
    await this.ready;
    await this.run(
      `INSERT INTO cases (id, caseNumber, caseName, officerName, officerEmail, category, priority, incidentDate, status, description, totalRecords, uniqueNumbersCount, filesJson, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        caseData.id,
        caseData.caseNumber,
        caseData.caseName,
        caseData.officerName,
        caseData.officerEmail,
        caseData.category,
        caseData.priority,
        caseData.incidentDate,
        caseData.status,
        caseData.description,
        caseData.totalRecords || 0,
        caseData.uniqueNumbersCount || 0,
        JSON.stringify(caseData.files || []),
        caseData.createdAt,
        caseData.updatedAt
      ]
    );
    return caseData;
  }

  async updateCase(id, updateData) {
    await this.ready;
    const existing = await this.getCaseById(id);
    if (!existing) return null;

    const merged = { ...existing, ...updateData, updatedAt: new Date().toISOString() };
    await this.run(
      `UPDATE cases SET caseName = ?, officerName = ?, category = ?, priority = ?, incidentDate = ?, status = ?, description = ?, totalRecords = ?, uniqueNumbersCount = ?, filesJson = ?, updatedAt = ?
       WHERE id = ?`,
      [
        merged.caseName,
        merged.officerName,
        merged.category,
        merged.priority,
        merged.incidentDate,
        merged.status,
        merged.description,
        merged.totalRecords,
        merged.uniqueNumbersCount,
        JSON.stringify(merged.files || []),
        merged.updatedAt,
        id
      ]
    );
    return merged;
  }

  async deleteCase(id) {
    await this.ready;
    await this.run('DELETE FROM cases WHERE id = ?', [id]);
    await this.run('DELETE FROM cdr_records WHERE caseId = ?', [id]);
    return true;
  }

  async clearCaseCDR(caseId) {
    await this.ready;
    await this.run('DELETE FROM cdr_records WHERE caseId = ?', [caseId]);
    await this.run(
      'UPDATE cases SET totalRecords = 0, uniqueNumbersCount = 0, filesJson = "[]", updatedAt = ? WHERE id = ?',
      [new Date().toISOString(), caseId]
    );
    return true;
  }

  // ================= FAST BULK BATCH CDR INSERT (200k+ rows in seconds) =================
  async addCDRRecordsBulk(records) {
    await this.ready;
    if (!records || records.length === 0) return;

    return new Promise((resolve, reject) => {
      this.db.serialize(() => {
        this.db.run('BEGIN TRANSACTION');

        const stmt = this.db.prepare(`
          INSERT OR REPLACE INTO cdr_records (
            id, caseId, caseNumber, caller, called, targetNumber, callType,
            timestamp, timestampFormatted, duration, cellId, locationName,
            lat, lng, azimuth, imei, imsi, sourceFile
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        for (let i = 0; i < records.length; i++) {
          const r = records[i];
          stmt.run([
            r.id,
            r.caseId,
            r.caseNumber,
            r.caller,
            r.called || '',
            r.targetNumber || r.caller,
            r.callType || 'Outgoing Call',
            r.timestamp,
            r.timestampFormatted || r.timestamp,
            r.duration || 0,
            r.cellId || '',
            r.locationName || '',
            r.lat || 0,
            r.lng || 0,
            r.azimuth || 0,
            r.imei || '',
            r.imsi || '',
            r.sourceFile || ''
          ]);
        }

        stmt.finalize((err) => {
          if (err) {
            this.db.run('ROLLBACK');
            return reject(err);
          }
          this.db.run('COMMIT', (commitErr) => {
            if (commitErr) reject(commitErr);
            else resolve(records.length);
          });
        });
      });
    });
  }

  // Fast Aggregated Numbers with Statistics (SQL Group By with zero lag)
  async getCaseTargetNumbersAggregated(caseId, limit = 500, offset = 0, search = '') {
    await this.ready;
    let whereClause = 'WHERE caseId = ? AND caller != "UNKNOWN_PARTY"';
    const params = [caseId];

    if (search && search.trim()) {
      whereClause += ' AND caller LIKE ?';
      params.push(`%${search.trim()}%`);
    }

    const countRow = await this.get(
      `SELECT COUNT(DISTINCT caller) as totalCount FROM cdr_records ${whereClause}`,
      params
    );

    const rows = await this.all(
      `SELECT
        caller as phoneNumber,
        COUNT(*) as totalCalls,
        SUM(CASE WHEN callType LIKE '%Inc%' OR callType LIKE '%Recv%' THEN 1 ELSE 0 END) as incomingCalls,
        SUM(CASE WHEN callType LIKE '%Out%' OR callType LIKE '%Sent%' THEN 1 ELSE 0 END) as outgoingCalls,
        SUM(CASE WHEN callType LIKE '%SMS%' THEN 1 ELSE 0 END) as smsCount,
        SUM(duration) as totalDurationSec,
        COUNT(DISTINCT cellId) as uniqueTowersCount,
        MIN(timestamp) as firstSeen,
        MAX(timestamp) as lastSeen
       FROM cdr_records
       ${whereClause}
       GROUP BY caller
       ORDER BY totalCalls DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return {
      totalCount: countRow?.totalCount || 0,
      numbers: rows
    };
  }

  // Fetch Chronological Trajectory Points for Selected Target Numbers
  async getTrajectoryForNumbers(caseId, phoneNumbers) {
    await this.ready;
    if (!phoneNumbers || phoneNumbers.length === 0) return [];
    const placeholders = phoneNumbers.map(() => '?').join(',');

    return await this.all(
      `SELECT
        id, caller, called, callType, timestamp, timestampFormatted,
        duration, cellId, locationName, lat, lng, azimuth, imei
       FROM cdr_records
       WHERE caseId = ? AND caller IN (${placeholders})
       ORDER BY timestamp ASC`,
      [caseId, ...phoneNumbers]
    );
  }

  // Fast Paginated Call Logs
  async getCaseCDRRecordsPaginated(caseId, limit = 50, offset = 0, targetNumber = null, search = '', filterType = 'ALL') {
    await this.ready;
    let whereClause = 'WHERE caseId = ?';
    const params = [caseId];

    if (targetNumber) {
      whereClause += ' AND (caller = ? OR called = ?)';
      params.push(targetNumber, targetNumber);
    }

    if (filterType && filterType !== 'ALL') {
      whereClause += ' AND callType LIKE ?';
      params.push(`%${filterType}%`);
    }

    if (search && search.trim()) {
      whereClause += ' AND (caller LIKE ? OR called LIKE ? OR cellId LIKE ? OR locationName LIKE ?)';
      const s = `%${search.trim()}%`;
      params.push(s, s, s, s);
    }

    const countRow = await this.get(`SELECT COUNT(*) as total FROM cdr_records ${whereClause}`, params);
    const rows = await this.all(
      `SELECT * FROM cdr_records ${whereClause} ORDER BY timestamp ASC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return {
      total: countRow?.total || 0,
      records: rows
    };
  }

  // ================= MASTER SUSPECTS =================
  async getSuspects() {
    await this.ready;
    const rows = await this.all('SELECT * FROM suspects ORDER BY firstFlaggedAt DESC');
    return rows.map(r => ({
      ...r,
      casesInvolved: JSON.parse(r.casesInvolvedJson || '[]')
    }));
  }

  async getSuspectByNumber(phoneNumber) {
    await this.ready;
    const cleanNum = phoneNumber.replace(/[^0-9]/g, '').slice(-10);
    const row = await this.get('SELECT * FROM suspects WHERE phoneNumber LIKE ?', [`%${cleanNum}`]);
    if (!row) return null;
    return {
      ...row,
      casesInvolved: JSON.parse(row.casesInvolvedJson || '[]')
    };
  }

  async addSuspect(suspect) {
    await this.ready;
    const cleanNum = suspect.phoneNumber.replace(/[^0-9]/g, '').slice(-10);
    const existing = await this.getSuspectByNumber(cleanNum);

    if (existing) {
      const casesInvolved = existing.casesInvolved || [];
      if (!casesInvolved.find(c => c.caseId === suspect.caseId)) {
        casesInvolved.push({
          caseId: suspect.caseId,
          caseNumber: suspect.caseNumber,
          caseName: suspect.caseName,
          flaggedAt: new Date().toISOString(),
          officerName: suspect.officerName,
          notes: suspect.notes
        });
      }

      await this.run(
        `UPDATE suspects SET name = ?, alias = ?, riskLevel = ?, notes = ?, casesInvolvedJson = ?, updatedAt = ?
         WHERE id = ?`,
        [
          suspect.name || existing.name,
          suspect.alias || existing.alias,
          suspect.riskLevel || existing.riskLevel,
          suspect.notes || existing.notes,
          JSON.stringify(casesInvolved),
          new Date().toISOString(),
          existing.id
        ]
      );
      return { ...existing, ...suspect, casesInvolved };
    } else {
      const newSuspect = {
        id: 'susp_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        phoneNumber: suspect.phoneNumber,
        name: suspect.name || "Unknown Suspect",
        alias: suspect.alias || "",
        riskLevel: suspect.riskLevel || "High",
        notes: suspect.notes || "",
        flaggedBy: suspect.officerName || "Investigation Officer",
        firstFlaggedAt: new Date().toISOString(),
        casesInvolvedJson: JSON.stringify([{
          caseId: suspect.caseId,
          caseNumber: suspect.caseNumber,
          caseName: suspect.caseName,
          flaggedAt: new Date().toISOString(),
          officerName: suspect.officerName,
          notes: suspect.notes
        }]),
        updatedAt: new Date().toISOString()
      };

      await this.run(
        `INSERT INTO suspects (id, phoneNumber, name, alias, riskLevel, notes, flaggedBy, firstFlaggedAt, casesInvolvedJson, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newSuspect.id,
          newSuspect.phoneNumber,
          newSuspect.name,
          newSuspect.alias,
          newSuspect.riskLevel,
          newSuspect.notes,
          newSuspect.flaggedBy,
          newSuspect.firstFlaggedAt,
          newSuspect.casesInvolvedJson,
          newSuspect.updatedAt
        ]
      );
      return { ...newSuspect, casesInvolved: JSON.parse(newSuspect.casesInvolvedJson) };
    }
  }

  async removeSuspect(id) {
    await this.ready;
    await this.run('DELETE FROM suspects WHERE id = ?', [id]);
    return true;
  }

  // Cross-Case Suspect Detection Query across 200,000+ numbers (Executed in SQL < 5ms)
  async findCrossCaseSuspectMatches(caseId) {
    await this.ready;
    const rows = await this.all(`
      SELECT DISTINCT s.*
      FROM suspects s
      JOIN cdr_records c ON (
        c.caller = s.phoneNumber OR
        c.called = s.phoneNumber OR
        substr(c.caller, -10) = substr(s.phoneNumber, -10) OR
        substr(c.called, -10) = substr(s.phoneNumber, -10)
      )
      WHERE c.caseId = ?
    `, [caseId]);

    return rows.map(r => ({
      ...r,
      casesInvolved: JSON.parse(r.casesInvolvedJson || '[]')
    }));
  }

  // ================= AUDIT LOGS =================
  async addAuditLog(action, officerName, details) {
    await this.ready;
    await this.run(
      `INSERT INTO audit_logs (id, timestamp, action, officerName, details) VALUES (?, ?, ?, ?, ?)`,
      ['log_' + Date.now(), new Date().toISOString(), action, officerName, details]
    );
  }

  async getAuditLogs(limit = 100) {
    await this.ready;
    return await this.all('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT ?', [limit]);
  }
}

export const db = new SQLiteDB();
