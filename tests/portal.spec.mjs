import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function logIn(page, profile) {
  await page.goto("/");
  await page.getByLabel("Account").selectOption(profile);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
}

async function focusByTab(page, target) {
  for (let i = 0; i < 30; i++) {
    if (await target.evaluate((element) => document.activeElement === element))
      return;
    await page.keyboard.press("Tab");
  }
  await expect(target).toBeFocused();
}

test("publish preview, two version submissions, keyboard navigation, and scoped review", async ({
  browser,
}) => {
  const options = {
    baseURL: "http://127.0.0.1:3055",
    viewport: { width: 390, height: 844 },
  };
  const contexts = await Promise.all(
    Array.from({ length: 3 }, () => browser.newContext(options)),
  );
  contexts.forEach((context) => context.setDefaultTimeout(7000));
  const [applicant, staff, other] = await Promise.all(
    contexts.map((context) => context.newPage()),
  );
  try {
    await logIn(applicant, "grove-applicant");
    await applicant.getByRole("button", { name: "Start application" }).click();
    await applicant.waitForURL("**/apply/*");
    const draftStatus = applicant.locator(".heading .muted");
    await expect(draftStatus).toHaveText(/Version \d+ · Draft/);
    const label = await draftStatus.textContent();
    const version = Number(label.match(/\d+/)[0]);
    const oldURL = applicant.url();
    await applicant.getByLabel(/Contact name/).fill("Alex Reader");
    await applicant
      .getByLabel(/Why are you applying/)
      .fill("Weekend accessibility workshop");
    await applicant.getByRole("button", { name: "Save draft" }).click();
    await expect(applicant.getByText("Draft saved.")).toBeVisible();
    const accessibility = await new AxeBuilder({ page: applicant })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(accessibility.violations).toEqual([]);

    await logIn(staff, "grove-staff");
    await staff.getByRole("heading", { name: "Staff workspace" }).waitFor();
    const question = "Emergency contact " + Date.now();
    for (const group of (
      await staff.locator("form.editor > fieldset").all()
    ).reverse()) {
      const label = await group.getByLabel("Question text").inputValue();
      if (/^Emergency contact \d+$/.test(label)) {
        await group.getByRole("button", { name: /Remove question/ }).click();
      }
    }
    await staff.getByRole("button", { name: "Add question" }).click();
    const added = staff.locator("form.editor > fieldset").last();
    await added.getByLabel("Question text").fill(question);
    await added.getByLabel("Required").check();
    await staff.getByText("Preview application", { exact: true }).click();
    const preview = staff.getByRole("region", { name: "Step 2" });
    await expect(preview.getByText(question, { exact: true })).toBeVisible();
    await expect(preview.getByText(/Short text · Required/)).toBeVisible();
    await staff.getByRole("button", { name: "Publish new version" }).click();
    await expect(
      staff.getByText("Published version " + (version + 1), { exact: true }),
    ).toBeVisible();

    await applicant.reload();
    await expect(applicant.getByLabel(/Contact name/)).toHaveValue(
      "Alex Reader",
    );
    await expect(applicant.getByLabel(question)).toHaveCount(0);
    await focusByTab(
      applicant,
      applicant.getByRole("button", { name: "Next step" }),
    );
    await applicant.keyboard.press("Enter");
    await expect(
      applicant.getByRole("heading", { name: "Step 2 of 2" }),
    ).toBeFocused();
    await expect(applicant.getByLabel(question)).toHaveCount(0);
    // Repeatable across runs whose old version contains a previous fixture question.
    for (const input of await applicant
      .locator('input:not([type="hidden"])[name^="field."]')
      .all()) {
      if (!(await input.inputValue())) await input.fill("Fixture answer");
    }
    await focusByTab(
      applicant,
      applicant.getByRole("button", { name: "Submit application" }),
    );
    await applicant.keyboard.press("Enter");
    await expect(
      applicant.getByRole("heading", { name: "Submitted answers" }),
    ).toBeVisible();
    await staff.goto(oldURL);
    await expect(
      staff.getByText("Weekend accessibility workshop"),
    ).toBeVisible();
    await logIn(other, "bay-staff");
    await other.getByRole("heading", { name: "Staff workspace" }).waitFor();
    const forbidden = await other.goto(oldURL);
    expect(forbidden.status()).toBe(404);

    await applicant.goto("/");
    await applicant.getByRole("button", { name: "Start application" }).click();
    await applicant.waitForURL("**/apply/*");
    await expect(draftStatus).toHaveText(
      "Version " + (version + 1) + " · Draft",
    );
    const newURL = applicant.url();
    await focusByTab(applicant, applicant.getByLabel(/Contact name/));
    await applicant.keyboard.type("Alex New");
    await applicant.keyboard.press("Tab");
    await expect(applicant.getByLabel(/Why are you applying/)).toBeFocused();
    await applicant.keyboard.type("Outdoor access workshop");
    await focusByTab(
      applicant,
      applicant.getByRole("button", { name: "Next step" }),
    );
    await applicant.keyboard.press("Enter");
    await focusByTab(
      applicant,
      applicant.getByRole("button", { name: "Submit application" }),
    );
    await applicant.keyboard.press("Enter");
    const required = applicant.getByLabel(question);
    await expect(required).toHaveAttribute("aria-invalid", "true");
    await expect(
      applicant
        .getByRole("alert")
        .filter({ hasText: "Review the highlighted fields" }),
    ).toBeFocused();
    await focusByTab(applicant, required);
    await applicant.keyboard.type("Fictional callback");
    await focusByTab(
      applicant,
      applicant.getByRole("button", { name: "Submit application" }),
    );
    await applicant.keyboard.press("Enter");
    await expect(
      applicant.getByRole("heading", { name: "Submitted answers" }),
    ).toBeVisible();
    await staff.goto(newURL);
    await expect(staff.getByText(question, { exact: true })).toBeVisible();
    await expect(staff.getByText("Fictional callback")).toBeVisible();
    expect((await other.goto(newURL)).status()).toBe(404);
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});
