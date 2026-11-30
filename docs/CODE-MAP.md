# מדריך ניווט בקוד — לאורן

מדריך אישי כדי להתמצא בריפו ולדעת איפה למצוא/לשנות כל דבר.

---

## באיזו שפה הכל כתוב

האתר בנוי מ־**HTML + CSS + JavaScript**, לא פייתון:

- **HTML** — המבנה של הדף (טקסטים, תמונות, כפתורים — "מה יש בדף").
- **CSS** — העיצוב (צבעים, מרווחים, גדלים — "איך זה נראה").
- **JavaScript (JS)** — ההתנהגות (מה קורה בלחיצה, אנימציות — "מה קורה כשמשתמשים בדף").

פייתון היא שפה נפרדת (בדרך כלל לא רצה בדפדפן), אז זה לא "המשך" ללימוד פייתון — אבל ההיגיון (משתנים, תנאים, לולאות, פונקציות) עובר בין שפות ויעזור לך להבין את הקוד כאן.

---

## מפת תיקיות

```
index.html              ← דף הבית עצמו (המבנה שלו)
pages/                  ← 9 עמודי העבודות (sunset.html, 3d-rigging.html וכו׳)
media/                  ← CSS + JS + אייקונים של האתר עצמו
  ├─ styles.css         ← עיצוב דף הבית
  ├─ work-page.css      ← עיצוב משותף לכל 9 עמודי העבודות
  ├─ home.js            ← ההתנהגות (JS) של דף הבית — כפתור השתקה, אנימציות טקסט וכו'
  ├─ work-page.js        ← JS משותף לעמודי העבודות (למשל האייקונים בתחתית)
  └─ work-mute.js        ← JS של כפתור ההשתקה בעמודי העבודות
my_web/                 ← תוכן/מדיה של כל עבודה בנפרד (סרטונים, תמונות, פונטים)
raw-sources/            ← חומר גלם שעוד לא פורסם באתר (לא חלק מהאתר החי)
```

---

## שם אחד לכל עבודה

מאז 2026-11-30 לכל עבודה יש **שם אחד**, שנגזר מהכותרת שלה: שם הקובץ, ה־class על ה־`<body>` וה־`<title>` זהים.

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

**למה זה חשוב:** ב־`work-page.css` כתובים כללים לפי ה־class (למשל `.work-page.work-sunset .something`). מחפשים את שם העבודה ומוצאים את הכל.

---

## איך בפועל למצוא/לשנות משהו בעמוד מסוים

1. פותחים את `pages/<שם-העבודה>.html` — שם ה**מבנה** (טקסטים, תמונות, כפתורים) של אותו עמוד.
2. אם זה **עיצוב** (צבע, מרווח, גודל) — מחפשים ב־`media/work-page.css` את `work-<שם-העבודה>`.
3. כותרת העבודה ופסקת התיאור מתחתיה מעוצבות **בחוק אחד משותף** (`.project-name`, `.words-about`) — לא לפי עמוד.
4. אם זה **התנהגות** (לחיצה, אנימציה) — זה ב־`media/work-page.js` או `media/work-mute.js`.

דף הבית עובד אותו דבר, בלי המספור המבלבל:

- מבנה → `index.html`
- עיצוב → `media/styles.css`
- התנהגות → `media/home.js`
