const line = (t) => `  ${t.id} ${t.title}`;
const details = (t) => [line(t), `    תיקיות: ${t.paths.join(", ")}`, ...t.acceptance.map((a) => `    - ${a}`)].join("\n");
const waiting = (t) => `${line(t)} (${t.blockers.join("; ")})`;
const section = (title, tasks, format = line) => (tasks.length ? [title, ...tasks.map(format)] : []);

/** One person's day as text. */
export function formatPlan(member, plan) {
  const head = `${member.name}, ${member.role}`;
  if (plan.onboarding) return `${head}\nבחפיפה. אין משימות מקצועיות בשלב הזה.`;
  const idle = !plan.active.length && !plan.next.length;
  return [head,
    ...section("מחכים לסקירה שלך:", plan.toReview),
    ...section("בעבודה:", plan.active, details),
    ...section("שלך, בסקירה אצל אחר:", plan.inReview),
    ...section("אפשר להתחיל:", plan.next),
    ...section("שלך, עדיין מחכה:", plan.waiting, waiting),
    ...(idle ? ["אין משימה פנויה. צריך לפנות לשלום או לחיים."] : []),
  ].join("\n");
}

/** The whole board, one line for each task. */
export const formatBoard = (tasks, team) =>
  tasks.map((t) => `${t.id}  ${t.status.padEnd(6)}  ${team.members[t.owner]?.name ?? "פנויה"}  ${t.title}`).join("\n");
