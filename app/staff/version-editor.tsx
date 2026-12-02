"use client";
import { useActionState, useState, useRef } from "react";
import { publishForm } from "../actions";
import type { Field } from "../types";

export default function VersionEditor({
  id,
  fields,
}: {
  id: string;
  fields: Field[];
}) {
  const [current, setCurrent] = useState(fields);
  const [result, action, pending] = useActionState(publishForm.bind(null, id), {
    message: "",
  });
  const added = useRef(0);
  function edit(index: number, change: Partial<Field>) {
    setCurrent((before) =>
      before.map((item, pos) =>
        pos === index ? { ...item, ...change } : item,
      ),
    );
  }
  function add() {
    let key: string;
    do {
      key = "question_" + ++added.current;
    } while (current.some((item) => item.key === key));
    const item: Field = {
      key,
      label: "",
      type: "text",
      required: false,
      options: [],
    };
    setCurrent((before) => [...before, item]);
  }
  return (
    <form action={action} className="editor">
      <input type="hidden" name="fields" value={JSON.stringify(current)} />
      {result.message && (
        <p role="status" className="notice">
          {result.message}
        </p>
      )}
      {current.map((field, index) => (
        <fieldset key={field.key}>
          <legend>Question {index + 1}</legend>
          <div className="editor-grid">
            <label>
              Question text
              <input
                value={field.label}
                onChange={(event) => edit(index, { label: event.target.value })}
                required
                maxLength={90}
              />
            </label>
            <label>
              Answer type
              <select
                value={field.type}
                onChange={(event) =>
                  edit(index, {
                    type: event.target.value as Field["type"],
                    options: [],
                  })
                }
              >
                <option value="text">Short text</option>
                <option value="textarea">Long text</option>
                <option value="select">Select</option>
              </select>
            </label>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={field.required}
                onChange={(event) =>
                  edit(index, { required: event.target.checked })
                }
              />
              Required
            </label>
            <button
              className="secondary"
              type="button"
              aria-label={"Remove question " + (index + 1)}
              onClick={() =>
                setCurrent((before) => before.filter((_, pos) => pos !== index))
              }
            >
              Remove
            </button>
          </div>
          {field.type === "select" && (
            <label>
              Options separated by commas
              <input
                value={field.options.join(",")}
                onChange={(event) =>
                  edit(index, { options: event.target.value.split(",") })
                }
              />
            </label>
          )}
        </fieldset>
      ))}
      <div className="actions">
        <button
          className="secondary"
          type="button"
          disabled={current.length >= 12}
          onClick={add}
        >
          Add question
        </button>
        <button disabled={pending || !current.length}>
          Publish new version
        </button>
      </div>
    </form>
  );
}
