# 🛡️ CDRMaster - Law Enforcement Call Detail Record (CDR) Analyser & Crime Intelligence Platform

[![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite%20%2B%20TailwindCSS-blue.svg)](https://vitejs.dev/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-green.svg)](https://nodejs.org/)
[![Database](https://img.shields.io/badge/Database-SQLite%203%20(WAL%20Mode)-orange.svg)](https://sqlite.org/)
[![Capacity](https://img.shields.io/badge/Capacity-200%2C000%2B%20Records%20(High--Speed)-purple.svg)]()
[![License](https://img.shields.io/badge/Police%20Tech-Law%20Enforcement%20Grade-red.svg)]()

A high-performance, military-grade **Call Detail Record (CDR) Analysis & Crime Suspect Geospatial Intelligence Platform** built for Police Special Cells, Cyber Crime Units, and Intelligence Agencies.

Engineered to process **200,000+ call records (2 Lakh+ entries)** with zero lag, sub-millisecond database queries, GPU-accelerated Leaflet Canvas rendering, and automated cross-case suspect link analysis.

---

## 🌟 Key Features

### 1. ⚡ High-Capacity Big Data Engine (200,000+ Rows)
- **SQLite 3 with WAL Mode**: Optimized write-ahead logging with a 64MB cache and B-Tree indexes on `caseId`, `caller`, `called`, and `timestamp`.
- **High-Speed Bulk Ingestion**: Ingests **25,000 records in 1.04 seconds** via chunked transaction pipelines.
- **Instant Aggregations**: Queries aggregated caller/target statistics in **24ms** across thousands of unique numbers.

### 2. 🗺️ GPU Canvas-Accelerated Geospatial Radar
- **60 FPS Canvas Map (`L.canvas()`)**: Smoothly plots thousands of cellular tower coordinates without DOM bloat.
- **Dynamic Chronological Route Tracking**: Interactive toggleable polyline movement routes with start (🚩) and end (🏁) checkpoints.
- **Crime Playback Timeline Simulation**: Step-by-step or automated animated playback of suspect movement across cell towers with speed control (1x, 2x, 4x, 8x).
- **Multiple Map Layers**: Dark Tactical, Satellite Imagery, Street Radar, and Terrain Topo views.

### 3. 🛰️ Exact GPS & Indian Telecom Location Intelligence
- **Multi-Format Coordinate Parser**:
  - Pure Decimals: `28.630412, 77.217724` (up to 6 decimal precision / ~1 meter).
  - DMS (Degrees, Minutes, Seconds): `28°39'06.1"N, 77°11'26.2"E`.
  - Combined Lat/Long strings & Google Maps URLs (`?q=27.784502,76.94293`).
- **Swapped Coordinates Auto-Inversion**: Automatically detects and corrects reversed Latitude/Longitude values.
- **Multi-Sheet BTS Master Support**: Cross-references Cell IDs across sheets (`Max Stay`, `Day Max Stay`, `Night Max Stay`, `WorkHome Location`).
- **LAC Cluster & Indian Locality Gazetteer**: Integrates 500+ Indian districts, tehsils, and police station localities.

### 4. 🚨 Cross-Case Suspect Match Intelligence
- Automatically compares newly uploaded CDR files against suspect registries across all police cases.
- Instantly triggers a **Priority Intelligence Alert** modal when a suspect or mule number linked to prior FIRs/cases is detected.

### 5. 👥 Multi-Role Access Control & Isolated Multi-Tab Sessions
- **Superintendent / Admin Portal**: Real-time KPI analytics, audit trails, active case registry, suspect intelligence database, and user management.
- **Investigating Officer Portal**: Focused case investigation workspace, CDR file uploader, target number filter, split-screen geospatial view, and call logs analyzer.
- **Independent Tab Concurrency**: Session storage tokens allow running Admin in one browser tab and Officer in another without state collision.

### 6. 📊 Detailed CDR Call Logs & Excel Export
- Paginated server-side table view with fast searching across callers, called parties, cell IDs, and location names.
- One-click **Export to Excel (.xlsx)** for formal court case filings.
- **Safe "Clear Call Data Records"**: Clear call logs and map hits for a case while preserving case metadata, FIR numbers, and notes.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS, Leaflet, Lucide Icons, SheetJS (`xlsx`).
- **Backend**: Node.js, Express, Better-SQLite3 / SQLite3, Multer, JWT, Bcrypt.js.
- **Renderer**: Leaflet Canvas 2D GPU acceleration.

---

## 🚀 Quick Start Guide

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher)
- [npm](https://www.npmjs.com/)

### 1. Clone the Repository
```bash
git clone https://github.com/CyberHunter9680/CDRMaster.git
cd CDRMaster
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Start the Development Server
```bash
npm run dev
```

The application will start concurrently:
- **Frontend App**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:5001](http://localhost:5001)

---

## 🔐 Default Access Credentials

| Portal | Email | Password | Role |
| :--- | :--- | :--- | :--- |
| **Admin Command Center** | `admin@police.gov.in` | `admin123` | Superintendent / Admin |
| **Investigating Officer** | `officer@police.gov.in` | `officer123` | Inspector / IO |

---

## 📁 Supported CDR Formats

The built-in intelligence parser supports Excel (`.xlsx`, `.xls`) and CSV files from all Indian Telecom Service Providers:
- **Airtel**
- **Reliance Jio**
- **Vodafone Idea (Vi)**
- **BSNL / MTNL**

Auto-detects columns:
`CdrNo`, `B Party`, `Date`, `Time`, `Duration`, `Call Type`, `First Cell ID`, `Lat-Long-Azimuth`, `First Cell ID Address`, `Main City`, `IMEI`, `IMSI`, `Location URL`, `Roaming Circle`.

---

## 🛡️ License

Law Enforcement & Intelligence Investigation Tool. Developed for authorized security and forensic analysis operations.
