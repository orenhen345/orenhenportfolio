# השוואה ויזואלית (Playwright)

```bash
cd playwright-visual-compare
npm install
npx playwright install chromium
npm run compare
```

ה־PNG נשמרים ב־`screenshots/` — השוו זוגות `work-animation-studies_*` מול `work-3d-modeling-rigging_*` באותו viewport.

## QA — מרווח לפריים קונקט (work-animation-studies מול work-3d-modeling-rigging)

```bash
npm run connect-qa
```

מודד את המרווח בפיקסלים בין תחתית מלבן הווידאו האחרון לבין תחילת פריים יצירת הקשר (לפני זום דפדפן — ב־Chromium ניתן לבדוק גם עם `zoom` על ה־root).
