import 'dotenv/config';
import sqlite3 from 'sqlite3';
import pg from 'pg';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL;

class HybridDatabase {
  constructor() {
    this.isPostgres = !!DATABASE_URL;
    this.pgPool = null;
    this.sqliteDb = null;
    this.ready = this.init();
  }

  async init() {
    if (this.isPostgres) {
      console.log('Connecting to Cloud Neon PostgreSQL database...');
      this.pgPool = new pg.Pool({
        connectionString: DATABASE_URL,
        ssl: { rejectUnauthorized: false }
      });
      await this.initPostgresTables();
      console.log('Neon PostgreSQL connected and tables initialized successfully!');
    } else {
      const DATA_DIR = path.join(__dirname, 'data');
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const DB_FILE = path.join(DATA_DIR, 'cdr_police.db');
      const sqlite = sqlite3.verbose();

      return new Promise((resolve, reject) => {
        this.sqliteDb = new sqlite.Database(DB_FILE, async (err) => {
          if (err) {
            console.error('Failed to open SQLite database:', err);
            return reject(err);
          }
          console.log('High-Performance SQLite DB connected at:', DB_FILE);
          try {
            await this.initSqliteTables();
            resolve();
          } catch (initErr) {
            reject(initErr);
          }
        });
      });
    }
  }

