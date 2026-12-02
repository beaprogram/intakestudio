import { redirect } from "next/navigation";
import Link from "next/link";
import { catalog, reviewQueue } from "../../lib/db.mjs";
import { currentUser, signOut } from "../actions";
import VersionEditor from "./version-editor";
import type { Field } from "../types";

export default async function Staff() {
  const user = await currentUser();
  if (user?.role !== "staff") redirect("/");
  const [forms, submissions] = await Promise.all([
    catalog(user),
    reviewQueue(user),
  ]);
  return (
    <>
      <div className="heading">
        <div>
          <p className="scope">{user.organization}</p>
          <h1>Staff workspace</h1>
        </div>
        <form action={signOut}>
          <button className="secondary">Sign out</button>
        </form>
      </div>
      {forms.map(
        (form: {
          id: string;
          title: string;
          version: number;
          schema: Field[];
        }) => (
          <section className="panel" key={form.id + "-" + form.version}>
            <h2>{form.title}</h2>
            <p className="muted">Published version {form.version}</p>
            <VersionEditor id={form.id} fields={form.schema} />
          </section>
        ),
      )}
      <section className="panel">
        <h2>Submitted applications</h2>
        {submissions.length === 0 && (
          <p className="muted">No submissions yet.</p>
        )}
        {submissions.map(
          (row: {
            id: string;
            name: string;
            title: string;
            number: number;
          }) => (
            <div className="list" key={row.id}>
              <div>
                <strong>{row.name}</strong>
                <p className="muted">
                  {row.title} · Version {row.number}
                </p>
              </div>
              <Link href={"/apply/" + row.id}>Review submission</Link>
            </div>
          ),
        )}
      </section>
    </>
  );
}
