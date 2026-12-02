import { readFile } from "node:fs/promises";
import { pool } from "../lib/db.mjs";
import { accounts, demo, firstFields } from "../lib/demo.mjs";

try {
  await pool.query(
    await readFile(new URL("./schema.sql", import.meta.url), "utf8"),
  );
  for (const org of Object.values(demo)) {
    await pool.query(
      "INSERT INTO organizations VALUES($1,$2) ON CONFLICT DO NOTHING",
      [org.id, org.name],
    );
    await pool.query(
      "INSERT INTO forms VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
      [org.form, org.id, "Community workshop application"],
    );
    await pool.query(
      "INSERT INTO versions(id,form_id,org_id,number,schema) VALUES($1,$2,$3,1,$4) ON CONFLICT DO NOTHING",
      [org.version, org.form, org.id, JSON.stringify(firstFields)],
    );
  }
  for (const account of Object.values(accounts))
    await pool.query(
      "INSERT INTO members VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
      [account.id, account.org, account.name, account.role],
    );
  console.log("Demo data ready");
} finally {
  await pool.end();
}
