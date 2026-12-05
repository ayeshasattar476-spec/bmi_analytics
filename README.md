# Lifestyle & BMI Analytics Platform

**University Research Project:** *Analyzing Lifestyle Patterns Within Different Obesity Categories*

A full-stack health-tech analytics web application built with **React + Vite + Tailwind CSS + Recharts** on the frontend and **Python FastAPI + SQLAlchemy (SQLite / MySQL-ready)** on the backend. The platform integrates the official UCI Machine Learning Repository dataset (`ObesityDataSet_raw_and_data_sinthetic.csv`) to study how dietary habits, physical activity, hydration, meal frequency, and screen-time exposure vary within and across BMI-defined obesity categories.

---

## Project Architecture

```text
DATA/
├── data/
│   └── ObesityDataSet_raw_and_data_sinthetic.csv   # Official UCI Obesity Dataset (2,111 rows, 17 columns)
├── backend/
│   ├── requirements.txt
│   ├── .env.example
│   ├── app/
│   │   ├── config.py              # App settings, SQLite/MySQL URL, default profile thresholds
│   │   ├── database.py            # SQLAlchemy engine & session dependency
│   │   ├── models.py              # ORM models (DatasetImport, ObesityRecord)
│   │   ├── schemas.py             # Pydantic validation & response schemas
│   │   ├── main.py                # FastAPI app, startup CSV auto-loader, REST API endpoints
│   │   └── services/              # all classes - see "Backend Object-Oriented Design"
│   │       ├── base.py, bmi.py, profiler.py, categories.py, profile_tally.py
│   │       └── csv_loader.py, upload_validator.py, analytics.py
│   └── tests/
│       └── test_api.py            # Pytest suite covering BMI, CSV errors, profiling & analytics
└── frontend/
    ├── package.json
    ├── vite.config.js             # Proxies /api -> http://127.0.0.1:8000
    ├── tailwind.config.js
    └── src/
        ├── api/client.js          # REST API client
        ├── components/            # Navbar, Footer, BmiVisualScale, HeroIllustration, StatCard, DatasetUploader
        └── pages/                 # HomePage, BmiCalculatorPage, LifestyleAnalysisPage, DashboardPage, ResearchInsightsPage, AboutPage
```

---

## Features & Modules

