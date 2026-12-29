import type { Locale } from '@/settings/schema';
import { useSettings } from '@/state/settingsStore';
import { en } from './en';
import { es, type MessageKey } from './es';

const DICTIONARIES: Record<Locale, Record<MessageKey, string>> = { es, en };

export type Translate = (key: MessageKey) => string;

export const useT = (): Translate => {
  const locale = useSettings((s) => s.locale);
  return (key) => DICTIONARIES[locale][key];
};
