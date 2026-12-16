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
  "07-lesson-2-1-account-and-object-hierarchy.html";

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
      "Official access-control documentation describes a hierarchy of containers. Which order is correct from the top-most container down to a table?",
    options: [
      { value: "A", label: "Account → Organization → Database → Schema → Table" },
      { value: "B", label: "Organization → Account → Schema → Database → Table" },
      { value: "C", label: "Organization → Account → Database → Schema → Table" },
      { value: "D", label: "Organization → Database → Account → Schema → Table" },
    ],
    correct: ["C"],
    explanation:
      "The top-most container is the customer organization. All databases for a Snowflake account are contained in the account. Schemas are contained in a database. Tables, views, functions, and stages are contained in a schema. A database is a logical grouping of schemas; a schema is a logical grouping of database objects.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: CURRENT_ACCOUNT() returns the account locator, not the preferred organization name and account name identifier.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "CURRENT_ACCOUNT returns the legacy account locator. The preferred identifier uses the organization name and the account name. Official documentation uses CURRENT_ORGANIZATION_NAME and CURRENT_ACCOUNT_NAME to build that preferred form, for example CURRENT_ORGANIZATION_NAME() || '-' || CURRENT_ACCOUNT_NAME().",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "A session runs USE SCHEMA CORE_LEARN_DB.LAB, then later runs USE DATABASE CORE_LEARN_DB, and PUBLIC still exists. What is the current schema?",
    options: [
      { value: "A", label: "PUBLIC, because USE DATABASE automatically specifies PUBLIC as the current schema unless PUBLIC does not exist" },
      { value: "B", label: "LAB, because the previous USE SCHEMA is preserved when you reuse the same database" },
      { value: "C", label: "INFORMATION_SCHEMA, because that schema is created automatically in every database" },
      { value: "D", label: "There is no current schema until you run USE SCHEMA again" },
    ],
    correct: ["A"],
    explanation:
      "Official USE DATABASE documentation states that USE DATABASE automatically specifies PUBLIC as the current schema, unless the PUBLIC schema does not exist, for example because it has been dropped. An earlier USE SCHEMA LAB is not remembered after you switch databases, even if you switch back to the same database.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two statements about account identifiers are correct?",
    options: [
      {
        value: "A",
        label: "An account name by itself is unique across every Snowflake organization, so the organization prefix is optional",
      },
      {
        value: "B",
        label: "The account locator can be changed at any time after the account is created",
      },
      {
        value: "C",
        label: "The preferred identifier for URLs and client connections uses a hyphen: orgname-account_name",
      },
      {
        value: "D",
        label: "In a SQL statement, the fully qualified account name uses a period: orgname.account_name",
      },
    ],
    correct: ["C", "D"],
    explanation:
      "Official account-identifier documentation prefers orgname-account_name for URLs and client connections. In SQL statements, and for a data-sharing account identifier, use orgname.account_name with a period. An account name is unique within the organization, not across all organizations. The locator is assigned at account creation and cannot be changed.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "A user with the required privileges runs CREATE DATABASE ANALYTICS_DB; in an open session. Which official result follows?",
    options: [
      {
        value: "A",
        label: "Snowflake creates PUBLIC and INFORMATION_SCHEMA, and the new database becomes current for the session",
      },
      {
        value: "B",
        label: "The database is created empty, with no schemas, and the session's current database is unchanged",
      },
      {
        value: "C",
        label: "Only INFORMATION_SCHEMA is created, and you must run USE DATABASE before any objects can be created",
      },
      {
        value: "D",
        label: "A warehouse is started automatically to materialize the new database in object storage",
      },
    ],
    correct: ["A"],
    explanation:
      "Official CREATE DATABASE documentation states that creating a new database automatically creates two schemas, PUBLIC and INFORMATION_SCHEMA, and automatically sets the new database as the current database for the session, equivalent to USE DATABASE. When the database is current, PUBLIC is also current by default unless it has been dropped or a different schema is used.",
  },
  {
    id: "q6",
    kind: "multi",
    choose: 2,
    prompt: "Which two objects are schema-level objects, not account-level objects?",
    options: [
      { value: "A", label: "A named stage" },
      { value: "B", label: "A virtual warehouse" },
      { value: "C", label: "A user" },
      { value: "D", label: "A file format" },
    ],
    correct: ["A", "D"],
    explanation:
      "Official identifier documentation lists users, roles, warehouses, and databases as account objects, and lists tables, views, file formats, and stages as schema objects. Access-control documentation likewise places stages in a schema. A warehouse and a user are account-level.",
  },
  {
    id: "q7",
    kind: "single",
    prompt:
      "A query uses the identifier CORE_LEARN_DB..TAXI_LARGE, with two dots and no schema name. How is that name resolved?",
    options: [
      { value: "A", label: "The current schema of the session is used, whatever it is" },
      { value: "B", label: "SEARCH_PATH is searched across every schema in the database" },
      { value: "C", label: "The statement fails because a schema name is mandatory in every three-part name" },
      { value: "D", label: "The PUBLIC schema of CORE_LEARN_DB is always referenced" },
    ],
    correct: ["D"],
    explanation:
      "Official name-resolution documentation calls this double-dot notation. The two dots mean the schema name is omitted, and the PUBLIC default schema is always referenced. The same documentation says this form exists mainly for compatibility with other systems and discourages using it in new queries.",
  },
  {
    id: "q8",
    kind: "tf",
    prompt:
      "True or false: The unquoted identifiers mytable, MyTable, and MYTABLE are stored as three different objects because Snowflake is case-sensitive for unquoted identifiers.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official identifier-requirements documentation states that unquoted identifiers are stored and resolved as uppercase characters. Therefore mytable, MyTable, and MYTABLE are equivalent, and they are also equivalent to the double-quoted identifier \"MYTABLE\". The double-quoted identifiers \"mytable\" and \"MyTable\" would be different objects.",
  },
  {
    id: "q9",
    kind: "single",
    prompt:
      "Which official comparison between SHOW commands and Information Schema views is correct?",
    options: [
      {
        value: "A",
        label: "SHOW requires a running warehouse; Information Schema views never use a warehouse or cloud services",
      },
      {
        value: "B",
        label: "Both SHOW and Information Schema views always return every object in the account, including objects the current role cannot access",
      },
      {
        value: "C",
        label: "SHOW LIKE filters are case-insensitive, while Information Schema queries follow standard case-sensitive SQL semantics",
      },
      {
        value: "D",
        label: "Information Schema is writable, so you can DROP VIEW inside INFORMATION_SCHEMA to reduce catalog noise",
      },
    ],
    correct: ["C"],
    explanation:
      "Official Information Schema documentation compares the two interfaces: SHOW does not require a warehouse to execute, and its LIKE filters are case-insensitive. Information Schema views use standard case-sensitive SQL, so unquoted object names are usually queried in uppercase. Information Schema is read-only, and its output is limited to objects the current role can access. Most SHOW commands also default to the current schema, while the views show objects in the current or specified database.",
  },
  {
    id: "q10",
    kind: "multi",
    choose: 2,
    prompt: "Which two statements about databases and schemas are correct?",
    options: [
      {
        value: "A",
        label: "INFORMATION_SCHEMA can be dropped from a standard database to save storage",
      },
      {
        value: "B",
        label: "A database created from a share does not have the PUBLIC schema unless PUBLIC was explicitly granted to the share",
      },
      {
        value: "C",
        label: "Creating a transient database still gives every table in it a Fail-safe period of seven days",
      },
      {
        value: "D",
        label: "Databases created from a share cannot be cloned",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official CREATE DATABASE documentation states that databases created from shares do not have the PUBLIC schema unless it was explicitly granted to the share, they include INFORMATION_SCHEMA automatically, and they cannot be cloned. INFORMATION_SCHEMA is read-only and cannot be dropped. A transient database has no Fail-safe period, and all schemas and tables created in it are transient.",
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

export default function Lesson21Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 2.1 Quiz: Account and Object Hierarchy"
      summary="Ten harder, certification-style questions on organizations, accounts, databases, schemas, identifiers, and SHOW versus Information Schema. Answers stay hidden until you submit."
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
            { title: "Lesson 2.1: Account and Object Hierarchy", site: "Course page", href: LESSON },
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
