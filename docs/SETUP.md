# הרצה ראשונית

מריצים פעם אחת בכל מחשב, לפי הסדר. נוספה פעולה חדשה שכל מפתח צריך להריץ? מוסיפים אותה כאן, במקום הנכון בסדר, באותו PR.

## לפני שמתחילים

| מה צריך | איך בודקים |
|---|---|
| Git | `git --version` |
| Node 22 ומעלה | `node --version` |
| Claude Code | `claude --version` |
| שם ומייל ב-Git | `git config user.name` ו-`git config user.email` |
| הרשאת כתיבה לריפו ב-GitHub | מבקשים משלום |

מומלץ גם Python 3.8 ומעלה, לבדיקת האבטחה האוטומטית.

## מפתח חדש

```bash
git clone https://github.com/Planner-Team/Planner.git
cd Planner
git switch dev
git pull
npm run setup -- --as daniel
```

במקום `daniel` כותבים את השם שלך: `shalom`, `chaim`, `daniel`, `uri`, `yitzhak` או `david`.

| פעולה | למה |
|---|---|
| `git switch dev` | הפיתוח נעשה ב-`dev`. אחרי הורדה נמצאים ב-`main`, שיכול להיות ישן יותר |
| `git pull` | מביא את הגרסה האחרונה, כולל פקודות חדשות |
| `npm run setup` | שומר מי עובד במחשב, מפעיל את ההגנה לפני דחיפה ומתקין את [הסקילים](SKILLS.md) |

אין צורך להריץ `npm run skills` בנפרד. `setup` מריץ אותו בסוף.

## מי שכבר הוריד את הריפו

```bash
git status
git switch dev
git pull
npm run setup
```

אם `git status` מציג שינויים שלא נשמרו, שומרים אותם לפני שמחליפים ענף. השם נשמר מההרצה הראשונה, ולכן לא כותבים אותו שוב.

## בדיקה שהכול עובד

```bash
npm run today
```

אמורה להופיע רשימת המשימות שלך. אחר כך פותחים סשן חדש של Claude Code בתיקייה וכותבים "מה אני עושה היום?". ממשיכים לפי [איך עובדים](WORKFLOW.md).

## אם משהו נכשל

| ההודעה | מה עושים |
|---|---|
| `Missing script: "skills"` או `"setup"` | לא נמצאים ב-`dev` המעודכן. מריצים `git switch dev` ואז `git pull` |
| `מי אתה? הוסף --as` | מריצים שוב עם השם. ב-PowerShell: `npm.cmd run setup -- --as daniel` |
| `הפקודה claude לא נמצאה` | מתקינים את Claude Code, פותחים טרמינל חדש ומריצים `npm run skills` |
| `לא הותקנו:` | מריצים שוב `npm run skills` |
