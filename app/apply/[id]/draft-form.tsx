"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { applicationSteps, type Field } from "../../types";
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
  const [step, setStep] = useState(0);
  const steps = applicationSteps(fields);
  const section = useRef<HTMLHeadingElement>(null);
  const summary = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const firstError = fields.findIndex((field) => state.errors[field.key]);
    if (firstError === -1) return;
    setStep(firstError < Math.ceil(fields.length / 2) ? 0 : 1);
    summary.current?.focus();
  }, [fields, state.errors]);

  function moveTo(next: number) {
    setStep(next);
    section.current?.focus();
  }

  function onlySaveOnIntermediateStep(event: React.FormEvent<HTMLFormElement>) {
    const submitter = (event.nativeEvent as SubmitEvent)
      .submitter as HTMLButtonElement | null;
    if (step === steps.length - 1 || submitter?.value === "save") return;
    // Enter in one of the inputs advances the wizard without submitting the application.
    event.preventDefault();
    moveTo(step + 1);
  }
  return (
    <form
      action={action}
      className="panel form"
      onSubmit={onlySaveOnIntermediateStep}
    >
      {state.message && (
        <p
          className={
            Object.keys(state.errors).length ? "error notice" : "notice"
          }
          role={Object.keys(state.errors).length ? "alert" : "status"}
          ref={summary}
          tabIndex={-1}
        >
          {state.message}
        </p>
      )}
      <h2 ref={section} tabIndex={-1}>
        Step {step + 1} of {steps.length}
      </h2>
      {steps.flatMap((group, index) =>
        index === step
          ? []
          : group.map((field) => (
              <input
                type="hidden"
                key={field.key}
                name={"field." + field.key}
                value={entered[field.key] ?? ""}
              />
            )),
      )}
      {steps[step].map((field) => {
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
        {step > 0 && (
          <button
            type="button"
            className="secondary"
            onClick={() => moveTo(step - 1)}
            disabled={pending}
          >
            Back
          </button>
        )}
        {step < steps.length - 1 ? (
          <button name="mode" value="next" disabled={pending}>
            Next step
          </button>
        ) : (
          <button
            name="mode"
            value="submit"
            disabled={pending || state.submitted}
          >
            Submit application
          </button>
        )}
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
