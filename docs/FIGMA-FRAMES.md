# פריימים מפיגמה — איפה הקוד בפרויקט

הקוד של הפריימים (נתיבי SVG) **נמצא בקוד המקור** — אין תלות ב־API של Figma בזמן ריצה.  
לעדכון מפיגמה: ייצאו Path / Copy as SVG מפיגמה והדביקו בקובץ ה־HTML או ב־CSS לפי ההערות למטה.

## עמוד הבית — `index.html`

| אלמנט | תיאור | מיקום בקובץ |
|--------|--------|-------------|
| **מסגרת גלילה (hero)** | SVG עם זיגזג ו־`fill` כהה | `<svg class="hero-frame-svg" viewBox="0 0 1920 3842">` — path עם `fill="#1e1c21"` |
| הערה בקוד | "פריים מדויק מהפיגמה" | מעל ה־`<svg class="hero-frame-svg">` |

## Jazz night — קובץ `pages/jazz-night.html` (class `work-jazz-night`)

| אלמנט | תיאור | מיקום בקובץ |
|--------|--------|-------------|
| **מילוי תוכן עליון** | path גלילה / גל | `<svg class="work-content-svg" viewBox="0 0 1920 716">` — `fill="#12161B"` |
| **פריים אדום (blob)** | צורה אדומה סביב התצוגה החיה | `<svg class="work-jazz-night-blob-frame" viewBox="0 0 1920 3171">` — `fill="#662222"` |
| **iframe אתר חי** | תצוגה מוטמעת | `<iframe src="https://jazz-n-tlv.netlify.app/">` בתוך `.work-jazz-night-iframe-wrapper` |
| הערה בקוד | "פריים אדום מפיגמה" | מעל `.work-jazz-night-package` |

## עמודי עבודה אחרים (מחלקות עיצוב 1–6)

רוב הפריסות מוגדרות ב־`media/work-page.css` (מחלקות `.work-page.work-N`).  
אין קובץ Figma נפרד — עדכוני צורה/מיקום יש לבצע ב־CSS + HTML של אותו עמוד.

**שמות:** לכל עבודה שם אחד: קובץ, class ו־title (ראו `docs/CODE-MAP.md`).

| עבודה | קובץ | class ב־CSS |
|---|---|---|
| Sunset | `pages/sunset.html` | `work-sunset` |
| Animix festival | `pages/animix-festival.html` | `work-animix-festival` |
| Chasing Stars | `pages/chasing-stars.html` | `work-chasing-stars` |
| Dan David | `pages/dan-david.html` | `work-dan-david` |
| Your way to Save time | `pages/your-way-to-save-time.html` | `work-your-way-to-save-time` |
| 3D Animation | `pages/3d-animation.html` | `work-3d-animation` |
| Animation Studies | `pages/animation-studies.html` | `work-animation-studies` |
| 3D Rigging | `pages/3d-rigging.html` | `work-3d-rigging` |
| Jazz night | `pages/jazz-night.html` | `work-jazz-night` |

## פרוטוטיפ Figma נפרד

| קישור | קבצים |
|--------|--------|
| `prototype/README.md` | קישור לקובץ Figma "test–1st" |
| `prototype/media/variables.css` | טוקנים מהפיגמה |
| `prototype/index.html` | דף פרוטוטיפ |
