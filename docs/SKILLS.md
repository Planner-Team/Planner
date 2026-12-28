# הסקילים של הצוות

כל מפתח מקבל אותם סקילים. Claude בוחר לבד את המתאים לפי סוג המשימה, לפי הטבלה ב-[CLAUDE.md](../CLAUDE.md).

## התקנה
- **מפתח חדש:** `npm run setup` מתקין גם את הסקילים, לפי [המדריך להרצה ראשונית](SETUP.md).
- **מי שכבר הריץ setup:** `git pull`, ואז `npm run skills` פעם אחת.
- **אחר כך:** פותחים סשן חדש. ב-`/plugin` רואים מה מותקן.
- **סשן בענן (claude.ai/code):** ההתקנה מהמחשב לא חלה שם. מוסיפים את התוספים פעם אחת ב-[claude.ai/customize/plugins](https://claude.ai/customize/plugins).

## מה מותקן

| תוסף | תחום | מקור |
|---|---|---|
| `design` | ביקורת עיצוב, נגישות, מערכת עיצוב, ניסוח טקסטים | Anthropic |
| `engineering` | ארכיטקטורה, סקירת קוד, ניפוי באגים, בדיקות, תיעוד | Anthropic |
| `product-management` | אפיון, תכנון ספרינט, מפת דרכים | Anthropic |
| `data` | שאילתות, ניתוח ודשבורדים | Anthropic |
| `document-skills` | Word, Excel, PowerPoint ו-PDF | Anthropic |
| `security-guidance` | בדיקת אבטחה אוטומטית של קוד | Anthropic |
| `modern-web-guidance` | פיתוח צד לקוח | Google Chrome |
| `context7` | תיעוד עדכני של ספריות | Upstash |
| `figma` | עבודה מול Figma | Figma |

## כדאי לדעת
- `security-guidance` רץ לבד בכל סיום תור ובכל commit, ומשתמש במכסה של המפתח. נדרש Python 3.8 ומעלה.
- `figma` וחיבורים חיצוניים אחרים (כמו Slack או Linear) מבקשים התחברות אישית. מה שלא צריך, לא מחברים.
- `context7` ו-`modern-web-guidance` שולחים את השאילתה לשירות חיצוני. לא כותבים בה נתונים אמיתיים או סודות.
- לכיבוי תוסף רק אצלך: `claude plugin disable <שם> --scope local`.

## שינוי הרשימה
הרשימה נמצאת ב-`.claude/settings.json`. מוסיפים שם, ובטבלה ב-`CLAUDE.md`, ופותחים PR. תוסף ממקור חדש הוא קוד חיצוני, וצריך לבדוק אותו לפני שמוסיפים.
