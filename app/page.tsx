import Link from "next/link";
import { redirect } from "next/navigation";
import { accounts } from "../lib/demo.mjs";
import { catalog, myDrafts } from "../lib/db.mjs";
import { currentUser, newDraft, signIn, signOut } from "./actions";

export default async function Home() {
  const user = await currentUser();
  if (user?.role === "staff") redirect("/staff");
  if (!user)
    return (
      <section className="intro">
        <h1>Choose a demo account</h1>
        <p>
          Applicant and staff sessions let you test the same application in
          separate browsers.
        </p>
        <form action={signIn} className="panel auth">
          <label htmlFor="profile">Account</label>
          <select id="profile" name="profile">
            {Object.entries(accounts).map(([name, account]) => (
              <option key={name} value={name}>
                {account.name} · {name.replace("-", " ")}
              </option>
            ))}
          </select>
          <button>Continue</button>
        </form>
      </section>
    );
  const [forms, drafts] = await Promise.all([catalog(user), myDrafts(user)]);
  return (
    <>
      <div className="heading">
        <div>
          <p className="scope">{user.organization}</p>
          <h1>Applications</h1>
        </div>
        <form action={signOut}>
          <button className="secondary">Sign out</button>
        </form>
      </div>
      <section className="panel">
        <h2>Available forms</h2>
        {forms.map(
          ({
            id,
            title,
            version,
          }: {
            id: string;
            title: string;
            version: number;
          }) => (
            <form action={newDraft.bind(null, id)} key={id} className="list">
              <div>
                <strong>{title}</strong>
                <p className="muted">Version {version}</p>
              </div>
              <button>Start application</button>
            </form>
          ),
        )}
      </section>
      <section className="panel">
        <h2>Your drafts and submissions</h2>
        {drafts.length === 0 && (
          <p className="muted">You have no applications yet.</p>
        )}
        {drafts.map(
          (draft: {
            id: string;
            title: string;
            number: number;
            submitted_at: string | null;
          }) => (
            <div key={draft.id} className="list">
              <div>
                <strong>{draft.title}</strong>
                <p className="muted">
                  Version {draft.number} ·{" "}
                  {draft.submitted_at ? "Submitted" : "Draft"}
                </p>
              </div>
              <Link href={"/apply/" + draft.id}>
                {draft.submitted_at ? "View submission" : "Continue draft"}
              </Link>
            </div>
          ),
        )}
      </section>
    </>
  );
}
