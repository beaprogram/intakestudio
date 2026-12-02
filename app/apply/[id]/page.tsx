import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { fetchDraft } from "../../../lib/db.mjs";
import { currentUser } from "../../actions";
import DraftForm from "./draft-form";
import type { Field } from "../../types";

export default async function Application({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/");
  const draft = await fetchDraft(user, id);
  if (!draft) notFound();
  return (
    <>
      <Link href={user.role === "staff" ? "/staff" : "/"}>
        Back to applications
      </Link>
      <div className="heading">
        <div>
          <p className="scope">{user.organization}</p>
          <h1>{draft.title}</h1>
          <p className="muted">
            Version {draft.number} ·{" "}
            {draft.submitted_at ? "Submitted" : "Draft"}
          </p>
        </div>
      </div>
      {draft.submitted_at ? (
        <section className="panel">
          <h2>Submitted answers</h2>
          <dl>
            {draft.schema.map((field: Field) => (
              <div key={field.key} className="answer">
                <dt>{field.label}</dt>
                <dd>{draft.answers[field.key] || "No answer provided"}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : (
        <DraftForm
          id={id}
          fields={draft.schema}
          answers={draft.answers}
          revision={draft.revision}
        />
      )}
    </>
  );
}
