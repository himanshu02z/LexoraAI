import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_MAX_INPUT_CHARS } from '../constants/writingOptions';
import { api, ApiError } from '../services/api';
import {
  HealthResponse,
  ImproveResponse,
  ModeId,
  ToneId,
  ToneVariationItem,
} from '../types/writing';

export function useWritingAssistant() {
  const [text, setText] = useState('');
  const [tone, setTone] = useState<ToneId>('professional');
  const [mode, setMode] = useState<ModeId>('fix_grammar');

  const [result, setResult] = useState<ImproveResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [variations, setVariations] = useState<ToneVariationItem[]>([]);
  const [variationsMode, setVariationsMode] = useState<ModeId>('rewrite');
  const [isLoadingVariations, setIsLoadingVariations] = useState(false);
  const [variationsError, setVariationsError] = useState<string | null>(null);

  const improveInFlightRef = useRef(false);
  const variationsInFlightRef = useRef(false);

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [maxChars, setMaxChars] = useState<number>(DEFAULT_MAX_INPUT_CHARS);

  useEffect(() => {
    if (!isLoading) {
      setElapsedSeconds(0);
      return;
    }
    const startedAt = Date.now();
    const timerId = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => {
      window.clearInterval(timerId);
    };
  }, [isLoading]);

  useEffect(() => {
    let active = true;
    api
      .health()
      .then((data) => {
        if (!active) return;
        setHealth(data);
        if (data.max_input_chars > 0) {
          setMaxChars(data.max_input_chars);
        }
      })
      .catch(() => {
        if (!active) return;
        setHealth(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const validateText = useCallback(
    (input: string): string | null => {
      const trimmed = input.trim();
      if (!trimmed) {
        return 'Please enter or paste some text before clicking Improve My Writing.';
      }
      if (trimmed.length > maxChars) {
        return `Your text is ${trimmed.length.toLocaleString()} characters, which exceeds the ${maxChars.toLocaleString()}-character limit. Please shorten it to continue.`;
      }
      return null;
    },
    [maxChars]
  );

  const improve = useCallback(
    async (overrides?: { text?: string; tone?: ToneId; mode?: ModeId }) => {
      // Synchronous lock prevents duplicate submissions on rapid double-clicks/Enter
      if (improveInFlightRef.current) {
        return false;
      }

      const targetText = overrides?.text ?? text;
      const targetTone = overrides?.tone ?? tone;
      const targetMode = overrides?.mode ?? mode;

      const validationMsg = validateText(targetText);
      if (validationMsg) {
        setError(validationMsg);
        return false;
      }

      improveInFlightRef.current = true;
      setError(null);
      setIsLoading(true);
      try {
        const response = await api.improve({
          text: targetText.trim(),
          tone: targetTone,
          mode: targetMode,
        });
        setResult(response);
        // Clear stale variations only when the source text changed significantly
        if (result && result.original_text !== response.original_text) {
          setVariations([]);
          setVariationsError(null);
        }
        return true;
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.message
            : 'An unexpected error occurred. Please try again.';
        setError(message);
        return false;
      } finally {
        improveInFlightRef.current = false;
        setIsLoading(false);
      }
    },
    [text, tone, mode, validateText, result]
  );

  const generateVariations = useCallback(
    async (selectedTones: ToneId[], targetMode?: ModeId) => {
      if (variationsInFlightRef.current) {
        return false;
      }

      const sourceText = result?.original_text || text;
      const validationMsg = validateText(sourceText);
      if (validationMsg) {
        setVariationsError(validationMsg);
        return false;
      }
      if (selectedTones.length === 0) {
        setVariationsError('Select at least one tone to explore variations.');
        return false;
      }

      const modeToUse = targetMode ?? mode;
      variationsInFlightRef.current = true;
      setVariationsError(null);
      setIsLoadingVariations(true);
      try {
        const response = await api.variations({
          text: sourceText.trim(),
          tones: selectedTones,
          mode: modeToUse,
        });
        setVariations(response.variations);
        setVariationsMode(response.mode);
        return true;
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.message
            : 'Could not generate tone variations right now. Please try again.';
        setVariationsError(message);
        return false;
      } finally {
        variationsInFlightRef.current = false;
        setIsLoadingVariations(false);
      }
    },
    [result, text, mode, validateText]
  );

  const applyVariation = useCallback(
    (variation: ToneVariationItem) => {
      setTone(variation.tone);
      setResult((prev) => {
        const baseOriginal = prev?.original_text || text.trim();
        return {
          id: prev?.id ?? null,
          original_text: baseOriginal,
          improved_text: variation.improved_text,
          corrections: [],
          explanation: variation.explanation,
          detected_language: variation.detected_language,
          tone: variation.tone,
          mode: variationsMode,
          created_at: new Date().toISOString(),
        };
      });
    },
    [text, variationsMode]
  );

  const clearAll = useCallback(() => {
    setText('');
    setResult(null);
    setError(null);
    setVariations([]);
    setVariationsError(null);
  }, []);

  return {
    text,
    setText,
    tone,
    setTone,
    mode,
    setMode,
    result,
    isLoading,
    elapsedSeconds,
    error,
    setError,
    variations,
    variationsMode,
    isLoadingVariations,
    variationsError,
    health,
    maxChars,
    improve,
    generateVariations,
    applyVariation,
    clearAll,
  };
}
