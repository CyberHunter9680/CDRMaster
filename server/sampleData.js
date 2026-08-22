import bcrypt from 'bcryptjs';
import * as XLSX from 'xlsx';

export async function seedInitialData(db) {
  try {
    const existingUsers = await db.getUsers();
    if (existingUsers.length === 0) {
      const salt = bcrypt.genSaltSync(10);
      const adminPassword = bcrypt.hashSync('admin123', salt);
      const officerPassword = bcrypt.hashSync('officer123', salt);

      const users = [
        {
          id: 'usr_admin_01',
          name: 'Superintendent R. K. Verma',
          email: 'admin@police.gov.in',
          password: adminPassword,
          role: 'admin',
          badgeNumber: 'IPS-7809',
          department: 'Cyber & Special Crime Cell',
          createdAt: new Date('2025-01-01').toISOString()
        },
        {
          id: 'usr_officer_01',
          name: 'Inspector Rajesh Sharma',
          email: 'officer@police.gov.in',
          password: officerPassword,
          role: 'officer',
          badgeNumber: 'DEL-POL-4412',
          department: 'Anti-Narcotics & Organized Crime',
          createdAt: new Date('2025-01-10').toISOString()
        },
        {
          id: 'usr_officer_02',
          name: 'Sub-Inspector Vikram Singh',
          email: 'vikram@police.gov.in',
          password: officerPassword,
          role: 'officer',
          badgeNumber: 'DEL-POL-8831',
          department: 'Highway Patrol Crime Branch',
          createdAt: new Date('2025-02-01').toISOString()
        }
      ];

      for (const u of users) {
        await db.createUser(u);
      }
      console.log('Default Admin and Officers created in SQLite.');
    }

    const existingSuspects = await db.getSuspects();
    if (existingSuspects.length === 0) {
      const initialSuspects = [
        {
          phoneNumber: '9876543210',
          name: 'Rakesh @ Rocky Bhai',
          alias: 'The Mastermind / Tech Mule',
          riskLevel: 'Critical',
          notes: 'Coordinated OTP spoofing and illegal SIM-box routers. High flight risk.',
          caseId: 'case_cyber_01',
          caseNumber: 'CR-2025/1102',
          caseName: 'Cyber Bank Heist & OTP Syndicate',
          officerName: 'Inspector Rajesh Sharma'
        },
        {
          phoneNumber: '9812345678',
          name: 'Sameer @ Sam Shooter',
          alias: 'Armorer / Vehicle Provider',
          riskLevel: 'High',
          notes: 'Provided fake identity cards and burner devices.',
          caseId: 'case_cyber_01',
          caseNumber: 'CR-2025/1102',
          caseName: 'Cyber Bank Heist & OTP Syndicate',
          officerName: 'Inspector Rajesh Sharma'
        },
        {
          phoneNumber: '9711223344',
          name: 'Dinesh Gurjar',
          alias: 'Truck Route Informer',
          riskLevel: 'Medium',
          notes: 'Passes toll plaza details to hijacking gang.',
          caseId: 'case_highway_02',
          caseNumber: 'CR-2026/0145',
          caseName: 'Highway Cargo Hijacking - NH48',
          officerName: 'Sub-Inspector Vikram Singh'
        }
      ];

      for (const s of initialSuspects) {
        await db.addSuspect(s);
      }
      console.log('Initial Suspect Intelligence Database seeded.');
    }

    const existingCases = await db.getCases();
    if (existingCases.length === 0) {
      const case1 = {
        id: 'case_cyber_01',
        caseNumber: 'CR-2025/1102',
        caseName: 'Cyber Bank Heist & OTP Syndicate',
        officerName: 'Inspector Rajesh Sharma',
        officerEmail: 'officer@police.gov.in',
        category: 'Cyber Crime',
        priority: 'High',
        incidentDate: '2025-11-14',
        status: 'Suspect Identified',
        description: 'Major financial cyber fraud involving ₹4.2 Crore routed through unauthorized SIM-box hubs in Delhi NCR.',
        createdAt: new Date('2025-11-15T09:00:00.000Z').toISOString(),
        updatedAt: new Date('2025-11-20T16:00:00.000Z').toISOString(),
        totalRecords: 19,
        uniqueNumbersCount: 3,
        files: ['cyber_gang_cdr_delhi.xlsx']
      };

      const case2 = {
        id: 'case_highway_02',
        caseNumber: 'CR-2026/0145',
        caseName: 'Highway Cargo Hijacking - NH48',
        officerName: 'Sub-Inspector Vikram Singh',
        officerEmail: 'vikram@police.gov.in',
        category: 'Robbery',
        priority: 'High',
        incidentDate: '2026-01-20',
        status: 'Under Investigation',
        description: 'Armed robbery of container truck carrying electronics near Gurugram-Jaipur highway.',
        createdAt: new Date('2026-01-21T11:30:00.000Z').toISOString(),
        updatedAt: new Date('2026-01-25T14:20:00.000Z').toISOString(),
        totalRecords: 14,
        uniqueNumbersCount: 2,
        files: ['highway_truck_cdr.xlsx']
      };

      await db.createCase(case1);
      await db.createCase(case2);

      const records1 = generateRealisticCDRRows('case_cyber_01', 'CR-2025/1102');
      await db.addCDRRecordsBulk(records1);

      await db.addAuditLog('INITIAL_SETUP', 'SYSTEM', 'Platform SQLite database initialized with cases and indexes.');
      console.log('Sample Cases & CDR Records seeded successfully in SQLite.');
    }
  } catch (err) {
    console.error('Error seeding data:', err);
  }
}

