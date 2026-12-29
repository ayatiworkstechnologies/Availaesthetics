const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const { test } = require("node:test");
const ts = require("typescript");

const source = readFileSync(require.resolve("./public-homepage.ts"), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});

function load(sections) {
  const errors = [];
  const exports = {};
  runInNewContext(outputText, {
    exports, URL,
    process: { env: { API_BASE_URL: "http://cms.test" } },
    require: name => {
      if (name === "server-only") return {};
      if (name === "next/cache") return { io: async () => {} };
      if (name === "next/navigation") return { unstable_rethrow: () => {} };
      throw new Error(`Unexpected import ${name}`);
    },
    console: { error: (...args) => errors.push(args) },
    fetch: async url => {
      const section = url.split("/").at(-1);
      if (!(section in sections)) return { status: 404 };
      const value = sections[section];
      if (value instanceof Error) throw value;
      return { ok: true, json: async () => value };
    },
  });
  return { getData: exports.getPublicHomepageData, errors };
}

const body = { id: "body", title: "BODY TREATEMENTS", imageSrc: "/avail/home/categories/body.png" };

test("published cards with images accept empty, null and omitted alt text", async () => {
  for (const alt of [{ imageAlt: "" }, { imageAlt: null }, {}, { imageAlt: "Body treatments" }]) {
    const cards = [{ ...body, ...alt }];
    const { getData, errors } = load({ categories: { cards }, signature: { cards } });
    const result = await getData();
    assert.equal(result.categories.heading, "Explore by Category");
    assert.equal(result.categories.cards[0].imageAlt, alt.imageAlt ?? "");
    assert.equal(result.categories.cards[0].href, null);
    assert.equal(result.signature.cards[0].imageAlt, alt.imageAlt ?? "");
    assert.equal(errors.length, 0);
  }
});

test("invalid or unavailable sections are logged and valid sections survive", async () => {
  const { getData, errors } = load({
    categories: { heading: "Categories", cards: [{ ...body, title: "" }] },
    signature: new Error("Network failed"),
    "why-avail": {
      heading: "Why Avail", imageSrc: "/avail/portrait.png", imageAlt: null,
      logoSrc: "/avail/logo.png", othersHeading: "Others", consultationLabel: "Contact",
      features: [{ id: "feature", label: "Feature", avail: true, others: false }],
    },
    hero: {
      heading: "Hero", description: "Description", imageSrc: "/avail/hero.png",
      mobileImageSrc: "", consultationLabel: "Contact", eligibilityText: "Eligibility",
    },
    faq: { heading: "FAQs", faqs: [{ id: "question", question: "Question?", answer: null }] },
  });
  const result = await getData();
  assert.equal(result.categories, null);
  assert.equal(result.signature, null);
  assert.equal(result.hero.imageAlt, "");
  assert.equal(result.hero.mobileImageSrc, null);
  assert.equal(result.whyAvail.imageAlt, "");
  assert.equal(result.whyAvail.logoAlt, "");
  assert.equal(result.faq.heading, "FAQs");
  assert.equal(errors.length, 2);
  assert.ok(errors.some(([message]) => message.includes("(categories)")));
  assert.ok(errors.some(([message]) => message.includes("(signature)")));
});