1. **Home / Landing Page**: Introduces the analytical motivation—why BMI alone cannot capture daily behavioral patterns—and links directly to the BMI Calculator and Lifestyle Analytics Dashboard.
2. **BMI Calculator**: Computes `BMI = Weight (kg) / Height (m)²`, classifies adult values (`Underweight`, `Normal weight`, `Overweight`, `Obesity Class I–III`), displays a proportional visual scale, includes a screening vs. diagnosis disclaimer, and detects ages under 20 to explain that age- and sex-specific BMI percentiles are required instead of adult cutoffs.
3. **Lifestyle Analysis**: Evaluates the 7 core UCI lifestyle indicators (`FAF`, `FAVC`, `FCVC`, `TUE`, `CAEC`, `CH2O`, `NCP`) and generates physical activity, dietary, and screen-time observations alongside one of three configurable descriptive profiles (`Higher-activity profile`, `Mixed profile`, `Lower-activity profile`).
4. **Data Analytics Dashboard**: Powered strictly by real database records (`2,111` UCI rows when loaded, or any uploaded UCI-format CSV). Includes category filtering, CSV upload with strict error handling, column/type schema inspector, and 6 interactive Recharts visualizations.
5. **Research Insights (5 Experiments)**: Presents Category Analysis, Lifestyle Variation, Profile Identification, Category Comparison, and an interactive **Threshold Testing** workbench that re-evaluates all dataset records in real time as rule cutoffs change.
6. **About Project**: Documents introduction, problem statement, research questions, objectives, methodology, and official [UCI Dataset #544](https://archive.ics.uci.edu/dataset/544/estimation+of+obesity+levels+based+on+eating+habits+and+physical+condition) attribution.

---

## Configurable Lifestyle Profile Rules

Default thresholds (configurable in `backend/app/config.py`, the Lifestyle Analysis page, and Experiment 05):

- **Higher-activity profile**: `FAF >= 1.5` AND `TUE <= 1.0` AND `FCVC >= 2.0`
- **Lower-activity profile**: `FAF <= 0.75` AND (`TUE >= 1.0` OR `FAVC == 'yes'`)
- **Mixed profile**: All intermediate or contrasting behavioral combinations.

> *Disclaimer:* These groupings are project-defined analytical profiles, not medical diagnoses.

---

## Installation & Running Locally

### 1. Backend Setup (FastAPI + SQLite)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

On startup, the backend automatically initializes SQLite (`backend/lifestyle_analytics.db`) and imports `data/ObesityDataSet_raw_and_data_sinthetic.csv` if no dataset is active yet.

### 2. Frontend Setup (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### 3. Importing or Replacing the UCI CSV Dataset

- **Automatic**: Place `ObesityDataSet_raw_and_data_sinthetic.csv` in `data/` and start the backend (or click **Load Official UCI CSV** on the Dashboard).
- **Manual Upload**: Use the **Upload CSV** button on the Dashboard page to validate and ingest any CSV matching the 17-column UCI schema. Malformed files or missing columns return clear validation error messages.

---

## Migrating from SQLite to MySQL

All ORM models in `backend/app/models.py` use explicit column lengths and standard SQLAlchemy types compatible with MySQL 8+. To switch to MySQL:

1. Create a database in MySQL: `CREATE DATABASE lifestyle_analytics CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
2. Set `DATABASE_URL` in `backend/.env`:
   ```env
   DATABASE_URL=mysql+pymysql://username:password@127.0.0.1:3306/lifestyle_analytics
   ```
3. Restart `uvicorn app.main:app` — tables and the UCI dataset will automatically populate in MySQL.

---

## REST API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health and active record count |
| `POST` | `/api/bmi/calculate` | Calculate BMI, adult category, and under-20 guidance |
| `GET` | `/api/lifestyle/thresholds` | Fetch default configurable profile thresholds |
| `POST` | `/api/lifestyle/analyze` | Evaluate 7-factor lifestyle questionnaire |
| `GET` | `/api/dataset/status` | Active dataset metadata and detected CSV column types |
| `POST` | `/api/dataset/upload` | Validate and import uploaded CSV file |
| `POST` | `/api/dataset/load-official` | Load/reload `data/ObesityDataSet_raw_and_data_sinthetic.csv` |
| `DELETE` | `/api/dataset/clear` | Clear active dataset to inspect empty state |
| `GET` | `/api/analytics/dashboard?category=All` | Compute real category & lifestyle statistics |
| `POST` | `/api/analytics/threshold-test` | Re-run profile classification across dataset with custom thresholds |
| `GET` | `/api/analytics/research-insights` | Empirical summaries for the 5 research experiments |

---

## Deploying to Vercel (frontend + backend in ONE project)

The repo root is configured so a single Vercel project serves both parts:
the React build from `frontend/` and the FastAPI backend as a Python serverless function (`api/index.py`).
Because both live on the same domain, no CORS setup and no `VITE_API_BASE_URL` are needed.

1. Push this repository to GitHub.
2. In [Vercel](https://vercel.com) choose **Add New -> Project** and import the repo.
3. Leave **Root Directory** empty (the repository root) and **Framework Preset** as `Other`.
   Everything else is read from `vercel.json`. Click **Deploy**.
4. Open `https://<your-app>.vercel.app/api/health` - it should return `"dataset_loaded": true, "record_count": 2111`.

How it works: `requirements.txt` (root) is installed for the function, `backend/data/*.csv` is bundled with it,
and the SQLite database is created in `/tmp` and filled from the bundled CSV on every cold start.

**Serverless limits to know about**
- `/tmp` is temporary and not shared between function instances: an uploaded CSV can disappear after a while
  and the official UCI dataset is reloaded automatically.
- Uploads are limited to 4 MB (Vercel rejects request bodies above ~4.5 MB).
- For permanent storage set `DATABASE_URL` to a hosted MySQL/PostgreSQL database in the Vercel project settings.

Updating later: `git add . && git commit -m "..." && git push` - Vercel redeploys automatically.

---

## Backend Object-Oriented Design

| Class | File | Role |
| --- | --- | --- |
| `LifestyleAnalyticsApp` | `app/main.py` | Builds the FastAPI app; every route is a method |
| `DatasetBootstrapper` | `app/main.py` | Creates tables and loads the UCI CSV when the database is empty |
| `DatabaseManager` | `app/database.py` | Owns the engine and hands out sessions |
| `DatasetImport`, `ObesityRecord` | `app/models.py` | ORM entities (with helper properties) |
| `BaseService` (abstract) | `app/services/base.py` | Parent of all database-backed services |
| `BaseCalculator` (abstract) -> `BMICalculator` | `app/services/bmi.py` | BMI formula and classification |
| `LifestyleObserver` (abstract) -> `PhysicalActivityObserver`, `DietaryObserver`, `ScreenTimeObserver` | `app/services/profiler.py` | Polymorphic observations |
| `LifestyleProfiler` | `app/services/profiler.py` | Rule-based Higher / Mixed / Lower profile classifier |
| `ObesityCategory`, `CategoryRegistry` | `app/services/categories.py` | Category value object and ordered registry |
| `ProfileTally` | `app/services/profile_tally.py` | Counts records per profile |
| `CsvRowParser`, `SchemaInspector`, `CsvDatasetLoader` | `app/services/csv_loader.py` | CSV validation and import |
| `UploadValidator` | `app/services/upload_validator.py` | Upload file name / size checks |
| `Statistics`, `DatasetRepository`, `AnalyticsEngine` | `app/services/analytics.py` | Statistics and analytics |

OOP concepts used: encapsulation (private attributes + properties), inheritance (`BaseService`, `BaseCalculator`,
`LifestyleObserver`), abstraction (abstract base classes), polymorphism (the three observers), composition
(`AnalyticsEngine` has a `DatasetRepository`; `LifestyleProfiler` has observers) and dependency injection (sessions).

---

## Running Backend Tests

```bash
cd backend
pytest -v
```