export function generateRealisticCDRRows(caseId, caseNumber) {
  const waypoints = [
    { name: 'Connaught Place Tower 1, New Delhi', lat: 28.6304, lng: 77.2177, timeOffset: 0 },
    { name: 'Karol Bagh Metro Site, New Delhi', lat: 28.6517, lng: 77.1906, timeOffset: 45 },
    { name: 'Chandni Chowk North Tower, Delhi', lat: 28.6506, lng: 77.2303, timeOffset: 95 },
    { name: 'Lajpat Nagar Central, New Delhi', lat: 28.5677, lng: 77.2433, timeOffset: 160 },
    { name: 'Saket City Tower, New Delhi', lat: 28.5244, lng: 77.2167, timeOffset: 220 },
    { name: 'Dwarka Sector 21 Cell, New Delhi', lat: 28.5524, lng: 77.0583, timeOffset: 290 },
    { name: 'Gurugram Cyber City Tower, NCR', lat: 28.4950, lng: 77.0895, timeOffset: 360 },
    { name: 'Aerocity Terminal 3 Tower, Delhi', lat: 28.5562, lng: 77.1000, timeOffset: 440 }
  ];

  const numbers = [
    { num: '9876543210', startIdx: 0, count: 8 },
    { num: '9812345678', startIdx: 1, count: 6 },
    { num: '9988776655', startIdx: 3, count: 5 }
  ];

  const records = [];
  const baseTime = new Date('2026-08-20T08:30:00.000Z').getTime();

  numbers.forEach(target => {
    for (let i = 0; i < target.count; i++) {
      const wp = waypoints[(target.startIdx + i) % waypoints.length];
      const callTime = new Date(baseTime + (wp.timeOffset + i * 20) * 60000);
      const callTypes = ['Outgoing Call', 'Incoming Call', 'SMS Sent', 'Outgoing Call', 'Incoming Call'];
      const callType = callTypes[i % callTypes.length];
      const duration = callType.includes('SMS') ? 0 : 45 + (i * 37) % 240;
      const otherNum = target.num === '9876543210' ? (i % 2 === 0 ? '9812345678' : '9988776655') : '9876543210';

      records.push({
        id: `cdr_${caseId}_${target.num}_${i}`,
        caseId,
        caseNumber,
        caller: target.num,
        called: otherNum,
        targetNumber: target.num,
        callType,
        timestamp: callTime.toISOString(),
        timestampFormatted: callTime.toLocaleString('en-IN', {
          day: '2-digit', month: 'short', year: 'numeric',
          hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true
        }),
        duration,
        cellId: `DEL-TOW-${200 + (target.startIdx + i) * 15}`,
        locationName: wp.name,
        lat: wp.lat + (Math.random() * 0.002 - 0.001),
        lng: wp.lng + (Math.random() * 0.002 - 0.001),
        azimuth: (i * 60) % 360,
        imei: `86749302198${(target.startIdx + i) % 10}4`,
        imsi: `404450912837${(target.startIdx + i) % 10}1`,
        sourceFile: 'sample_cdr_investigation.xlsx'
      });
    }
  });

  return records.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
}

