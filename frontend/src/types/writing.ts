/// <reference types="vite/client" />

export type ToneId =
  | 'professional'
  | 'casual'
  | 'friendly'
  | 'formal'
  | 'confident'
  | 'academic'
  | 'persuasive'
  | 'simple'
  | 'creative'
  | 'humorous';

export type ModeId =
  | 'fix_grammar'
  | 'rewrite'
  | 'improve_clarity'
  | 'make_concise'
  | 'expand'
  | 'enhance_vocabulary';

export interface ToneOption {
  id: ToneId;
  label: string;
  description: string;
}

export interface ModeOption {
  id: ModeId;
  label: string;
  description: string;
}

export interface ImproveRequest {
  text: string;
  tone: ToneId;
  mode: ModeId;
}

export interface ImproveResponse {
  id: number | null;
  original_text: string;
  improved_text: string;
  corrections: string[];
  explanation: string;
  detected_language: string;
  tone: ToneId;
  mode: ModeId;
  created_at: string | null;
}

export interface ToneVariationItem {
  tone: ToneId;
  improved_text: string;
  explanation: string;
  detected_language: string;
}

export interface VariationsRequest {
  text: string;
  tones: ToneId[];
  mode: ModeId;
}

export interface VariationsResponse {
  original_text: string;
  mode: ModeId;
  variations: ToneVariationItem[];
}

export interface HistoryItem {
  id: number;
  original_text: string;
  improved_text: string;
  tone: ToneId;
  mode: ModeId;
  corrections: string[];
  explanation: string;
  detected_language: string;
  created_at: string;
}

export interface HistoryListResponse {
  items: HistoryItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  ai_provider: string;
  ai_model: string;
  ai_configured: boolean;
  database: string;
  max_input_chars: number;
}

export interface ApiErrorPayload {
  error?: string;
  detail?: string;
}
