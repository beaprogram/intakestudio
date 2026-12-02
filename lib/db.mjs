import pg from "pg";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { accounts } from "./demo.mjs";

const defaultURL =
  "postgres://studio:studio-local-demo@127.0.0.1:55442/intakestudio";
export const pool = (globalThis.intakeStudioPool ??= new pg.Pool({
  connectionString: process.env.DATABASE_URL || defaultURL,
  max: 8,
}));
const idSchema = z.string().uuid();
const validField = z
  .object({
    key: z.string().regex(/^[a-z][a-z0-9_]{0,19}$/),
    label: z.string().trim().min(3).max(90),
    type: z.enum(["text", "textarea", "select"]),
    required: z.boolean(),
    options: z.array(z.string().trim().min(1).max(50)).max(10),
  })
  .strict()
  .superRefine((field, ctx) => {
    if (
      field.type === "select" &&
      (field.options.length < 2 ||
        new Set(field.options).size !== field.options.length)
    )
      ctx.addIssue({
        code: "custom",
        message: "Select fields need at least two distinct options",
      });
    if (field.type !== "select" && field.options.length > 0)
      ctx.addIssue({
        code: "custom",
        message: "Options belong to select fields",
      });
  });
const validForm = z
  .array(validField)
  .min(1)
  .max(12)
  .refine(
    (fields) =>
      new Set(fields.map((field) => field.key)).size === fields.length,
    { message: "Field keys must be unique" },
  );
const hash = (token) => createHash("sha256").update(token).digest("hex");

function allowed(user, role) {
  if (!user || user.role !== role)
    throw new Error("This action is unavailable for your account.");
}
function requireId(value) {
  return idSchema.parse(value);
}
export function checkAnswers(fields, values, submit) {
  const answers = {};
  const errors = {};
  for (const field of fields) {
    const value =
      typeof values[field.key] === "string" ? values[field.key].trim() : "";
    if (!value) {
      if (submit && field.required)
        errors[field.key] = "This field is required.";
    } else if (value.length > (field.type === "textarea" ? 1400 : 140)) {
      errors[field.key] = "This answer is too long.";
    } else if (field.type === "select" && !field.options.includes(value)) {
      errors[field.key] = "Choose one of the available options.";
    } else {
      answers[field.key] = value;
    }
  }
  return { answers, errors };
}
export async function logIn(profile) {
  if (!Object.hasOwn(accounts, profile))
    throw new Error("Unknown demo account.");
  const token = randomBytes(32).toString("hex");
  await pool.query(
    "INSERT INTO sessions VALUES ($1,$2, now()+interval '8 hours')",
    [hash(token), accounts[profile].id],
  );
  return token;
}
export async function logOut(token) {
  if (typeof token === "string")
    await pool.query("DELETE FROM sessions WHERE token_hash=$1", [hash(token)]);
}
export async function getSession(token) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const { rows } = await pool.query(
    `SELECT m.*,o.name AS organization FROM sessions s JOIN members m ON s.member_id=m.id
    JOIN organizations o ON m.org_id=o.id WHERE token_hash=$1 AND expires_at>now()`,
    [hash(token)],
  );
  return rows[0] ?? null;
}
export async function catalog(user) {
  const { rows } = await pool.query(
    `SELECT f.id,f.title,v.number AS version,v.schema FROM forms f
   JOIN LATERAL (SELECT number,schema FROM versions WHERE form_id=f.id ORDER BY number DESC LIMIT 1) v ON true
   WHERE f.org_id=$1 ORDER BY f.title`,
    [user.org_id],
  );
  return rows;
}
export async function publish(user, formId, fields) {
  allowed(user, "staff");
  const form = requireId(formId);
  const schema = validForm.parse(fields);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const selected = await client.query(
      "SELECT id FROM forms WHERE id=$1 AND org_id=$2 FOR UPDATE",
      [form, user.org_id],
    );
    if (!selected.rowCount) throw new Error("Form is unavailable.");
    const { rows } = await client.query(
      "SELECT coalesce(max(number),0)+1 AS number FROM versions WHERE form_id=$1",
      [form],
    );
    const number = rows[0].number;
    await client.query(
      "INSERT INTO versions(id,form_id,org_id,number,schema) VALUES($1,$2,$3,$4,$5)",
      [randomUUID(), form, user.org_id, number, JSON.stringify(schema)],
    );
    await client.query("COMMIT");
    return number;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
export async function beginDraft(user, formId) {
  allowed(user, "applicant");
  const id = randomUUID();
  const result = await pool.query(
    `INSERT INTO drafts(id,org_id,member_id,version_id)
    SELECT $1,org_id,$3,id FROM versions WHERE form_id=$2 AND org_id=$4 ORDER BY number DESC LIMIT 1`,
    [id, requireId(formId), user.id, user.org_id],
  );
  if (!result.rowCount) throw new Error("Form is unavailable.");
  return id;
}
export async function myDrafts(user) {
  allowed(user, "applicant");
  const { rows } = await pool.query(
    `SELECT d.id,d.submitted_at,d.created_at,v.number,f.title
     FROM drafts d JOIN versions v ON d.version_id=v.id JOIN forms f ON v.form_id=f.id
     WHERE d.org_id=$1 AND d.member_id=$2 ORDER BY d.created_at DESC`,
    [user.org_id, user.id],
  );
  return rows;
}
export async function fetchDraft(user, id) {
  if (!idSchema.safeParse(id).success) return null;
  const { rows } = await pool.query(
    `SELECT d.*,v.number,v.schema,f.title FROM drafts d
     JOIN versions v ON d.version_id=v.id JOIN forms f ON v.form_id=f.id
     WHERE d.id=$1 AND d.org_id=$2 AND
        (($3='applicant' AND d.member_id=$4) OR ($3='staff' AND d.submitted_at IS NOT NULL))`,
    [id, user.org_id, user.role, user.id],
  );
  return rows[0] ?? null;
}
export async function reviewQueue(user) {
  allowed(user, "staff");
  const { rows } = await pool.query(
    `SELECT d.id,d.submitted_at,v.number,f.title,m.name FROM drafts d
     JOIN members m ON d.member_id=m.id JOIN versions v ON d.version_id=v.id JOIN forms f ON v.form_id=f.id
     WHERE d.org_id=$1 AND d.submitted_at IS NOT NULL ORDER BY d.submitted_at DESC`,
    [user.org_id],
  );
  return rows;
}
export async function updateDraft(user, id, revision, values, submit) {
  allowed(user, "applicant");
  const current = await fetchDraft(user, id);
  if (!current || current.submitted_at || current.revision !== revision)
    return {
      message: "This draft changed. Reopen it to load the current values.",
      errors: {},
    };
  const { answers, errors } = checkAnswers(current.schema, values, submit);
  if (Object.keys(errors).length)
    return { message: "Review the highlighted fields.", errors };
  const result = await pool.query(
    `UPDATE drafts SET answers=$1, revision=revision+1,
       submitted_at=CASE WHEN $2 THEN now() ELSE NULL END
       WHERE id=$3 AND org_id=$4 AND member_id=$5 AND revision=$6 AND submitted_at IS NULL`,
    [JSON.stringify(answers), submit, id, user.org_id, user.id, revision],
  );
  if (!result.rowCount)
    return {
      message: "This draft changed. Reopen it to load the current values.",
      errors: {},
    };
  return {
    message: submit ? "Application submitted." : "Draft saved.",
    errors: {},
    saved: true,
    revision: revision + 1,
    submitted: submit,
  };
}
