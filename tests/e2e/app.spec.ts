import { expect, test, type Page } from "@playwright/test";

/** Fail a test if the page logs an uncaught error. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test.describe("navigation", () => {
  test("today dashboard renders and links to every area", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
    for (const [label, path] of [
      ["Universe", "/universe"],
      ["Paths", "/paths"],
      ["Practice", "/practice"],
      ["Notes", "/notes"],
      ["Library", "/library"],
      ["Instruments", "/instruments"],
    ] as const) {
      await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: label, exact: false }).first().click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
    }
    expect(errors).toEqual([]);
  });
});

test.describe("knowledge universe", () => {
  test("search selects a concept and opens its panel", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/universe");
    await expect(page.getByTestId("universe")).toBeVisible();
    const search = page.getByRole("textbox", { name: "Search concepts" });
    await search.fill("bernoulli");
    await search.press("Enter");
    const panel = page.getByRole("complementary", { name: /Bernoulli/ });
    await expect(panel).toBeVisible();
    await expect(panel.getByText(/prerequisite|built on/i).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("list view groups concepts by subject", async ({ page }) => {
    await page.goto("/concepts");
    await expect(page.getByText("Fluid dynamics").first()).toBeVisible();
    await expect(page.getByText("Navier", { exact: false }).first()).toBeVisible();
  });
});

test.describe("lessons and practice", () => {
  test("authored lesson opens with its objective", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/learn/bernoulli");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Bernoulli/);
    expect(errors).toEqual([]);
  });

  test("an answer is verified on the server and explained", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/practice/viscosity");
    const answer = page.getByRole("textbox", { name: "Answer" });
    const options = page.locator('[role="radiogroup"]:not([aria-label]) [role="radio"]');
    await expect(answer.or(options.first())).toBeVisible();
    if (await answer.count()) {
      await answer.fill("123456789");
    } else {
      await options.first().click();
    }
    await page.getByRole("button", { name: "Check" }).click();
    // Either verdict is fine for a choice; a numeric answer of 123456789 is always wrong.
    await expect(page.getByText(/^(Not yet|Correct)$/)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("instrument renders controls and states its assumptions", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/instruments/venturi");
    await expect(page.getByRole("slider").first()).toBeVisible();
    await page.getByRole("button", { name: /assumptions/i }).click();
    await expect(page.getByRole("button", { name: /assumptions/i })).toHaveAttribute("aria-expanded", "true");
    expect(errors).toEqual([]);
  });
});

test.describe("notes", () => {
  test("links and cloze cards are extracted, then the note is deleted", async ({ page, request }) => {
    const title = `E2E note ${Date.now()}`;
    const created = await request.post("/api/notes", {
      data: { title, body: "Along a streamline, {{c1::static plus dynamic pressure}} is constant. See [[bernoulli]]." },
    });
    expect(created.ok()).toBeTruthy();
    const note = await created.json();
    try {
      await page.goto(`/notes/${note.id}`);
      await expect(page.getByRole("textbox", { name: "Note title" })).toHaveValue(title);
      await expect(page.getByText(/Flashcards · 1/)).toBeVisible();
      await expect(page.getByText("Bernoulli", { exact: false }).first()).toBeVisible();
    } finally {
      await request.delete(`/api/notes/${note.id}`);
    }
  });
});

test.describe("paths", () => {
  test("a goal is mapped to an ordered route without AI", async ({ page }) => {
    await page.goto("/paths");
    await page.locator("#goal").fill("Understand how aircraft wings generate lift");
    const ai = page.getByRole("checkbox");
    if (await ai.count()) await ai.first().uncheck();
    await page.getByRole("button", { name: "Map the route" }).click();
    await expect(page.getByRole("button", { name: "Start this path" })).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText(/Airfoil|lift/i).first()).toBeVisible();
  });
});

test.describe("exams and settings", () => {
  test("exam builder lists concepts with verified templates", async ({ page }) => {
    await page.goto("/exams");
    await expect(page.getByRole("button", { name: "Start exam" })).toBeVisible();
    await expect(page.getByText("Bernoulli", { exact: false }).first()).toBeVisible();
  });

  test("settings explains API keys and shows costs", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/settings");
    await expect(page.getByText("Subscriptions aren’t API access")).toBeVisible();
    await expect(page.getByText("Anthropic Claude")).toBeVisible();
    await expect(page.getByText("Generate a full lesson")).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe("API", () => {
  test("problems never include their answer", async ({ request }) => {
    const res = await request.post("/api/problems/next", { data: { conceptId: "bernoulli" } });
    expect(res.ok()).toBeTruthy();
    const p = await res.json();
    expect(p.templateId).toBeTruthy();
    expect(JSON.stringify(p)).not.toMatch(/"(solution|misconceptions|value|correctIndex)"/);
  });

  test("the same template and seed always reproduce the same problem", async ({ request }) => {
    const a = await (await request.post("/api/problems/next", { data: { conceptId: "reynolds-number" } })).json();
    const verify = async () =>
      (
        await request.post("/api/attempts", {
          data: { templateId: a.templateId, seed: a.seed, response: { type: "numeric", text: "0" }, context: "practice", reveal: true },
        })
      ).json();
    const [x, y] = [await verify(), await verify()];
    expect(x.solution).toEqual(y.solution);
  });

  test("AI endpoints explain when no provider is configured", async ({ request }) => {
    const status = await (await request.get("/api/state")).json();
    test.skip(status.aiAvailable, "An AI provider is configured on this server");
    // The connection test reports failure in its body; streaming endpoints report it as an error line.
    const plan = await request.post("/api/ai/test", { data: { provider: "anthropic", model: "claude-opus-5-5" } });
    expect((await plan.json()).ok).toBe(false);
    const res = await request.post("/api/explain", { data: { action: "simpler", selection: "dynamic pressure" } });
    const lines = (await res.text()).trim().split("\n").map((l) => JSON.parse(l));
    expect(lines.at(-1)).toMatchObject({ type: "error" });
    expect(lines.at(-1).message).toMatch(/No AI provider/);
  });
});
