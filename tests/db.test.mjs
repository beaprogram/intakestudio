import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import {
  beginDraft,
  fetchDraft,
  pool,
  publish,
  updateDraft,
} from "../lib/db.mjs";
import { firstFields } from "../lib/demo.mjs";

after(() => pool.end());

test("immutable version, concurrent writers, and organization boundaries on PostgreSQL", async () => {
  const applicant = {
    id: randomUUID(),
    org_id: randomUUID(),
    role: "applicant",
  };
  const staff = { id: randomUUID(), org_id: applicant.org_id, role: "staff" };
  const other = { id: randomUUID(), org_id: randomUUID(), role: "staff" };
  const form = randomUUID();
  const original = randomUUID();
  await pool.query("INSERT INTO organizations VALUES($1,$2),($3,$4)", [
    staff.org_id,
    "Test one",
    other.org_id,
    "Test two",
  ]);
  await pool.query(
    "INSERT INTO members VALUES($1,$2,$3,$4),($5,$6,$7,$8),($9,$10,$11,$12)",
    [
      applicant.id,
      staff.org_id,
      "Applicant",
      "applicant",
      staff.id,
      staff.org_id,
      "Staff",
      "staff",
      other.id,
      other.org_id,
      "Other staff",
      "staff",
    ],
  );
  await pool.query("INSERT INTO forms VALUES($1,$2,$3)", [
    form,
    staff.org_id,
    "Local fixture",
  ]);
  await pool.query(
    "INSERT INTO versions(id,form_id,org_id,number,schema) VALUES($1,$2,$3,1,$4)",
    [original, form, staff.org_id, JSON.stringify(firstFields)],
  );

  const oldDraft = await beginDraft(applicant, form);
  const nextFields = [
    ...firstFields,
    {
      key: "phone",
      label: "Callback number",
      type: "text",
      required: true,
      options: [],
    },
  ];
  const published = await Promise.all([
    publish(staff, form, nextFields),
    publish(staff, form, nextFields),
  ]);
  assert.deepEqual(published.sort(), [2, 3]);
  await assert.rejects(publish(other, form, nextFields), /unavailable/);
  await assert.rejects(
    pool.query("UPDATE versions SET schema='[]' WHERE id=$1", [original]),
    /immutable/,
  );
  assert.equal((await fetchDraft(applicant, oldDraft)).number, 1);
  assert.equal(await fetchDraft(staff, oldDraft), null);
  const currentDraft = await beginDraft(applicant, form);
  assert.equal((await fetchDraft(applicant, currentDraft)).number, 3);
  const answers = { contact: "Grove Applicant", summary: "Community outreach" };
  const stale = await Promise.all([
    updateDraft(applicant, oldDraft, 1, answers, false),
    updateDraft(
      applicant,
      oldDraft,
      1,
      { ...answers, slot: "Afternoon" },
      false,
    ),
  ]);
  assert.equal(stale.filter((result) => result.saved).length, 1);
  assert.ok(
    (await updateDraft(applicant, oldDraft, 2, answers, true)).submitted,
  );
  assert.equal(await fetchDraft(other, oldDraft), null);
  assert.equal((await fetchDraft(staff, oldDraft)).number, 1);
  assert.equal(
    (await updateDraft(applicant, oldDraft, 3, answers, false)).saved,
    undefined,
  );
  assert.match(
    (await updateDraft(applicant, currentDraft, 1, answers, true)).errors.phone,
    /required/,
  );
});
