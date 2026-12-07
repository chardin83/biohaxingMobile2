export type Reference = Readonly<{
  label: string;
  authors: string;
  year: number;
  url: string;
}>;

export type ReferenceText = Readonly<{
  descriptionKey: string;
  references?: readonly Reference[];
}>;
