# Expense & Tax Tracking — System Architecture

## Overview
The Expense & Tax Tracking application is a standalone web application for tracking house-related expenses, travel reimbursements, and tax-relevant improvements. It runs on **CT115 (expense-tracker)** and stores data in PostgreSQL on **CT104 (trackerDB)**. No Home Assistant integration. Local network access only.

## Repository
**GitHub**: `gavinfischer-keenan/ExpenseTaxTracking`

## Infrastructure

### CT115 (expense-tracker)
- **OS**: Debian 13 (Trixie) LXC container on Proxmox VE host (192.168.1.100)
- **IP**: DHCP (will be staticized later)
- **Runtime**: Node.js 20 LTS, PM2 process manager
- **OCR**: Tesseract OCR + tesseract-ocr-eng (installed, for future receipt parsing)
- **Application**: `/opt/expense-tracker/`
- **PM2 Services**:
  - `expense-api` (port 3001) — Express.js REST API
  - `expense-client` (port 8080) — Static file server for built React client

### CT104 (trackerDB) — Database
- **Database**: `expense_db` (PostgreSQL, shared server with `tracking_db`)
- **Credentials**: `tracker` / `pukalani`
- **Host**: 192.168.1.104:5432

## Database Schema

### `expenses` table
Core transaction records.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | SERIAL | PRIMARY KEY | Auto-increment |
| date | DATE | NOT NULL | Transaction date |
| amount | NUMERIC(10,2) | NOT NULL | Pre-tax amount |
| vendor_name | TEXT | | Store/vendor name |
| description | TEXT | | Item description |
| part_number | TEXT | | Vendor part number |
| sku | TEXT | | SKU number |
| tax_amount | NUMERIC(10,2) | | Tax portion |
| total_with_tax | NUMERIC(10,2) | | Grand total |
| num_items | INTEGER | | Item count |
| payment_type | TEXT | | Cash/credit/etc |
| location | TEXT | | Purchase location |
| person | TEXT | NOT NULL, CHECK IN ('Gavin','Trish','Jamie','Chris') | Who spent |
| category | TEXT | CHECK IN ('house_improvement','travel_reimbursable') | NULL = unflagged |
| is_reimbursed | BOOLEAN | DEFAULT false | Reimbursement status |
| import_source | TEXT | DEFAULT 'manual' | 'manual', 'csv', 'json', etc |
| receipt_file | TEXT | | Uploaded receipt path |
| notes | TEXT | | Free-form notes |
| created_at | TIMESTAMPTZ | DEFAULT NOW() | Record creation |
| updated_at | TIMESTAMPTZ | DEFAULT NOW() | Last update |

**Critical rule**: Expenses with `category IS NULL` (unflagged) are **excluded from all totals**. They appear in lists with a warning but do not count toward reimbursement calculations.

### `reimbursements` table
Payment records when someone is paid back.

| Column | Type | Constraints |
|--------|------|-------------|
| id | SERIAL | PRIMARY KEY |
| entered_by | TEXT | NOT NULL, CHECK IN ('Gavin','Trish','Jamie','Chris') |
| reimbursed_to | TEXT | NOT NULL, CHECK IN ('Gavin','Trish','Jamie','Chris') |
| amount | NUMERIC(10,2) | NOT NULL |
| notes | TEXT | |
| created_at | TIMESTAMPTZ | DEFAULT NOW() |

### `import_logs` table
Audit trail for file imports.

| Column | Type | Notes |
|--------|------|-------|
| id | SERIAL | PRIMARY KEY |
| source | TEXT | 'csv', 'json', etc |
| filename | TEXT | Original filename |
| rows_imported | INTEGER | Success count |
| rows_skipped | INTEGER | Error count |
| errors | JSONB | Error details |
| created_at | TIMESTAMPTZ | DEFAULT NOW() |

## API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/health` | GET | Health check with DB status |
| `/api/expenses` | GET | List expenses (filters: category, person, is_reimbursed, vendor_name, date_from, date_to) |
| `/api/expenses` | POST | Create expense (manual entry) |
| `/api/expenses/:id` | PUT | Update expense |
| `/api/expenses/:id` | DELETE | Delete expense |
| `/api/expenses/summary` | GET | Aggregated stats: by-person, by-category, totals, unflagged count |
| `/api/expenses/list-report` | GET | Filtered list + footer totals (total_amount, paid_count, unpaid_count) |
| `/api/import/csv` | POST | Upload & import CSV file (legacy, imports all rows) |
| `/api/import/csv/preview` | POST | Parse CSV file, return normalized rows for user selection |
| `/api/import/csv/selected` | POST | Import only user-selected rows from preview (JSON body) |
| `/api/import/json` | POST | Upload & import JSON file |
| `/api/import/receipt` | POST | Upload receipt image (OCR placeholder) |
| `/api/reimbursements` | GET | List all reimbursements |
| `/api/reimbursements` | POST | Record a reimbursement |
| `/api/reimbursements/:id` | DELETE | Delete a reimbursement (removed from all totals) |

## Frontend Architecture

**Stack**: React 19 + Vite, Chart.js for charts, hash-based routing (no react-router).

### Pages
1. **Dashboard** (`#dashboard`) — Summary cards, pie chart, unflagged warnings, quick-add
2. **Add Expense** (`#add`) — Full manual entry form, edit mode via `#add?edit=ID`
3. **Import Center** (`#import`) — CSV/JSON upload with preview, placeholder for future automated parsers
4. **Expense List** (`#expenses`) — Filtered list with live totals footer
5. **Reimbursements** (`#reimbursements`) — Record payments, view history
6. **Reports** (`#reports`) — Per-person/category summaries, pie charts

### Design
- Dark glassmorphism theme, Inter font
- Accent blue (#4fc3f7), success green (#81c784), danger red (#ef5350)

## Import Architecture

### Currently Active
- **Manual entry** — Full form with all fields
- **CSV import** — Auto-detects common column names (date/Date/DATE, amount/Amount, vendor/Vendor/merchant, description/Description)
- **JSON import** — Array of expense objects with matching field names

### Future (Built per vendor with examples)
The UI shows an "Add Import Means" placeholder. Automated parsers will be developed case-by-case:
- Lowe's receipt OCR (Tesseract + regex)
- Amazon order export parsing
- Credit card statement CSV
- Each parser lives in `server/parsers/` following the pluggable pattern

## Validation Rules
1. **Required fields**: date, amount, person
2. **Person**: must be one of 'Gavin', 'Trish', 'Jamie', 'Chris'
3. **Category**: if provided, must be 'house_improvement' or 'travel_reimbursable'
4. **Unflagged entries**: expenses without category are flagged, excluded from all totals and reimbursement calculations
5. **Reimbursements**: require entered_by, reimbursed_to, and amount

## Testing
- **24 API integration tests** via Vitest
- Run: `cd /opt/expense-tracker/server && API_BASE=http://localhost:3001 npx vitest run`
- Tests cover: CRUD, validation, filtering, summary aggregation, unflagged exclusion, reimbursements, CSV selective import, reimbursement delete
