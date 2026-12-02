"use client";
import { useActionState, useState } from "react";
import type { Field } from "../../types";
import { saveDraft, type ActionState } from "../../actions";

export default function DraftForm({
  id,
  fields,
  answers,
  revision,
}: {
  id: string;
  fields: Field[];
  answers: Record<string, string>;
  revision: number;
}) {
  const [state, action, pending] = useActionState(saveDraft.bind(null, id), {
    message: "",
    errors: {},
    revision,
  } satisfies ActionState);
  const [entered, setEntered] = useState(answers);
  return (
    <form action={action} className="panel form">
      {state.message && (
        <p
          className={
            Object.keys(state.errors).length ? "error notice" : "notice"
          }
          role={Object.keys(state.errors).length ? "alert" : "status"}
        >
          {state.message}
        </p>
      )}
      {fields.map((field) => {
        const error = state.errors[field.key];
        const props = {
          id: field.key,
          name: "field." + field.key,
          value: entered[field.key] ?? "",
          disabled: pending || state.submitted,
          "aria-invalid": Boolean(error),
          "aria-describedby": error ? field.key + "-error" : undefined,
          onChange: (
            event: React.ChangeEvent<
              HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
            >,
          ) =>
            setEntered((before) => ({
              ...before,
              [field.key]: event.target.value,
            })),
        };
        return (
          <div className="control" key={field.key}>
            <label htmlFor={field.key}>
              {field.label}{" "}
              {field.required && (
                <span className="hint">(required to submit)</span>
              )}
            </label>
            {field.type === "select" ? (
              <select {...props}>
                <option value="">Choose an option</option>
                {field.options.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            ) : field.type === "textarea" ? (
              <textarea {...props} rows={5} maxLength={1400} />
            ) : (
              <input {...props} maxLength={140} />
            )}
            {error && (
              <span className="error" id={field.key + "-error"}>
                {error}
              </span>
            )}
          </div>
        );
      })}
      <div className="actions">
        <button
          name="mode"
          value="submit"
          disabled={pending || state.submitted}
        >
          Submit application
        </button>
        <button
          name="mode"
          value="save"
          className="secondary"
          disabled={pending || state.submitted}
        >
          Save draft
        </button>
      </div>
    </form>
  );
}
