# IntakeStudio

IntakeStudio lets a community organization publish new versions of an application form while people already filling it out continue using their original version. Staff can review submitted applications from their own organization.

## Try the version change

Use Node.js 24 and Docker Compose.

```sh
npm ci
docker compose up -d --wait
npm run db:setup
npm run dev
```

Open [localhost:3000](http://localhost:3000). In two independent browser sessions, choose **Alex Reader** and **Morgan Hall**.

1. Start and save a Grove Community Centre application as Alex.
2. As Morgan, add a required question and publish a new version.
3. Reopen Alex's earlier draft and submit it. Start a separate application to see the newly required question.
4. Review the first submission as Morgan. Try its address using **Taylor Reed**, a staff member of a different organization.

The account picker intentionally grants access to public fictional demo identities. Run this app with local test data. The two organizations demonstrate data isolation and separate application workflows.

## How it works

- A published version is an immutable PostgreSQL row. Drafts reference their version with an organization-scoped foreign key.
- Staff publication locks the form row and assigns the next version inside the transaction.
- Draft saves use optimistic revision checks. Answers are validated on the server using the draft's schema, including required fields and select options.
- Review queries check organization and role, and staff see submitted applications only. An opaque, hashed server-side session token backs an HttpOnly cookie.

## Verify

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The PostgreSQL test covers concurrent publication, stale edits, immutable schemas and organization checks. The Chromium test exercises a version change and checks the applicant form with axe.