// Function to generate downloadable sample XLSX buffer
export function generateSampleXLSXBuffer() {
  const rows = [
    {
      "Calling Number": "9876543210",
      "Called Number": "9812345678",
      "Call Type": "Outgoing Call",
      "Date & Time": "2026-08-20 09:15:20",
      "Duration (Sec)": 145,
      "Cell Tower ID": "DEL-TOW-215",
      "Tower Location": "Connaught Place Tower 1, New Delhi",
      "Latitude": 28.6304,
      "Longitude": 77.2177,
      "IMEI": "8674930219804"
    },
    {
      "Calling Number": "9876543210",
      "Called Number": "9988776655",
      "Call Type": "Outgoing Call",
      "Date & Time": "2026-08-20 10:00:10",
      "Duration (Sec)": 88,
      "Cell Tower ID": "DEL-TOW-230",
      "Tower Location": "Karol Bagh Metro Site, New Delhi",
      "Latitude": 28.6517,
      "Longitude": 77.1906,
      "IMEI": "8674930219804"
    },
    {
      "Calling Number": "9812345678",
      "Called Number": "9876543210",
      "Call Type": "Incoming Call",
      "Date & Time": "2026-08-20 10:45:00",
      "Duration (Sec)": 210,
      "Cell Tower ID": "DEL-TOW-245",
      "Tower Location": "Chandni Chowk North Tower, Delhi",
      "Latitude": 28.6506,
      "Longitude": 77.2303,
      "IMEI": "8674930219814"
    },
    {
      "Calling Number": "9876543210",
      "Called Number": "9988776655",
      "Call Type": "Outgoing Call",
      "Date & Time": "2026-08-20 12:10:45",
      "Duration (Sec)": 60,
      "Cell Tower ID": "DEL-TOW-260",
      "Tower Location": "Lajpat Nagar Central, New Delhi",
      "Latitude": 28.5677,
      "Longitude": 77.2433,
      "IMEI": "8674930219804"
    },
    {
      "Calling Number": "9822334455",
      "Called Number": "9876543210",
      "Call Type": "Incoming Call",
      "Date & Time": "2026-08-20 13:30:15",
      "Duration (Sec)": 320,
      "Cell Tower ID": "DEL-TOW-275",
      "Tower Location": "Saket City Tower, New Delhi",
      "Latitude": 28.5244,
      "Longitude": 77.2167,
      "IMEI": "8674930219824"
    },
    {
      "Calling Number": "9876543210",
      "Called Number": "9812345678",
      "Call Type": "Outgoing Call",
      "Date & Time": "2026-08-20 15:00:30",
      "Duration (Sec)": 180,
      "Cell Tower ID": "DEL-TOW-290",
      "Tower Location": "Dwarka Sector 21 Cell, New Delhi",
      "Latitude": 28.5524,
      "Longitude": 77.0583,
      "IMEI": "8674930219804"
    },
    {
      "Calling Number": "9876543210",
      "Called Number": "9822334455",
      "Call Type": "Outgoing Call",
      "Date & Time": "2026-08-20 16:45:00",
      "Duration (Sec)": 95,
      "Cell Tower ID": "DEL-TOW-305",
      "Tower Location": "Gurugram Cyber City Tower, NCR",
      "Latitude": 28.4950,
      "Longitude": 77.0895,
      "IMEI": "8674930219804"
    },
    {
      "Calling Number": "9822334455",
      "Called Number": "9812345678",
      "Call Type": "SMS Sent",
      "Date & Time": "2026-08-20 18:10:00",
      "Duration (Sec)": 0,
      "Cell Tower ID": "DEL-TOW-320",
      "Tower Location": "Aerocity Terminal 3 Tower, Delhi",
      "Latitude": 28.5562,
      "Longitude": 77.1000,
      "IMEI": "8674930219824"
    }
  ];

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "CDR_Records");
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}
