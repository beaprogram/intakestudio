export type Field = {
  key: string;
  label: string;
  type: "text" | "textarea" | "select";
  required: boolean;
  options: string[];
};
