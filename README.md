<<<<<<< HEAD
# 🏪 Rossmann Sales Forecasting AI Platform

A production-grade AI-powered SaaS application for predicting daily Rossmann store sales using a tuned LightGBM model.

## 📊 Model Performance
| Metric | Value | Description |
|--------|-------|-------------|
| **R²** | 96.9% | Variance in sales explained |
| **RMSPE** | 9.6% | Root Mean Sq Percentage Error (Kaggle metric) |
| **MAE** | €393 | Average absolute error per day |
| **RMSE** | €535 | Root mean squared error |

Model: **LightGBM** with 992 estimators, tuned via **Optuna** (50 trials), validated with **TimeSeriesSplit** (5 folds).

---

## 🗂️ Project Structure

```
sales-forecasting-app/
├── backend/                 # FastAPI backend
│   ├── app/
│   │   ├── main.py          # FastAPI entry point
│   │   ├── core/            # Settings, security
│   │   ├── database/        # SQLAlchemy async setup
│   │   ├── ml/              # Model loader, feature engineering, predictor
│   │   ├── models/          # ORM models (Prediction, Report)
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── services/        # Business logic
│   │   └── api/routers/     # API endpoints
│   └── tests/               # pytest tests
├── frontend/                # Next.js 14 frontend
│   ├── app/
│   │   ├── page.tsx         # Landing page
│   │   ├── dashboard/       # Dashboard pages
│   │   │   ├── page.tsx     # Overview
│   │   │   ├── predict/     # Prediction form
│   │   │   ├── history/     # Prediction history
│   │   │   ├── analytics/   # Charts & metrics
│   │   │   ├── model-info/  # Model details
│   │   │   ├── assistant/   # AI chatbot
│   │   │   └── settings/    # Configuration
│   │   ├── components/      # Reusable components
│   │   └── lib/             # API client, store, utils
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- The trained model files (already in `models/` directory)

### 1. Backend Setup

```bash
cd sales-forecasting-app/backend

# Install dependencies
pip install fastapi uvicorn pydantic pydantic-settings sqlalchemy aiosqlite lightgbm joblib numpy pandas scikit-learn python-multipart python-dotenv openai httpx pytest pytest-asyncio

# Copy environment file
cp .env.example .env
# Edit .env to set OPENAI_API_KEY (optional, for full AI assistant)

# Run the API server
uvicorn app.main:app --reload --port 8000
```

The API will be available at:
- **http://localhost:8000** — Root
- **http://localhost:8000/docs** — Swagger UI (interactive API docs)
- **http://localhost:8000/redoc** — ReDoc

### 2. Frontend Setup

```bash
cd sales-forecasting-app/frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

The frontend will be available at **http://localhost:3000**

---

## 🔧 API Endpoints

### Predictions
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/predictions/predict` | Generate sales forecast |
| `GET` | `/api/v1/predictions/history` | Get prediction history |
| `DELETE` | `/api/v1/predictions/{id}` | Delete prediction |
| `GET` | `/api/v1/predictions/export` | Export history as CSV |

### Analytics
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/analytics/overview` | Full analytics dashboard data |
| `GET` | `/api/v1/analytics/model-info` | Model metadata & metrics |

### AI Assistant
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/assistant/chat` | Chat with AI assistant |

---

## 🧠 Feature Engineering

The prediction pipeline replicates the notebook's preprocessing exactly:

| Group | Features |
|-------|---------|
| Store | Store, StoreType, Assortment, CompetitionDistance |
| Time | DayOfWeek, Year, Month, Day, WeekOfYear, Quarter, IsWeekend |
| Cyclical | month_sin/cos, dow_sin/cos, woy_sin/cos |
| Promotion | Promo, Promo2, promo2_active |
| Holiday | StateHoliday, SchoolHoliday |
| Lag | lag_7, lag_14, lag_30 |
| Rolling | rolling_mean_7, rolling_mean_30, rolling_std_7 |
| Competition | competition_open_days |

---

## 🧪 Running Tests

```bash
cd sales-forecasting-app/backend
pytest tests/ -v
```

---

## 🔑 Environment Variables

### Backend (.env)
```
DATABASE_URL=sqlite+aiosqlite:///./data/forecasting.db
MODEL_PATH=../models/final_lgbm_model.pkl
SCALER_PATH=../models/scaler.pkl
MODEL_INFO_PATH=../models/model_info.json
FEATURES_PATH=../processed_data/features.json
OPENAI_API_KEY=sk-your-key-here  # Optional
OPENAI_MODEL=gpt-4o-mini
ALLOWED_ORIGINS=http://localhost:3000
```

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

---

## 📱 Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page with hero, metrics, features |
| `/dashboard` | Overview with stats and charts |
| `/dashboard/predict` | Sales prediction form |
| `/dashboard/history` | Prediction history with filters |
| `/dashboard/analytics` | Interactive analytics dashboard |
| `/dashboard/model-info` | Model details and features |
| `/dashboard/assistant` | AI chatbot |
| `/dashboard/settings` | Configuration |

---

## 🛠️ Tech Stack

**Backend:** FastAPI · SQLAlchemy (async) · SQLite · Pydantic v2 · LightGBM · Pandas · OpenAI

**Frontend:** Next.js 14 · TypeScript · Tailwind CSS · Framer Motion · Recharts · React Query · Zustand · React Hook Form · Zod
=======
# NHA-4-212
Auto generated repo 212
>>>>>>> aedbaa26fc6091d5ae0af1adfb4015c6eb729e52
