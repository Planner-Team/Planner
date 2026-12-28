# Planner

מערכת לניהול כוח אדם ומשמרות שוטפות, עם תצוגה מותאמת לכל רמה בהיררכיה.

- "מה אני עושה היום", "סיימתי", "נתקעתי": סקיל `today`.
- תכנון וחלוקת משימות: סקיל `lead`.
- הרצה ראשונית במחשב חדש: `docs/SETUP.md`. שינוי שמחייב כל מפתח להריץ פעולה חדשה מוסיף אותה שם, בסדר הנכון, באותו PR.

## תקנים מחייבים
קרא את הקובץ הרלוונטי לפני העבודה:

| מתי | תקן |
|---|---|
| כל קוד | `docs/standards/architecture.md` |
| כל פעולת Git | `docs/standards/git.md` |
| API, נתונים, הרשאות, תצורה | `docs/standards/security.md` |
| כל מסך | `docs/DESIGN.md`, `docs/standards/design.md`, `docs/standards/accessibility.md` |

## סקילים לפי סוג המשימה
לפני שמתחילים, זהה את סוג המשימה והפעל לבד את הסקיל המתאים. המפתח לא צריך לבקש. משימה שמשלבת סוגים: סקיל לכל שלב. אין סקיל מתאים: עובדים בלי.

| סוג המשימה | סקילים |
|---|---|
| תכנון, אפיון ועדיפויות | `product-management:write-spec`, `product-management:sprint-planning`, `product-management:roadmap-update`, `product-management:product-brainstorming` |
| ארכיטקטורה ו-API | `engineering:system-design`, `engineering:architecture` |
| עיצוב מסך | `design:design-critique`, `design:design-system`, `design:ux-copy`. קובץ Figma: סקילי `figma` |
| מחקר משתמשים | `design:user-research`, `design:research-synthesis` |
| מימוש מסך | `modern-web-guidance`, ובסיום `design:accessibility-review` |
| קוד עם ספרייה חיצונית | `context7` |
| באג או תקלה | `engineering:debug` |
| בדיקות | `engineering:testing-strategy` |
| סקירת קוד, לפני "סיימתי" | `engineering:code-review`, ולאבטחה `/security-review`. `security-guidance` רץ לבד |
| חוב טכני | `engineering:tech-debt` |
| תיעוד | `engineering:documentation` |
| שחרור גרסה | `engineering:deploy-checklist` |
| נתונים ודשבורדים | `data:write-query`, `data:analyze`, `data:build-dashboard` |
| קובצי Word, Excel, PowerPoint, PDF | `document-skills` |

- התקנים, הגבולות והלוח שבריפו קובעים. סקיל לא מאשר commit, push, מיזוג או מימוש עיצוב, ומשימות נשמרות רק בלוח.
- סקיל מהטבלה לא מותקן: הצע למפתח להריץ `npm run skills`, והמשך בינתיים בלעדיו. פרטים: `docs/SKILLS.md`.

## קוד
Act as a Senior Software Architect. Strictly enforce a modular, component-based architecture. Do NOT output monolithic files. Break logic into small, reusable functions and distinct files (Single Responsibility Principle). Separate UI components, business logic, and API calls. Include concise comments explaining each function. Always present a clear folder structure before generating code.

## הסדר בכל משימה
1. `git status`, `git diff` והענף הנוכחי. שינויים שאינם של המשימה נשארים כמו שהם.
2. הבנת המשימה, ואז הצגת מבנה התיקיות והתוכנית.
3. שינויים ממוקדים, רק בתיקיות של המשימה.
4. בדיקות, כולל השלכות אבטחה ונגישות.
5. סיכום: קבצים, מה השתנה, בדיקות ומצב Git. **אחר כך מחכים.** commit, push ו-PR רק כשהמפתח מבקש.
6. נפתח PR: בתשובה למפתח מופיעים תמיד שני דברים, מוכנים להעתקה:
   - **טקסט ל-PR:** הכותרת והתיאור המלא, לפי `.github/pull_request_template.md`.
   - **קישור ל-PR:** הכתובת המלאה.

## גבולות
- ענף מ-`dev`, לדוגמה `feature/t-012-shift-list`. PR ל-`dev`.
- רק שלום וחיים ממזגים ל-`dev` ול-`main`. Claude לא ממזג.
- force push, `reset --hard`, `clean -fd`, מחיקת ענף מרוחק ושינוי היסטוריה: רק אחרי הסבר ואישור מפורש.
- עד ש-T-001 הושלמה לא מכניסים קוד, מסמכים או צילומי מסך מהמערכת הקיימת.
- שומרים על מבנה התיקיות והקבצים של המערכת הקיימת, גם בקוד חדש. המבנה והכללים: `docs/standards/architecture.md`.
- לא מוסיפים ספרייה בלי אישור של אחד המפתחים, כי ייתכן שהיא לא קיימת בסטאק של האוניברסיטה. לא קיימת: שוקלים לייבא אותה למאגר של האוניברסיטה. הכללים: `docs/standards/architecture.md`.
- תמיד נתוני דמה. אף פעם לא שמות, טלפונים או משמרות אמיתיים.
- לא מתחילים לממש עיצוב לפני ששלום בחר קונספט.
