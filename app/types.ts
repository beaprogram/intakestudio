export type Field = {
  key: string;
  label: string;
  type: "text" | "textarea" | "select";
  required: boolean;
  options: string[];
};

export function applicationSteps(fields: Field[]): Field[][] {
  const split = Math.ceil(fields.length / 2);
  return fields.length < 2
    ? [fields]
    : [fields.slice(0, split), fields.slice(split)];
}
