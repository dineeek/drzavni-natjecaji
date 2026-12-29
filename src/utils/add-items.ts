import { toPlainText } from './plain-text';

const isSameText = (first: string, second: string): boolean =>
  toPlainText(first) === toPlainText(second);

export function readItems(text: string, suggestions: string[]): string[] {
  const findSuggestion = (item: string): string | undefined =>
    suggestions.find(suggestion => isSameText(suggestion, item));
  const items = findSuggestion(text) ? [text] : text.split(',');

  return items
    .filter(toPlainText)
    .map(item => findSuggestion(item) ?? item.trim());
}

export const addItems = (items: string[], newItems: string[]): string[] =>
  newItems.reduce(
    (list, item) =>
      list.some(other => isSameText(other, item)) ? list : [...list, item],
    items
  );
