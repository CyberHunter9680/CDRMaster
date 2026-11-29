import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { db } from './db.js';
import { authMiddleware, requireAdmin, loginUser, registerUser } from './auth.js';
import { parseCDRBuffer } from './cdrParser.js';
import { seedInitialData, generateRealisticCDRRows, generateSampleXLSXBuffer } from './sampleData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));

// File Upload Config (Up to 100MB CDR file)
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }
});

// Top level startup handled in startServer()

// ==========================================
// 1. AUTHENTICATION ROUTES
// ==========================================
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const result = await loginUser(email, password);
    if (!result.success) {
      return res.status(401).json({ error: result.error });
    }
    await db.addAuditLog('LOGIN', result.user.name, `Officer logged into platform (${result.user.role})`);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role, badgeNumber, department } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    const result = await registerUser({ name, email, password, role, badgeNumber, department });
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

// ==========================================
// 2. CASE MANAGEMENT ROUTES
// ==========================================
app.get('/api/cases', authMiddleware, async (req, res) => {
  try {
    const cases = await db.getCases();
    res.json({ success: true, cases });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/cases/:id', authMiddleware, async (req, res) => {
  try {
    const caseData = await db.getCaseById(req.params.id);
    if (!caseData) {
      return res.status(404).json({ error: 'Case not found' });
    }

    res.json({ success: true, case: caseData });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// High-Speed Aggregated Numbers API (Handles 200,000+ numbers in < 5ms)
app.get('/api/cases/:id/numbers', authMiddleware, async (req, res) => {
  try {
    const caseId = req.params.id;
    const limit = parseInt(req.query.limit) || 200;
    const offset = parseInt(req.query.offset) || 0;
    const search = req.query.search || '';

    const result = await db.getCaseTargetNumbersAggregated(caseId, limit, offset, search);
    res.json({
      success: true,
      totalCount: result.totalCount,
      numbers: result.numbers
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// High-Speed Selected Target Numbers Trajectory API
app.get('/api/cases/:id/trajectory', authMiddleware, async (req, res) => {
  try {
    const caseId = req.params.id;
    const numbersParam = req.query.numbers || '';
    const bPartyFilter = req.query.bParty || null;
    const numbersList = numbersParam ? numbersParam.split(',').map(s => s.trim()).filter(Boolean) : [];

    const records = await db.getTrajectoryForNumbers(caseId, numbersList, bPartyFilter);
    res.json({
      success: true,
      count: records.length,
      records
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// High-Speed Aggregated B-Parties API (Party B Intelligence & Analytics)
app.get('/api/cases/:id/b-parties', authMiddleware, async (req, res) => {
  try {
    const caseId = req.params.id;
    const aParties = req.query.aParties || '';
    const search = req.query.search || '';
    const sortBy = req.query.sortBy || 'calls';
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;

    const result = await db.getCaseBPartiesAggregated(caseId, {
      aParties,
      search,
      sortBy,
      limit,
      offset
    });

    res.json({
      success: true,
      totalCount: result.totalCount,
      totalInteractions: result.totalInteractions,
      totalDuration: result.totalDuration,
      bParties: result.bParties
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// High-Speed Paginated Call Logs API
app.get('/api/cases/:id/records', authMiddleware, async (req, res) => {
  try {
    const caseId = req.params.id;
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    const targetNumber = req.query.target || null;
    const search = req.query.search || '';
    const filterType = req.query.filterType || 'ALL';

    const result = await db.getCaseCDRRecordsPaginated(caseId, limit, offset, targetNumber, search, filterType);
    res.json({
      success: true,
      total: result.total,
      records: result.records
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/cases', authMiddleware, async (req, res) => {
  try {
    const { caseNumber, caseName, officerName, category, priority, incidentDate, description } = req.body;
    if (!caseNumber || !caseName) {
      return res.status(400).json({ error: 'Case Number and Case Name are required' });
    }

    const existing = await db.getCaseByNumber(caseNumber);
    if (existing) {
      return res.status(400).json({ error: `Case Number "${caseNumber}" already exists!` });
    }

    const newCase = {
      id: 'case_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      caseNumber: caseNumber.trim().toUpperCase(),
      caseName: caseName.trim(),
      officerName: officerName || req.user.name,
      officerEmail: req.user.email,
      category: category || 'General Investigation',
      priority: priority || 'Medium',
      incidentDate: incidentDate || new Date().toISOString().split('T')[0],
      status: 'Under Investigation',
      description: description || '',
      totalRecords: 0,
      uniqueNumbersCount: 0,
      files: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await db.createCase(newCase);
    await db.addAuditLog('CASE_CREATED', req.user.name, `Created Case ${newCase.caseNumber}: ${newCase.caseName}`);
    res.status(201).json({ success: true, case: newCase });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/cases/:id', authMiddleware, async (req, res) => {
  try {
    const updated = await db.updateCase(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ error: 'Case not found' });
    }
    await db.addAuditLog('CASE_UPDATED', req.user.name, `Updated Case ${updated.caseNumber} status to ${updated.status}`);
    res.json({ success: true, case: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/cases/:id', authMiddleware, async (req, res) => {
  try {
    const existing = await db.getCaseById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Case not found' });
    }
    await db.deleteCase(req.params.id);
    await db.addAuditLog('CASE_DELETED', req.user.name, `Deleted Case ${existing.caseNumber}`);
    res.json({ success: true, message: 'Case deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Clear only CDR data of a case (Keeps case details intact)
app.delete('/api/cases/:id/cdr', authMiddleware, async (req, res) => {
  try {
    const caseId = req.params.id;
    const existing = await db.getCaseById(caseId);
    if (!existing) {
      return res.status(404).json({ error: 'Case not found' });
    }
    await db.clearCaseCDR(caseId);
    await db.addAuditLog('CDR_CLEARED', req.user.name, `Cleared all CDR data for Case ${existing.caseNumber}`);
    res.json({ success: true, message: `All CDR records for Case ${existing.caseNumber} have been cleared.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. FAST BULK CDR UPLOAD (200,000+ ROWS IN 1 TRANSACTION)
// ==========================================
app.post('/api/cases/:id/upload-cdr', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    const caseId = req.params.id;
    const caseData = await db.getCaseById(caseId);
    if (!caseData) {
      return res.status(404).json({ error: 'Case not found' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No CDR file uploaded' });
    }

    console.log(`Starting parse of file: ${req.file.originalname} (${(req.file.size / 1024 / 1024).toFixed(2)} MB)...`);
    const parseResult = parseCDRBuffer(req.file.buffer, req.file.originalname);
    if (!parseResult.success) {
      return res.status(400).json({ error: parseResult.error });
    }

    console.log(`Parsed ${parseResult.recordsCount} rows. Starting high-speed SQLite batch insert...`);

    const recordsWithCase = parseResult.records.map(r => ({
      ...r,
      caseId,
      caseNumber: caseData.caseNumber
    }));

    // Bulk batch insert into SQLite (Transaction-based)
    await db.addCDRRecordsBulk(recordsWithCase);

    const totalCountRow = await db.get('SELECT COUNT(*) as total, COUNT(DISTINCT caller) as "uniqueCount" FROM cdr_records WHERE "caseId" = ?', [caseId]);
    const updatedFiles = Array.from(new Set([...(caseData.files || []), req.file.originalname]));

    await db.updateCase(caseId, {
      totalRecords: Number(totalCountRow?.total || 0),
      uniqueNumbersCount: Number(totalCountRow?.uniqueCount || totalCountRow?.uniquecount || 0),
      files: updatedFiles
    });

    // Blazing fast indexed SQL Cross-Case Suspect Detection
    const suspectMatchesRaw = await db.findCrossCaseSuspectMatches(caseId);
    const suspectMatches = suspectMatchesRaw.map(s => ({
      phoneNumber: s.phoneNumber,
      suspectId: s.id,
      name: s.name,
      alias: s.alias,
      riskLevel: s.riskLevel,
      notes: s.notes,
      flaggedBy: s.flaggedBy,
      firstFlaggedAt: s.firstFlaggedAt,
      previousCases: s.casesInvolved || []
    }));

    await db.addAuditLog(
      'CDR_UPLOADED',
      req.user.name,
      `Uploaded ${req.file.originalname} (${recordsWithCase.length} rows) to Case ${caseData.caseNumber}. Detected ${suspectMatches.length} suspect matches.`
    );

    res.json({
      success: true,
      message: `Successfully processed and indexed ${recordsWithCase.length} CDR records!`,
      recordsCount: recordsWithCase.length,
      totalCaseRecords: totalCountRow.total,
      uniqueNumbersCount: totalCountRow.uniqueCount,
      suspectMatches
    });
  } catch (err) {
    console.error("CDR Upload error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Download sample XLSX template
app.get('/api/sample-cdr-download', (req, res) => {
  try {
    const buffer = generateSampleXLSXBuffer();
    res.setHeader('Content-Disposition', 'attachment; filename="Sample_CDR_Format.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 4. SUSPECT INTELLIGENCE ROUTES
// ==========================================
app.get('/api/suspects', authMiddleware, async (req, res) => {
  try {
    const suspects = await db.getSuspects();
    res.json({ success: true, suspects });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/suspects', authMiddleware, async (req, res) => {
  try {
    const { phoneNumber, name, alias, riskLevel, notes, caseId, caseNumber, caseName } = req.body;
    if (!phoneNumber) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    const suspect = await db.addSuspect({
      phoneNumber,
      name: name || 'Identified Suspect',
      alias: alias || '',
      riskLevel: riskLevel || 'High',
      notes: notes || '',
      caseId: caseId || '',
      caseNumber: caseNumber || '',
      caseName: caseName || '',
      officerName: req.user.name
    });

    if (caseId) {
      const c = await db.getCaseById(caseId);
      if (c && c.status === 'Under Investigation') {
        await db.updateCase(caseId, { status: 'Suspect Identified' });
      }
    }

    await db.addAuditLog('SUSPECT_FLAGGED', req.user.name, `Flagged ${phoneNumber} (${suspect.name}) as ${suspect.riskLevel} risk suspect`);
    res.status(201).json({ success: true, suspect });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/suspects/:id', authMiddleware, async (req, res) => {
  try {
    await db.removeSuspect(req.params.id);
    await db.addAuditLog('SUSPECT_REMOVED', req.user.name, `Removed suspect record ID ${req.params.id}`);
    res.json({ success: true, message: 'Suspect removed from watchlist' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 5. ADMIN COMMAND & ANALYTICS ROUTES
// ==========================================
app.get('/api/admin/stats', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const cases = await db.getCases();
    const suspects = await db.getSuspects();
    const users = await db.getUsers();

    const totalCountRow = await db.get('SELECT COUNT(*) as total FROM cdr_records');
    const totalCDRRecords = totalCountRow?.total || 0;

    const totalCases = cases.length;
    const activeCases = cases.filter(c => c.status === 'Under Investigation').length;
    const suspectIdentifiedCases = cases.filter(c => c.status === 'Suspect Identified').length;
    const closedCases = cases.filter(c => c.status === 'Closed' || c.status === 'Solved').length;
    const multiCaseSuspects = suspects.filter(s => (s.casesInvolved || []).length > 1);

    const categoriesMap = {};
    cases.forEach(c => {
      const cat = c.category || 'Other';
      categoriesMap[cat] = (categoriesMap[cat] || 0) + 1;
    });

    let hourlyDistribution = new Array(24).fill(0);
    try {
      let hourlyRows = [];
      if (db.isPostgres) {
        hourlyRows = await db.all(`
          SELECT CAST(SUBSTRING(timestamp, 12, 2) AS INTEGER) as hour, COUNT(*) as count
          FROM cdr_records
          WHERE timestamp IS NOT NULL AND LENGTH(timestamp) >= 13
          GROUP BY hour
        `);
      } else {
        hourlyRows = await db.all(`
          SELECT CAST(substr(timestamp, 12, 2) AS INTEGER) as hour, COUNT(*) as count
          FROM cdr_records
          WHERE timestamp IS NOT NULL AND length(timestamp) >= 13
          GROUP BY hour
        `);
      }
      hourlyRows.forEach(r => {
        const h = Number(r.hour);
        if (h >= 0 && h < 24) {
          hourlyDistribution[h] = Number(r.count || 0);
        }
      });
    } catch (e) {
      console.warn('Hourly stats fallback error:', e.message);
    }

    const callTypeRows = await db.all(`
      SELECT "callType", COUNT(*) as count
      FROM cdr_records
      GROUP BY "callType"
    `);
    const callTypesMap = {
      'Outgoing Call': 0,
      'Incoming Call': 0,
      'SMS Sent': 0,
      'SMS Received': 0,
      'Data Session': 0
    };
    callTypeRows.forEach(r => {
      const type = r.callType || r.calltype || 'Outgoing Call';
      if (callTypesMap[type] !== undefined) {
        callTypesMap[type] = Number(r.count || 0);
      } else {
        callTypesMap['Outgoing Call'] += Number(r.count || 0);
      }
    });

    res.json({
      success: true,
      stats: {
        totalCases,
        activeCases,
        suspectIdentifiedCases,
        closedCases,
        totalSuspects: suspects.length,
        multiCaseSuspectsCount: multiCaseSuspects.length,
        totalCDRRecords,
        totalOfficers: users.filter(u => u.role === 'officer').length,
        categoriesBreakdown: categoriesMap,
        hourlyDistribution,
        callTypesMap,
        multiCaseSuspects
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/users', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const users = (await db.getUsers()).map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      badgeNumber: u.badgeNumber,
      department: u.department,
      createdAt: u.createdAt
    }));
    res.json({ success: true, users });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/audit-logs', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const logs = await db.getAuditLogs(100);
    res.json({ success: true, logs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start Server
async function startServer() {
  try {
    await db.ready;
    await seedInitialData(db);

    if (!process.env.VERCEL) {
      app.listen(PORT, () => {
        console.log(`====================================================`);
        console.log(`CDR Analyser Backend running on http://localhost:${PORT}`);
        console.log(`Database Engine: ${process.env.DATABASE_URL ? 'Neon PostgreSQL' : 'High-Scale SQLite (WAL Mode)'}`);
        console.log(`Admin Portal: admin@police.gov.in / admin123`);
        console.log(`Officer Portal: officer@police.gov.in / officer123`);
        console.log(`====================================================`);
      });
    }
  } catch (err) {
    console.error('Fatal Server Startup Error:', err);
  }
}

startServer();

export default app;