  async run(sql, params = []) {
    await this.ready;
    if (this.isPostgres) {
      let pIdx = 1;
      const pgSql = sql.replace(/\?/g, () => `$${pIdx++}`);
      const res = await this.pgPool.query(pgSql, params);
      return { id: null, changes: res.rowCount };
    } else {
      return new Promise((resolve, reject) => {
        this.sqliteDb.run(sql, params, function (err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, changes: this.changes });
        });
      });
    }
  }

  async get(sql, params = []) {
    await this.ready;
    if (this.isPostgres) {
      let pIdx = 1;
      const pgSql = sql.replace(/\?/g, () => `$${pIdx++}`);
      const res = await this.pgPool.query(pgSql, params);
      return res.rows[0] || null;
    } else {
      return new Promise((resolve, reject) => {
        this.sqliteDb.get(sql, params, (err, row) => {
          if (err) reject(err);
          else resolve(row || null);
        });
      });
    }
  }

  async all(sql, params = []) {
    await this.ready;
    if (this.isPostgres) {
      let pIdx = 1;
      const pgSql = sql.replace(/\?/g, () => `$${pIdx++}`);
      const res = await this.pgPool.query(pgSql, params);
      return res.rows || [];
    } else {
      return new Promise((resolve, reject) => {
        this.sqliteDb.all(sql, params, (err, rows) => {
          if (err) reject(err);
          else resolve(rows || []);
        });
      });
    }
  }

  async initPostgresTables() {
    await this.pgPool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT,
        email TEXT UNIQUE,
        password TEXT,
        role TEXT,
        "badgeNumber" TEXT,
        department TEXT,
        "createdAt" TEXT
      );

      CREATE TABLE IF NOT EXISTS cases (
        id TEXT PRIMARY KEY,
        "caseNumber" TEXT UNIQUE,
        "caseName" TEXT,
        "officerName" TEXT,
        "officerEmail" TEXT,
        category TEXT,
        priority TEXT,
        "incidentDate" TEXT,
        status TEXT,
        description TEXT,
        "totalRecords" INTEGER DEFAULT 0,
        "uniqueNumbersCount" INTEGER DEFAULT 0,
        "filesJson" TEXT DEFAULT '[]',
        "createdAt" TEXT,
        "updatedAt" TEXT
      );

      CREATE TABLE IF NOT EXISTS cdr_records (
        id TEXT PRIMARY KEY,
        "caseId" TEXT,
        caller TEXT,
        called TEXT,
        "targetNumber" TEXT,
        "callType" TEXT,
        timestamp TEXT,
        "timestampFormatted" TEXT,
        duration INTEGER DEFAULT 0,
        "cellId" TEXT,
        "locationName" TEXT,
        lat REAL,
        lng REAL,
        azimuth INTEGER DEFAULT 0,
        imei TEXT,
        imsi TEXT,
        "sourceFile" TEXT,
        "createdAt" TEXT,
        "bPartyProvider" TEXT,
        "bPartyCircle" TEXT,
        "bPartyOperator" TEXT,
        "towerAddress" TEXT
      );

      CREATE TABLE IF NOT EXISTS suspects (
        id TEXT PRIMARY KEY,
        "phoneNumber" TEXT UNIQUE,
        name TEXT,
        alias TEXT,
        "riskLevel" TEXT,
        "linkedCasesJson" TEXT DEFAULT '[]',
        "addedBy" TEXT,
        "officerEmail" TEXT,
        notes TEXT,
        status TEXT,
        "createdAt" TEXT,
        "updatedAt" TEXT
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        action TEXT,
        "user" TEXT,
        details TEXT,
        ip TEXT,
        timestamp TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_cdr_case_caller ON cdr_records("caseId", caller);
      CREATE INDEX IF NOT EXISTS idx_cdr_case_called ON cdr_records("caseId", called);
      CREATE INDEX IF NOT EXISTS idx_cdr_case_timestamp ON cdr_records("caseId", timestamp);
      CREATE INDEX IF NOT EXISTS idx_cdr_case_cell ON cdr_records("caseId", "cellId");
      CREATE INDEX IF NOT EXISTS idx_cases_officer ON cases("officerEmail");
    `);

    // Dynamic Postgres Column Migrations
    const pgCols = [
      'ALTER TABLE cdr_records ADD COLUMN IF NOT EXISTS "bPartyProvider" TEXT;',
      'ALTER TABLE cdr_records ADD COLUMN IF NOT EXISTS "bPartyCircle" TEXT;',
      'ALTER TABLE cdr_records ADD COLUMN IF NOT EXISTS "bPartyOperator" TEXT;',
      'ALTER TABLE cdr_records ADD COLUMN IF NOT EXISTS "towerAddress" TEXT;'
    ];
    for (const sql of pgCols) {
      try { await this.pgPool.query(sql); } catch (e) {}
    }
  }

  async initSqliteTables() {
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
        caseId TEXT,
        caller TEXT,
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
        sourceFile TEXT,
        createdAt TEXT,
        bPartyProvider TEXT,
        bPartyCircle TEXT,
        bPartyOperator TEXT,
        towerAddress TEXT
      )
    `);

    await this.run(`
      CREATE TABLE IF NOT EXISTS suspects (
        id TEXT PRIMARY KEY,
        phoneNumber TEXT UNIQUE,
        name TEXT,
        alias TEXT,
        riskLevel TEXT,
        linkedCasesJson TEXT DEFAULT '[]',
        addedBy TEXT,
        officerEmail TEXT,
        notes TEXT,
        status TEXT,
        createdAt TEXT,
        updatedAt TEXT
      )
    `);

    await this.run(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        action TEXT,
        user TEXT,
        details TEXT,
        ip TEXT,
        timestamp TEXT
      )
    `);

    await this.run('CREATE INDEX IF NOT EXISTS idx_cdr_case_caller ON cdr_records(caseId, caller);');
    await this.run('CREATE INDEX IF NOT EXISTS idx_cdr_case_called ON cdr_records(caseId, called);');
    await this.run('CREATE INDEX IF NOT EXISTS idx_cdr_case_timestamp ON cdr_records(caseId, timestamp);');
    await this.run('CREATE INDEX IF NOT EXISTS idx_cdr_case_cell ON cdr_records(caseId, cellId);');
    await this.run('CREATE INDEX IF NOT EXISTS idx_cases_officer ON cases(officerEmail);');

    // Dynamic SQLite Column Migrations (Seamlessly updates existing databases)
    const sqliteCols = [
      'ALTER TABLE cdr_records ADD COLUMN bPartyProvider TEXT;',
      'ALTER TABLE cdr_records ADD COLUMN bPartyCircle TEXT;',
      'ALTER TABLE cdr_records ADD COLUMN bPartyOperator TEXT;',
      'ALTER TABLE cdr_records ADD COLUMN towerAddress TEXT;'
    ];
    for (const sql of sqliteCols) {
      try { await this.run(sql); } catch (e) {}
    }
  }

  // ================= USERS & AUTH =================
  async findUserByEmail(email) {
    await this.ready;
    const row = await this.get('SELECT * FROM users WHERE email = ?', [email]);
    return row || null;
  }

  async getUserByEmail(email) {
    return await this.findUserByEmail(email);
  }

  async getUserById(id) {
    await this.ready;
    const row = await this.get('SELECT * FROM users WHERE id = ?', [id]);
    return row || null;
  }

  async createUser(userData) {
    await this.ready;
    await this.run(
      `INSERT INTO users (id, name, email, password, role, "badgeNumber", department, "createdAt")
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userData.id,
        userData.name,
        userData.email,
        userData.password,
        userData.role,
        userData.badgeNumber || 'N/A',
        userData.department || 'Special Cell',
        userData.createdAt || new Date().toISOString()
      ]
    );
    return userData;
  }

  async getAllUsers() {
    await this.ready;
    return await this.all('SELECT * FROM users ORDER BY "createdAt" DESC');
  }

  async getUsers() {
    return await this.getAllUsers();
  }

  // ================= CASES =================
  async getAllCases() {
    await this.ready;
    const rows = await this.all('SELECT * FROM cases ORDER BY "createdAt" DESC');
    return rows.map(r => ({
      ...r,
      files: JSON.parse(r.filesJson || '[]')
    }));
  }

  async getCases() {
    return await this.getAllCases();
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
    const row = await this.get('SELECT * FROM cases WHERE "caseNumber" = ?', [caseNumber]);
    if (!row) return null;
    return {
      ...row,
      files: JSON.parse(row.filesJson || '[]')
    };
  }

  async createCase(caseData) {
    await this.ready;
    await this.run(
      `INSERT INTO cases (id, "caseNumber", "caseName", "officerName", "officerEmail", category, priority, "incidentDate", status, description, "totalRecords", "uniqueNumbersCount", "filesJson", "createdAt", "updatedAt")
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
      `UPDATE cases SET "caseName" = ?, "officerName" = ?, category = ?, priority = ?, "incidentDate" = ?, status = ?, description = ?, "totalRecords" = ?, "uniqueNumbersCount" = ?, "filesJson" = ?, "updatedAt" = ?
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
    await this.run('DELETE FROM cdr_records WHERE "caseId" = ?', [id]);
    return true;
  }

  async clearCaseCDR(caseId) {
    await this.ready;
    await this.run('DELETE FROM cdr_records WHERE "caseId" = ?', [caseId]);
    await this.run(
      'UPDATE cases SET "totalRecords" = 0, "uniqueNumbersCount" = 0, "filesJson" = \'[]\', "updatedAt" = ? WHERE id = ?',
      [new Date().toISOString(), caseId]
    );
    return true;
  }

  // ================= FAST BULK BATCH CDR INSERT =================
  async addCDRRecordsBulk(records) {
    await this.ready;
    if (!records || records.length === 0) return true;

    if (this.isPostgres) {
      const client = await this.pgPool.connect();
      try {
        await client.query('BEGIN');
        const chunkSize = 400;
        for (let i = 0; i < records.length; i += chunkSize) {
          const chunk = records.slice(i, i + chunkSize);
          const values = [];
          const placeholders = [];
          let pIdx = 1;

          chunk.forEach(r => {
            placeholders.push(
              `($${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++})`
            );
            values.push(
              r.id, r.caseId, r.caller, r.called, r.targetNumber, r.callType,
              r.timestamp, r.timestampFormatted, r.duration || 0, r.cellId,
              r.locationName, r.lat, r.lng, r.azimuth || 0, r.imei || '',
              r.imsi || '', r.sourceFile || '', r.createdAt || new Date().toISOString(),
              r.bPartyProvider || '', r.bPartyCircle || '', r.bPartyOperator || '', r.towerAddress || ''
            );
          });

          await client.query(
            `INSERT INTO cdr_records (id, "caseId", caller, called, "targetNumber", "callType", timestamp, "timestampFormatted", duration, "cellId", "locationName", lat, lng, azimuth, imei, imsi, "sourceFile", "createdAt", "bPartyProvider", "bPartyCircle", "bPartyOperator", "towerAddress")
             VALUES ${placeholders.join(', ')}`,
            values
          );
        }
        await client.query('COMMIT');
        return true;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } else {
      return new Promise((resolve, reject) => {
        this.sqliteDb.serialize(() => {
          this.sqliteDb.run('BEGIN TRANSACTION');
          const stmt = this.sqliteDb.prepare(`
            INSERT INTO cdr_records (id, caseId, caller, called, targetNumber, callType, timestamp, timestampFormatted, duration, cellId, locationName, lat, lng, azimuth, imei, imsi, sourceFile, createdAt, bPartyProvider, bPartyCircle, bPartyOperator, towerAddress)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `);

          const chunkSize = 1000;
          for (let i = 0; i < records.length; i += chunkSize) {
            const chunk = records.slice(i, i + chunkSize);
            chunk.forEach(r => {
              stmt.run([
                r.id, r.caseId, r.caller, r.called, r.targetNumber, r.callType,
                r.timestamp, r.timestampFormatted, r.duration || 0, r.cellId,
                r.locationName, r.lat, r.lng, r.azimuth || 0, r.imei || '',
                r.imsi || '', r.sourceFile || '', r.createdAt || new Date().toISOString(),
                r.bPartyProvider || '', r.bPartyCircle || '', r.bPartyOperator || '', r.towerAddress || ''
              ]);
            });
          }

          stmt.finalize((finalizeErr) => {
            if (finalizeErr) {
              this.sqliteDb.run('ROLLBACK');
              return reject(finalizeErr);
            }
            this.sqliteDb.run('COMMIT', (commitErr) => {
              if (commitErr) reject(commitErr);
              else resolve(true);
            });
          });
        });
      });
    }
  }

  // ================= FAST SQL AGGREGATION FOR NUMBER LIST =================
  async getCaseTargetNumbersAggregated(caseId, limitOrOpts = 200, offset = 0, search = '') {
    await this.ready;
    let limit = 200;
    if (typeof limitOrOpts === 'object' && limitOrOpts !== null) {
      limit = limitOrOpts.limit !== undefined ? Number(limitOrOpts.limit) : 200;
      offset = limitOrOpts.offset !== undefined ? Number(limitOrOpts.offset) : 0;
      search = limitOrOpts.search || '';
    } else {
      limit = typeof limitOrOpts === 'number' ? limitOrOpts : 200;
      offset = Number(offset) || 0;
      search = String(search || '');
    }

    let searchSql = '';
    const params = [caseId];

    if (search) {
      searchSql = ' AND caller LIKE ?';
      params.push(`%${search}%`);
    }

    const countRow = await this.get(
      `SELECT COUNT(DISTINCT caller) as "totalCount" FROM cdr_records WHERE "caseId" = ? ${searchSql}`,
      params
    );

    const dataParams = [...params, limit, offset];
    const rows = await this.all(
      `SELECT 
        caller as "phoneNumber",
        COUNT(*) as "callCount",
        SUM(duration) as "totalDuration",
        MIN(timestamp) as "firstSeen",
        MAX(timestamp) as "lastSeen",
        COUNT(DISTINCT "cellId") as "towersCount",
        MAX(imei) as imei
       FROM cdr_records
       WHERE "caseId" = ? ${searchSql}
       GROUP BY caller
       ORDER BY "callCount" DESC
       LIMIT ? OFFSET ?`,
      dataParams
    );

    return {
      numbers: rows.map(r => ({
        phoneNumber: r.phoneNumber,
        callCount: Number(r.callCount || 0),
        totalDuration: Number(r.totalDuration || 0),
        firstSeen: r.firstSeen,
        lastSeen: r.lastSeen,
        towersCount: Number(r.towersCount || 0),
        imei: r.imei || ''
      })),
      totalCount: countRow ? Number(countRow.totalCount || countRow.totalcount || countRow.count || 0) : 0
    };
  }

  // ================= FAST SQL AGGREGATION FOR B-PARTY LIST =================
  async getCaseBPartiesAggregated(caseId, options = {}) {
    await this.ready;
    let aParties = [];
    if (typeof options.aParties === 'string') {
      aParties = options.aParties.split(',').map(s => s.trim()).filter(Boolean);
    } else if (Array.isArray(options.aParties)) {
      aParties = options.aParties.filter(Boolean);
    }

    const search = options.search || '';
    const sortBy = options.sortBy || 'calls';
    const limit = parseInt(options.limit) || 100;
    const offset = parseInt(options.offset) || 0;

    let filterSql = 'WHERE "caseId" = ? AND called IS NOT NULL AND called != \'\' AND called != \'UNKNOWN_PARTY\'';
    const params = [caseId];

    // Filter by specific selected A-parties if provided
    if (aParties.length > 0) {
      const placeholders = aParties.map(() => '?').join(', ');
      filterSql += ` AND caller IN (${placeholders})`;
      params.push(...aParties);
    }

    if (search) {
      filterSql += ' AND (called LIKE ? OR "bPartyProvider" LIKE ? OR "bPartyCircle" LIKE ? OR "bPartyOperator" LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    // Fast count and summary KPI
    const countRow = await this.get(
      `SELECT COUNT(DISTINCT called) as "totalCount", 
              COUNT(*) as "totalInteractions",
              SUM(duration) as "totalDuration"
       FROM cdr_records ${filterSql}`,
      params
    );

    let orderSql = 'ORDER BY "totalCalls" DESC, "totalDuration" DESC';
    if (sortBy === 'duration') {
      orderSql = 'ORDER BY "totalDuration" DESC, "totalCalls" DESC';
    } else if (sortBy === 'recent') {
      orderSql = 'ORDER BY "lastSeen" DESC';
    } else if (sortBy === 'provider') {
      orderSql = 'ORDER BY "bPartyProvider" ASC, "totalCalls" DESC';
    }

    const dataParams = [...params, limit, offset];
    const rows = await this.all(
      `SELECT 
        called as "phoneNumber",
        COUNT(*) as "totalCalls",
        SUM(CASE WHEN "callType" LIKE '%Out%' THEN 1 ELSE 0 END) as "outCalls",
        SUM(CASE WHEN "callType" LIKE '%In%' THEN 1 ELSE 0 END) as "inCalls",
        SUM(CASE WHEN "callType" LIKE '%SMS%' THEN 1 ELSE 0 END) as "smsCount",
        SUM(duration) as "totalDuration",
        MIN(timestamp) as "firstSeen",
        MAX(timestamp) as "lastSeen",
        MAX("bPartyProvider") as "provider",
        MAX("bPartyCircle") as "circle",
        MAX("bPartyOperator") as "operator",
        COUNT(DISTINCT "cellId") as "towersCount",
        COUNT(DISTINCT caller) as "callerCount"
       FROM cdr_records
       ${filterSql}
       GROUP BY called
       ${orderSql}
       LIMIT ? OFFSET ?`,
      dataParams
    );

    return {
      bParties: rows.map(r => ({
        phoneNumber: r.phoneNumber,
        totalCalls: Number(r.totalCalls || 0),
        outCalls: Number(r.outCalls || 0),
        inCalls: Number(r.inCalls || 0),
        smsCount: Number(r.smsCount || 0),
        totalDuration: Number(r.totalDuration || 0),
        firstSeen: r.firstSeen,
        lastSeen: r.lastSeen,
        provider: r.provider || '',
        circle: r.circle || '',
        operator: r.operator || '',
        towersCount: Number(r.towersCount || 0),
        callerCount: Number(r.callerCount || 0)
      })),
      totalCount: countRow ? Number(countRow.totalCount || countRow.totalcount || 0) : 0,
      totalInteractions: countRow ? Number(countRow.totalInteractions || countRow.totalinteractions || 0) : 0,
      totalDuration: countRow ? Number(countRow.totalDuration || countRow.totalduration || 0) : 0
    };
  }

  // ================= ON-DEMAND MAP TRAJECTORY QUERY =================
  async getTrajectoryForNumbers(caseId, phoneNumbersList = [], bPartyFilter = null) {
    await this.ready;

    let filterNumberSql = '';
    const params = [caseId];

    if (phoneNumbersList && phoneNumbersList.length > 0) {
      if (this.isPostgres) {
        const placeholders = phoneNumbersList.map((_, i) => `$${i + 2}`).join(', ');
        filterNumberSql = ` AND (caller IN (${placeholders}) OR called IN (${placeholders}))`;
        params.push(...phoneNumbersList);
      } else {
        const placeholders = phoneNumbersList.map(() => '?').join(', ');
        filterNumberSql = ` AND (caller IN (${placeholders}) OR called IN (${placeholders}))`;
        params.push(...phoneNumbersList);
      }
    }

    let bPartyClause = '';
    if (bPartyFilter) {
      if (this.isPostgres) {
        bPartyClause = ` AND (called = $${params.length + 1} OR caller = $${params.length + 1})`;
        params.push(bPartyFilter);
      } else {
        bPartyClause = ' AND (called = ? OR caller = ?)';
        params.push(bPartyFilter, bPartyFilter);
      }
    }

    const sql = `
      SELECT id, "caseId", caller, called, "callType", timestamp, "timestampFormatted", duration, "cellId", "locationName", "towerAddress", lat, lng, azimuth, imei, "bPartyProvider", "bPartyCircle", "bPartyOperator"
      FROM cdr_records
      WHERE "caseId" = ${this.isPostgres ? '$1' : '?'} ${filterNumberSql} ${bPartyClause} AND lat IS NOT NULL AND lng IS NOT NULL
      ORDER BY timestamp ASC
      LIMIT 5000
    `;

    const res = this.isPostgres
      ? await this.pgPool.query(sql, params)
      : await this.all(sql, params);

    return (this.isPostgres ? res.rows : res) || [];
  }

  // ================= PAGINATED CALL RECORDS TABLE =================
  async getCaseCDRRecordsPaginated(caseId, limitOrOpts = 50, offset = 0, target = '', search = '', filterType = 'ALL') {
    await this.ready;
    let limit = 50;
    if (typeof limitOrOpts === 'object' && limitOrOpts !== null) {
      limit = limitOrOpts.limit !== undefined ? Number(limitOrOpts.limit) : 50;
      offset = limitOrOpts.offset !== undefined ? Number(limitOrOpts.offset) : 0;
      target = limitOrOpts.target || '';
      search = limitOrOpts.search || '';
      filterType = limitOrOpts.filterType || 'ALL';
    } else {
      limit = typeof limitOrOpts === 'number' ? limitOrOpts : 50;
      offset = Number(offset) || 0;
      target = target || '';
      search = search || '';
      filterType = filterType || 'ALL';
    }

    let filterSql = 'WHERE "caseId" = ?';
    const params = [caseId];

    if (target) {
      filterSql += ' AND (caller = ? OR called = ?)';
      params.push(target, target);
    }

    if (filterType && filterType !== 'ALL') {
      if (filterType === 'INCOMING') {
        filterSql += ' AND "callType" LIKE ?';
        params.push('%Incoming%');
      } else if (filterType === 'OUTGOING') {
        filterSql += ' AND "callType" LIKE ?';
        params.push('%Outgoing%');
      } else if (filterType === 'SMS') {
        filterSql += ' AND "callType" LIKE ?';
        params.push('%SMS%');
      }
    }

    if (search) {
      filterSql += ' AND (caller LIKE ? OR called LIKE ? OR "cellId" LIKE ? OR "locationName" LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    const countRow = await this.get(`SELECT COUNT(*) as total FROM cdr_records ${filterSql}`, params);

    const dataParams = [...params, limit, offset];
    const rows = await this.all(
      `SELECT * FROM cdr_records ${filterSql} ORDER BY timestamp DESC LIMIT ? OFFSET ?`,
      dataParams
    );

    return {
      records: rows,
      total: countRow ? Number(countRow.total || 0) : 0
    };
  }

  async getPaginatedRecords(caseId, opts = {}) {
    return this.getCaseCDRRecordsPaginated(caseId, opts);
  }

  // ================= SUSPECTS INTELLIGENCE =================
  async getAllSuspects() {
    await this.ready;
    const rows = await this.all('SELECT * FROM suspects ORDER BY "createdAt" DESC');
    return rows.map(r => ({
      ...r,
      linkedCases: JSON.parse(r.linkedCasesJson || '[]')
    }));
  }

  async getSuspects() {
    return await this.getAllSuspects();
  }

  async addSuspect(suspectData) {
    await this.ready;
    const existing = await this.get('SELECT * FROM suspects WHERE "phoneNumber" = ?', [suspectData.phoneNumber]);
    if (existing) {
      const linkedCases = JSON.parse(existing.linkedCasesJson || '[]');
      if (suspectData.caseName && !linkedCases.includes(suspectData.caseName)) {
        linkedCases.push(suspectData.caseName);
      }
      await this.run(
        `UPDATE suspects SET name = ?, alias = ?, "riskLevel" = ?, "linkedCasesJson" = ?, notes = ?, status = ?, "updatedAt" = ?
         WHERE id = ?`,
        [
          suspectData.name || existing.name,
          suspectData.alias || existing.alias,
          suspectData.riskLevel || existing.riskLevel,
          JSON.stringify(linkedCases),
          suspectData.notes || existing.notes,
          suspectData.status || existing.status,
          new Date().toISOString(),
          existing.id
        ]
      );
      return { ...existing, ...suspectData, linkedCases };
    }

    const linked = suspectData.caseName ? [suspectData.caseName] : [];
    await this.run(
      `INSERT INTO suspects (id, "phoneNumber", name, alias, "riskLevel", "linkedCasesJson", "addedBy", "officerEmail", notes, status, "createdAt", "updatedAt")
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        suspectData.id || `susp_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        suspectData.phoneNumber,
        suspectData.name,
        suspectData.alias || '',
        suspectData.riskLevel || 'High',
        JSON.stringify(linked),
        suspectData.addedBy || suspectData.officerName || 'Officer',
        suspectData.officerEmail || '',
        suspectData.notes || '',
        suspectData.status || 'Active',
        suspectData.createdAt || new Date().toISOString(),
        suspectData.updatedAt || new Date().toISOString()
      ]
    );
    return { ...suspectData, linkedCases: linked };
  }

  async removeSuspect(id) {
    await this.ready;
    await this.run('DELETE FROM suspects WHERE id = ?', [id]);
    return true;
  }

  async deleteSuspect(id) {
    return this.removeSuspect(id);
  }

  async findCrossCaseSuspectMatches(caseId) {
    await this.ready;
    const suspects = await this.getAllSuspects();
    if (suspects.length === 0) return [];

    const rows = await this.all(
      'SELECT DISTINCT caller as num FROM cdr_records WHERE "caseId" = ? UNION SELECT DISTINCT called as num FROM cdr_records WHERE "caseId" = ?',
      [caseId, caseId]
    );
    const caseNumbers = new Set(rows.map(r => r.num).filter(Boolean));

    const matches = suspects.filter(s => caseNumbers.has(s.phoneNumber)).map(s => ({
      ...s,
      flaggedBy: s.addedBy || 'Intelligence Branch',
      firstFlaggedAt: s.createdAt,
      casesInvolved: s.linkedCases || []
    }));

    return matches;
  }

  // ================= AUDIT LOGS =================
  async addAuditLog(action, user, details, ip = '127.0.0.1') {
    await this.ready;
    const id = `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    await this.run(
      'INSERT INTO audit_logs (id, action, "user", details, ip, timestamp) VALUES (?, ?, ?, ?, ?, ?)',
      [id, action, user || 'System', details || '', ip, new Date().toISOString()]
    );
  }

  async getAuditLogs(limit = 100) {
    await this.ready;
    return await this.all('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT ?', [limit]);
  }

  // ================= ADMIN KPI ANALYTICS =================
  async getAdminStats() {
    await this.ready;
    const totalCasesRow = await this.get('SELECT COUNT(*) as count FROM cases');
    const activeCasesRow = await this.get("SELECT COUNT(*) as count FROM cases WHERE status != 'Solved' AND status != 'Closed File'");
    const totalSuspectsRow = await this.get('SELECT COUNT(*) as count FROM suspects');
    const totalHitsRow = await this.get('SELECT COUNT(*) as count FROM cdr_records');

    return {
      totalCases: Number(totalCasesRow ? totalCasesRow.count : 0),
      activeCases: Number(activeCasesRow ? activeCasesRow.count : 0),
      flaggedSuspects: Number(totalSuspectsRow ? totalSuspectsRow.count : 0),
      crossCaseMatches: 0,
      totalCDRHits: Number(totalHitsRow ? totalHitsRow.count : 0)
    };
  }
}

export const db = new HybridDatabase();
export default db;
