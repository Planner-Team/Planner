# Planner

מערכת לניהול כוח אדם ומשמרות שוטפות, עם תצוגה מותאמת לכל רמה בהיררכיה.

- "מה אני עושה היום", "סיימתי", "נתקעתי": סקיל `today`.
- תכנון וחלוקת משימות: סקיל `lead`.

## תקנים מחייבים
קרא את הקובץ הרלוונטי לפני העבודה:

| מתי | תקן |
|---|---|
| כל קוד | `docs/standards/architecture.md` |
| כל פעולת Git | `docs/standards/git.md` |
| API, נתונים, הרשאות, תצורה | `docs/standards/security.md` |
| כל מסך | `docs/DESIGN.md`, `docs/standards/design.md`, `docs/standards/accessibility.md` |

## קוד
Act as a Senior Software Architect. Strictly enforce a modular, component-based architecture. Do NOT output monolithic files. Break logic into small, reusable functions and distinct files (Single Responsibility Principle). Separate UI components, business logic, and API calls. Include concise comments explaining each function. Always present a clear folder structure before generating code.

## הסדר בכל משימה
1. `git status`, `git diff` והענף הנוכחי. שינויים שאינם של המשימה נשארים כמו שהם.
2. הבנת המשימה, ואז הצגת מבנה התיקיות והתוכנית.
3. שינויים ממוקדים, רק בתיקיות של המשימה.
4. בדיקות, כולל השלכות אבטחה ונגישות.
5. סיכום: קבצים, מה השתנה, בדיקות ומצב Git. **אחר כך מחכים.** commit, push ו-PR רק כשהמפתח מבקש.

## גבולות
- ענף מ-`dev`, לדוגמה `feature/t-012-shift-list`. PR ל-`dev`.
- רק שלום וחיים ממזגים ל-`dev` ול-`main`. Claude לא ממזג.
- force push, `reset --hard`, `clean -fd`, מחיקת ענף מרוחק ושינוי היסטוריה: רק אחרי הסבר ואישור מפורש.
- עד ש-T-001 הושלמה לא מכניסים קוד, מסמכים או צילומי מסך מהמערכת הקיימת.
- תמיד נתוני דמה. אף פעם לא שמות, טלפונים או משמרות אמיתיים.
- לא מתחילים לממש עיצוב לפני ששלום בחר קונספט.
