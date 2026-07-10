import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

// Request logging
api.interceptors.request.use((config) => {
  console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`);
  return config;
});

// Error handling
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const message =
      error.response?.data?.detail ||
      error.message ||
      "An unexpected error occurred";
    return Promise.reject(new Error(message));
  }
);

// === Prediction API ===
export const predictSales = (data: PredictionRequest) =>
  api.post<PredictionResponse>("/predictions/predict", data).then((r) => r.data);

export const getPredictionHistory = (params: HistoryParams) =>
  api.get<PredictionHistoryResponse>("/predictions/history", { params }).then((r) => r.data);

export const deletePrediction = (id: number) =>
  api.delete(`/predictions/${id}`).then((r) => r.data);

export const exportPredictions = (params?: Record<string, string>) =>
  `${API_BASE}/predictions/export?${new URLSearchParams(params).toString()}`;

// === Analytics API ===
export const getAnalytics = (store_id?: number) =>
  api.get<AnalyticsResponse>("/analytics/overview", { params: { store_id } }).then((r) => r.data);

export const getModelInfo = () =>
  api.get<ModelInfo>("/analytics/model-info").then((r) => r.data);

// === Assistant API ===
export const chatWithAssistant = (data: AssistantRequest) =>
  api.post<AssistantResponse>("/assistant/chat", data).then((r) => r.data);

// === Health ===
export const healthCheck = () =>
  axios.get("http://localhost:8000/health").then((r) => r.data);

// === Types ===
export interface PredictionRequest {
  store: number;
  store_type: string;
  assortment: string;
  date: string;
  competition_distance: number;
  competition_open_since_month?: number;
  competition_open_since_year?: number;
  promo: number;
  promo2: number;
  promo_interval?: string;
  state_holiday: string;
  school_holiday: number;
  lag_7: number;
  lag_14: number;
  lag_30: number;
  rolling_mean_7: number;
  rolling_mean_30: number;
  rolling_std_7: number;
  notes?: string;
}

export interface PredictionResponse {
  id: number;
  predicted_sales: number;
  confidence_lower: number;
  confidence_upper: number;
  confidence_pct: number;
  risk_level: "LOW" | "MEDIUM" | "HIGH";
  recommendations: string[];
  explanation: string;
  feature_importances: { feature: string; importance: number; value: number }[];
  store: number;
  date: string;
  created_at: string;
}

export interface PredictionHistoryItem {
  id: number;
  store: number;
  date: string;
  predicted_sales: number;
  confidence_lower: number;
  confidence_upper: number;
  risk_level: string;
  promo: number;
  state_holiday: string;
  school_holiday: number;
  created_at: string;
}

export interface PredictionHistoryResponse {
  items: PredictionHistoryItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface HistoryParams {
  page?: number;
  page_size?: number;
  store?: number;
  risk_level?: string;
  date_from?: string;
  date_to?: string;
}

export interface AnalyticsResponse {
  overview: {
    total_predictions: number;
    avg_predicted_sales: number;
    high_risk_count: number;
    medium_risk_count: number;
    low_risk_count: number;
    avg_confidence: number;
    top_store: number | null;
    predictions_today: number;
  };
  model_metrics: {
    mae: number;
    rmse: number;
    r2: number;
    rmspe: number;
    model_type: string;
    n_estimators: number;
    learning_rate: number;
    max_depth: number;
    best_rmspe: number;
  };
  feature_importance: { feature: string; importance: number; group: string }[];
  daily_trend: { date: string; predicted_sales: number }[];
  store_breakdown: { store: number; total_predictions: number; avg_predicted_sales: number }[];
}

export interface ModelInfo {
  model_type: string;
  metrics: { MAE: number; RMSE: number; R2: number; RMSPE: number };
  best_params: Record<string, number>;
  best_rmspe: number;
  features: string[];
  n_features: number;
  training_details: Record<string, string>;
  dataset: Record<string, string | number>;
}

export interface AssistantRequest {
  message: string;
  history: { role: string; content: string }[];
  context?: Record<string, unknown>;
}

export interface AssistantResponse {
  reply: string;
  timestamp: string;
}
