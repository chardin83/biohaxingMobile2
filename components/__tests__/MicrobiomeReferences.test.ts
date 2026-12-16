import en from '@/locales/en/microbiome.json';
import { microbiome } from '@/locales/microbiome';
import sv from '@/locales/sv/microbiome.json';

describe.each([['sv', sv], ['en', en]] as const)('%s microbiome profiles', (_, translations) => {
  it.each(microbiome)('resolves headings and all citations for $id', ({ descriptionKey, references }) => {
    const [key, field] = descriptionKey.split('.');
    expect(field).toBe('description');
    const text = translations[key as keyof typeof translations].description;
    expect(text).toMatch(/^## .+/m);
    const numbers = Array.from(text.matchAll(/\((\d+(?:,\s*\d+)*)\)/g), match => match[1].split(',').map(Number)).flat();
    expect(references.length).toBeGreaterThan(0);
    expect(new Set(numbers)).toEqual(new Set(references.map((_source, index) => index + 1)));
    for (const reference of references) expect(reference.url).toMatch(/^https:\/\//);
  });
});
