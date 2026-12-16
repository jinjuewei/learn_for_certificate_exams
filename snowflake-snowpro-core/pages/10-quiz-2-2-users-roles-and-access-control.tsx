import {
  Page,
  Section,
  Text,
  Callout,
  Button,
  Select,
  Toggle,
  Status,
  Metrics,
  LinkCards,
  Floating,
  useMemo,
  useState,
} from "grok/canvas";

const HUB =
  "00-hub.html";
const LESSON =
  "09-lesson-2-2-users-roles-and-access-control.html";

type Kind = "single" | "multi" | "tf";
type Option = { value: string; label: string };
type Question = {
  id: string;
  kind: Kind;
  prompt: string;
  options: Option[];
  correct: string[];
  choose?: number;
  explanation: string;
};

const QUESTIONS: Question[] = [
  {
    id: "q1",
    kind: "single",
    prompt:
      "Official access-control documentation includes user-based access control (UBAC), in which privileges can be granted directly to a user. When does access control consider those direct user grants?",
    options: [
      { value: "A", label: "Only when USE SECONDARY ROLES is set to ALL" },
      { value: "B", label: "Whenever the user is signed in, regardless of role settings" },
      { value: "C", label: "Only when the user's primary role is ACCOUNTADMIN" },
      { value: "D", label: "Only inside a managed access schema" },
    ],
    correct: ["A"],
    explanation:
      "Official overview and configuration documentation state that privileges assigned directly to users are considered only when USE SECONDARY ROLES is set to ALL, equivalently that those grants are effective only when the user has all secondary roles enabled. RBAC remains the usual production model. Managed access schemas restrict who can issue grants; they do not enable UBAC.",
  },
  {
    id: "q2",
    kind: "single",
    prompt:
      "A role already has USAGE on warehouse CORE_LEARN_WH. Official best-practice documentation says that, at a minimum, which additional privileges are required to query CORE_LEARN_DB.LAB.TAXI_LARGE?",
    options: [
      { value: "A", label: "SELECT on the table only" },
      { value: "B", label: "OWNERSHIP on the database, because table privileges are inherited automatically" },
      { value: "C", label: "USAGE on the database, USAGE on the schema, and SELECT on the table" },
      { value: "D", label: "MONITOR USAGE on the account" },
    ],
    correct: ["C"],
    explanation:
      "All securable database objects sit in a schema inside a database. Official documentation requires USAGE or any other privilege on the container database and schema, plus the object privilege itself, here SELECT on the table. Warehouse USAGE is also required to execute the query, and the prompt already granted that. MONITOR USAGE is for viewing usage and billing information, not for querying a table. OWNERSHIP on the database is not the minimum path.",
  },
  {
    id: "q3",
    kind: "multi",
    choose: 2,
    prompt: "Which two statements about system-defined roles are correct?",
    options: [
      {
        value: "A",
        label: "ORGADMIN sits above ACCOUNTADMIN in the default system role hierarchy",
      },
      {
        value: "B",
        label: "ACCOUNTADMIN encapsulates SYSADMIN and SECURITYADMIN and is the top-level role in the system",
      },
      {
        value: "C",
        label: "System-defined roles can be dropped if the account no longer needs them",
      },
      {
        value: "D",
        label: "PUBLIC is automatically granted to every user and every role, and objects it owns are available to every user and role in the account",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "ACCOUNTADMIN is documented as encapsulating SYSADMIN and SECURITYADMIN and as the top-level role in the system. PUBLIC is a pseudo-role granted to every user and every role; objects it owns are available to all of them. ORGADMIN is a separate system role and is not included in that hierarchy, and official documentation says it is being phased out in favor of GLOBALORGADMIN. System-defined roles cannot be dropped, and the privileges Snowflake grants to them cannot be revoked.",
  },
  {
    id: "q4",
    kind: "tf",
    prompt:
      "True or false: The role that has the OWNERSHIP privilege on another role does not automatically inherit the privileges of the owned role.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official documentation is explicit: a role owner does not inherit the privileges of the owned role. Privilege inheritance is possible only within a role hierarchy, which is created by granting one role to another role, not merely by owning that role.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "A session has primary role ANALYST and USE SECONDARY ROLES ALL, including a role that has CREATE TABLE on schema LAB. The user runs CREATE TABLE LAB.NEW_TAXI (...). What does official authorization documentation require?",
    options: [
      {
        value: "A",
        label: "The statement can succeed from a secondary role's CREATE TABLE privilege, and the new table is owned by that secondary role",
      },
      {
        value: "B",
        label: "CREATE is allowed from any secondary role, but OWNERSHIP is always assigned to PUBLIC",
      },
      {
        value: "C",
        label: "The statement fails because secondary roles must be set to NONE before any DDL",
      },
      {
        value: "D",
        label: "Authorization to execute CREATE comes from the primary role only, and ownership of the new object is set to the currently active primary role",
      },
    ],
    correct: ["D"],
    explanation:
      "Official documentation states that authorization to execute CREATE statements comes from the primary role only, and that when an object is created, its ownership is set to the currently active primary role. Secondary roles can authorize many other SQL actions, such as querying a table, but they do not authorize CREATE and do not become the owner of newly created objects.",
  },
  {
    id: "q6",
    kind: "single",
    prompt:
      "A table is created in a managed access schema. Who can grant SELECT on that table to another role?",
    options: [
      { value: "A", label: "The schema owner, or a role with the MANAGE GRANTS privilege" },
      { value: "B", label: "Only the role that owns the table, because Snowflake uses discretionary access control exclusively" },
      { value: "C", label: "Any role with USAGE on the schema" },
      { value: "D", label: "Only SYSADMIN, and only if SYSADMIN also owns the database" },
    ],
    correct: ["A"],
    explanation:
      "In a managed access schema, object owners lose the ability to make grant decisions. Official documentation states that only the schema owner, or a role with the MANAGE GRANTS privilege, can grant privileges on objects in the schema, including future grants. SYSADMIN cannot grant in a managed access schema unless it is the schema owner or has MANAGE GRANTS. SECURITYADMIN can, because it has MANAGE GRANTS.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt: "Which two official recommendations about ACCOUNTADMIN and custom roles are correct?",
    options: [
      {
        value: "A",
        label: "Grant the highest-level custom roles to SYSADMIN so system administrators can manage the objects those roles own",
      },
      {
        value: "B",
        label: "Use ACCOUNTADMIN in automated scripts so they can always create users, roles, and tables",
      },
      {
        value: "C",
        label: "Do not make ACCOUNTADMIN the default role for any user, so account administrators must switch to it explicitly",
      },
      {
        value: "D",
        label: "ACCOUNTADMIN can bypass privilege checks and therefore can always drop objects created by an isolated custom role",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Official best practices recommend a custom-role hierarchy whose top-most roles are granted to SYSADMIN, and recommend that ACCOUNTADMIN not be the default role for any user. They also recommend against using ACCOUNTADMIN for automated scripts or for creating routine objects. ACCOUNTADMIN is not a superuser. By default, not even ACCOUNTADMIN can modify or drop objects created by a custom role that has not been granted into a hierarchy it inherits.",
  },
  {
    id: "q8",
    kind: "tf",
    prompt:
      "True or false: ACCOUNTADMIN is not a superuser role and cannot bypass authorization checks on objects owned by a custom role that was never granted into the SYSADMIN hierarchy.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official documentation states that there is no super-user or super-role that can bypass authorization checks, and that ACCOUNTADMIN is not a superuser role. It can view and manage objects only if this role, or a role lower in a hierarchy it inherits, has sufficient privileges. An isolated custom role is the documented example of objects that even ACCOUNTADMIN cannot modify or drop by default.",
  },
  {
    id: "q9",
    kind: "multi",
    choose: 2,
    prompt: "Which two statements about database roles and cloned objects are correct?",
    options: [
      {
        value: "A",
        label: "Account roles can be granted to database roles to build a hierarchy that starts at the account and ends in the database",
      },
      {
        value: "B",
        label: "A cloned schema discards all privileges that had been granted on tables inside the source schema",
      },
      {
        value: "C",
        label: "A database role cannot be activated directly in a session; it must be granted to an account role first",
      },
      {
        value: "D",
        label: "Privileges granted on a source object do not transfer to a clone of that object",
      },
    ],
    correct: ["C", "D"],
    explanation:
      "Database roles cannot be activated directly; grant them to an account role, which can be activated. Official documentation also states that account roles cannot be granted to database roles. A cloned object is a new object, so privileges granted on the source object itself do not transfer. A cloned container such as a schema does retain privileges granted on the objects it contains, so option B is the opposite of the documented behavior.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "A future grant gives role R1 SELECT on future tables in database D1. A second future grant gives role R2 INSERT and DELETE on future tables in schema D1.S1. A new table is then created in D1.S1. What happens?",
    options: [
      { value: "A", label: "R1 receives SELECT, and R2 receives INSERT and DELETE, because future grants accumulate" },
      { value: "B", label: "Only the database-level future grants to R1 are applied, because they have a wider scope" },
      { value: "C", label: "The CREATE TABLE statement fails until one of the conflicting future grants is revoked" },
      { value: "D", label: "Only the schema-level future grants to R2 are applied; the database-level future grants to R1 are ignored for that schema" },
    ],
    correct: ["D"],
    explanation:
      "Official future-grant documentation states that when future grants are defined on the same object type for a database and a schema in that database, the schema-level grants take precedence and the database-level grants are ignored. This behavior applies whether the grants are given to one role or to different roles. In the documented example, new tables in the schema receive only the schema-level privileges defined for R2.",
  },
];

function kindCaption(question: Question): string {
  if (question.kind === "multi") return `Choose ${question.choose ?? 2}`;
  if (question.kind === "tf") return "True or false";
  return "Choose one";
}

function formatCorrect(question: Question): string {
  return question.correct
    .map((value) => {
      const option = question.options.find((item) => item.value === value);
      if (question.kind === "tf") return option?.label ?? value;
      return option ? `${option.value}. ${option.label}` : value;
    })
    .join("; ");
}

function isCorrect(question: Question, given: string[]): boolean {
  return [...question.correct].sort().join(",") === [...given].sort().join(",");
}

export default function Lesson22Quiz() {
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [submitted, setSubmitted] = useState(false);

  const allAnswered = QUESTIONS.every((question) => {
    const selected = answers[question.id] ?? [];
    if (question.kind === "multi") return selected.length === (question.choose ?? 2);
    return selected.length === 1;
  });

  const score = useMemo(() => {
    if (!submitted) return 0;
    return QUESTIONS.filter((question) => isCorrect(question, answers[question.id] ?? [])).length;
  }, [submitted, answers]);

  const missed = useMemo(() => {
    if (!submitted) return [] as number[];
    return QUESTIONS.flatMap((question, index) =>
      isCorrect(question, answers[question.id] ?? []) ? [] : [index + 1],
    );
  }, [submitted, answers]);

  function setSingle(id: string, value: string) {
    if (!submitted) setAnswers((previous) => ({ ...previous, [id]: [value] }));
  }

  function setMulti(id: string, value: string, on: boolean) {
    if (submitted) return;
    setAnswers((previous) => {
      const current = previous[id] ?? [];
      const next = on
        ? current.includes(value) ? current : [...current, value]
        : current.filter((item) => item !== value);
      return { ...previous, [id]: next };
    });
  }

  function reset() {
    setAnswers({});
    setSubmitted(false);
  }

  const scoreTone = score >= 8 ? "success" : score >= 6 ? "warning" : "danger";

  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 2.2 Quiz: Users, Roles, and Access Control"
      summary="Ten harder, certification-style questions on DAC and RBAC, system and custom roles, privilege inheritance, primary versus secondary roles, managed access schemas, and future grants. Answers stay hidden until you submit."
      width="column"
    >
      <Callout tone="info" lead="How this quiz works">
        Select an answer for every question, then press Submit. Until then, the
        score, the correct answers, and the explanations stay hidden. After you
        finish, reply in this chat with your score and any questions you missed
        so they can be recorded on the course hub.
      </Callout>
      {submitted ? (
        <Section heading="Your score" caption="Results stay on this page until you press Reset.">
          <Metrics
            metrics={[
              {
                value: `${score} / 10`,
                label: "Correct",
                tone: scoreTone,
                detail: missed.length === 0 ? "No misses" : `Missed ${missed.join(", ")}`,
              },
            ]}
          />
          <Callout lead="Record this attempt">
            Reply in this chat with your score and the question numbers you missed
            so the course hub can be updated.
          </Callout>
        </Section>
      ) : null}
      {QUESTIONS.map((question, index) => {
        const selected = answers[question.id] ?? [];
        const correct = submitted && isCorrect(question, selected);
        return (
          <Section
            key={question.id}
            heading={`Question ${index + 1}`}
            caption={kindCaption(question)}
          >
            <Text>{question.prompt}</Text>
            {question.kind === "multi"
              ? question.options.map((option) => (
                  <Toggle
                    key={option.value}
                    label={`${option.value}. ${option.label}`}
                    value={selected.includes(option.value)}
                    onChange={(on) => setMulti(question.id, option.value, on)}
                    disabled={submitted}
                  />
                ))
              : (
                <Select
                  label="Your answer"
                  placeholder="Choose an answer"
                  options={question.options.map((option) => ({
                    value: option.value,
                    label: question.kind === "tf" ? option.label : `${option.value}. ${option.label}`,
                  }))}
                  value={selected[0] ?? ""}
                  onChange={(value) => setSingle(question.id, value)}
                  disabled={submitted}
                />
              )}
            {submitted ? (
              <>
                <Status tone={correct ? "success" : "danger"}>
                  {correct ? "Correct" : "Incorrect"}
                </Status>
                <Text>{`Correct answer: ${formatCorrect(question)}`}</Text>
                <Text>{question.explanation}</Text>
              </>
            ) : null}
          </Section>
        );
      })}
      {!submitted ? (
        <Callout lead="When you are done">
          You can reply in this chat with your score and any misses so they get
          recorded on the course hub.
        </Callout>
      ) : null}
      <Section heading="Related pages">
        <LinkCards
          links={[
            { title: "Lesson 2.2: Users, Roles, and Access Control", site: "Course page", href: LESSON },
            { title: "SnowPro Core COF-C03 · Course Hub", site: "Course page", href: HUB },
          ]}
        />
      </Section>
      <Floating edge="bottom" align="end" bar>
        <Button
          label="Submit"
          variant="primary"
          disabled={submitted || !allAnswered}
          onClick={() => setSubmitted(true)}
        />
        <Button label="Reset" onClick={reset} />
      </Floating>
    </Page>
  );
}
