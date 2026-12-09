export class FieldErrors extends Error {
  readonly fields: Record<string, string>;

  constructor(fields: Record<string, string>) {
    super([...new Set(Object.values(fields))].join(' '));
    this.fields = fields;
  }
}
