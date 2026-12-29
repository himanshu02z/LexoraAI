import { ModeId, ModeOption, ToneId, ToneOption } from '../types/writing';

export const DEFAULT_MAX_INPUT_CHARS = 5000;

export const EDITOR_PLACEHOLDER =
  'Start typing or paste your sentence here. Let Lexora AI make your writing better...';

export const TONE_OPTIONS: ToneOption[] = [
  {
    id: 'professional',
    label: 'Professional',
    description: 'Polished, workplace-friendly, and clear.',
  },
  {
    id: 'casual',
    label: 'Casual',
    description: 'Relaxed, natural, and conversational.',
  },
  {
    id: 'friendly',
    label: 'Friendly',
    description: 'Warm, approachable, and positive.',
  },
  {
    id: 'formal',
    label: 'Formal',
    description: 'Respectful, structured, and sophisticated.',
  },
  {
    id: 'confident',
    label: 'Confident',
    description: 'Assertive, clear, and impactful without sounding arrogant.',
  },
  {
    id: 'academic',
    label: 'Academic',
    description: 'Objective, precise, and suitable for academic writing.',
  },
  {
    id: 'persuasive',
    label: 'Persuasive',
    description: 'Convincing and engaging.',
  },
  {
    id: 'simple',
    label: 'Simple',
    description: 'Easy-to-understand language without unnecessary complexity.',
  },
  {
    id: 'creative',
    label: 'Creative',
    description: 'Expressive, interesting, and engaging.',
  },
  {
    id: 'humorous',
    label: 'Humorous',
    description: 'Light-hearted and witty where appropriate.',
  },
];

export const MODE_OPTIONS: ModeOption[] = [
  {
    id: 'fix_grammar',
    label: 'Fix Grammar',
    description: 'Correct spelling, grammar, punctuation, and sentence construction.',
  },
  {
    id: 'rewrite',
    label: 'Rewrite',
    description: 'Rewrite the input naturally while preserving its meaning.',
  },
  {
    id: 'improve_clarity',
    label: 'Improve Clarity',
    description: 'Make the sentence easier to understand.',
  },
  {
    id: 'make_concise',
    label: 'Make Concise',
    description: 'Remove unnecessary words without losing important information.',
  },
  {
    id: 'expand',
    label: 'Expand',
    description: 'Elaborate on the original text while maintaining its intent.',
  },
  {
    id: 'enhance_vocabulary',
    label: 'Enhance Vocabulary',
    description: 'Improve word choice and vocabulary naturally.',
  },
];

export const TONE_LOOKUP: Record<ToneId, ToneOption> = TONE_OPTIONS.reduce(
  (acc, option) => {
    acc[option.id] = option;
    return acc;
  },
  {} as Record<ToneId, ToneOption>
);

export const MODE_LOOKUP: Record<ModeId, ModeOption> = MODE_OPTIONS.reduce(
  (acc, option) => {
    acc[option.id] = option;
    return acc;
  },
  {} as Record<ModeId, ModeOption>
);

export const SAMPLE_PROMPTS: string[] = [
  "Hey, I need the project report by tomorrow because the client meeting got moved up and we didn't finish reviewing it yet.",
  "He don't knows how to write properly, so I am going to help him make his presentation more better before monday.",
  'I am writing to ask if maybe you could possibly send over the updated budget figures whenever you get a free chance.',
];
