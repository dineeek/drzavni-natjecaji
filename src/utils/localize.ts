import type messages from '../../public/_locales/hr/messages.json';

export type MessageKey = keyof typeof messages;
type CountKeyOf<Key> = Key extends `${infer CountKey}_other` ? CountKey : never;

export function localize(
  key: MessageKey,
  substitutions?: string | string[]
): string {
  return chrome.i18n.getMessage(key, substitutions);
}

export const getLocale = (): string => localize('locale');

export function localizeCount(
  key: CountKeyOf<MessageKey>,
  count: number
): string {
  const pluralForm = new Intl.PluralRules(getLocale()).select(count);

  return chrome.i18n.getMessage(`${key}_${pluralForm}`, String(count));
}
