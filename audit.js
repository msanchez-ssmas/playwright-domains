const fs = require("fs");
const { chromium } = require("playwright");

const ACCEPT_TEXTS = [
  "accept", "accept all", "i agree", "allow",
  "aceptar", "aceptar todo", "permitir",
  "consent", "continuar", "aceptar y continuar", "acepto"
];

const NO_ACCEPT_TEXTS = [
    "no", "decline", "rechazar", "disallow"
];

async function acceptCookies(page, notes) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const frames = page.frames();

    for (const frame of frames) {
      const buttons = await frame.$$("button, a, [role=button], span, button#ue-accept-notice-button");
      for (const btn of buttons) {
        try {
          if (!(await btn.isVisible())) continue;
          const text = (await btn.innerText()).toLowerCase();
          if (ACCEPT_TEXTS.some(t => text.includes(t)) && !NO_ACCEPT_TEXTS.some(t => text.includes(t))) {
            await btn.click({ force: true });
            notes.push(`clicked: "${text}"`);
            return true;
          }
        } catch {}
      }
    }

    await page.waitForTimeout(1500);
  }

  notes.push("cookie banner not accepted");
  return false;
}

async function auditDomain(url) {
  const notes = [];
  const result = {
    scriptUse: null,
    slotsLength: 0,
    status: "ok",
    notes
  };

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    await page.goto(url, { timeout: 40000 });
    await page.waitForTimeout(3000);

    await acceptCookies(page, notes);
    await page.waitForTimeout(1200);

    // Detectar script SSM
    result.scriptUse = await page.evaluate(() => {
      const el = document.querySelector(
        'script[src^="https://scripts.ssm.codes"]'
      );
      return el ? el.src : null;
    });

    // Contar slots GAM
    result.slotsLength = await page.evaluate(() => {
      if (window.googletag && window.googletag.pubads) {
        return window.googletag.pubads().getSlots().length;
      }
      return 0;
    });

  } catch (e) {
    result.status = "error";
    result.notes.push(e.message);
  }

  await browser.close();
  return result;
}

(async () => {
  const domains = fs.readFileSync("domains.txt", "utf8").split("\n");
  const output = {};

  for (const line of domains) {
    if (!line.trim()) continue;
    const url = line.startsWith("http") ? line : `https://${line}`;
    const host = new URL(url).hostname.replace("www.", "");
    output[host] = await auditDomain(url);
    console.log(`✔ ${host}`);
  }

  fs.writeFileSync("results.json", JSON.stringify(output, null, 2));
})();