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
  "41-lesson-6-1-time-travel-fail-safe-cloning-and-undrop.html";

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
    kind: "tf",
    prompt:
      "True or false: Official documentation describes Fail-safe as a non-configurable 7-day period that starts after Time Travel retention ends, during which historical data may be recoverable by Snowflake Support on a best-effort basis.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "That is the official definition. Recovery may take from several hours to several days, and you request it by opening a case with Snowflake Support. Fail-safe is not a user-facing query, clone, or UNDROP feature.",
  },
  {
    id: "q2",
    kind: "single",
    prompt:
      "On Enterprise Edition, which official retention range applies to a permanent table?",
    options: [
      { value: "A", label: "Only 1 day, with no way to change it" },
      { value: "B", label: "0 or 1 day, the same official range as a temporary table" },
      { value: "C", label: "Any value from 0 up to 90 days" },
      { value: "D", label: "7 to 90 days, because Fail-safe requires at least 7 days of Time Travel" },
    ],
    correct: ["C"],
    explanation:
      "Official Time Travel documentation states that for Enterprise Edition (and higher), the retention period for permanent databases, schemas, and tables can be set to any value from 0 up to 90 days. Temporary and transient tables remain 0 or 1 day. Fail-safe is a separate 7-day period after Time Travel; it does not require a minimum Time Travel setting of 7 days.",
  },
  {
    id: "q3",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about Time Travel SQL are correct?",
    options: [
      {
        value: "A",
        label: "The AT | BEFORE clause accepts TIMESTAMP, OFFSET in seconds from the present, or STATEMENT with a query ID",
      },
      {
        value: "B",
        label: "CREATE TABLE ... CLONE can use AT | BEFORE to clone a table as of a point in its history, and omitting a point clones the object as of now",
      },
      {
        value: "C",
        label: "If the specified timestamp is outside the retention period, the query returns an empty result set and never an error",
      },
      {
        value: "D",
        label: "UNDROP is valid after Fail-safe starts, as long as fewer than 7 days have passed",
      },
    ],
    correct: ["A", "B"],
    explanation:
      "Official documentation lists TIMESTAMP, OFFSET, and STATEMENT as the AT | BEFORE parameters, and it states that a clone without a point in time defaults to the current state. A Time Travel point outside retention causes the query to fail with an error. UNDROP relies on Time Travel and is not available after the object has moved into Fail-safe.",
  },
  {
    id: "q4",
    kind: "single",
    prompt:
      "You drop table T, then create a new table also named T. What is the official way to restore the dropped version?",
    options: [
      { value: "A", label: "Run UNDROP TABLE T immediately; Snowflake replaces the new table automatically" },
      { value: "B", label: "Wait until Fail-safe starts, then query the dropped table with AT (OFFSET => -86400)" },
      { value: "C", label: "You cannot restore it, because creating a new object with the same name purges the dropped version" },
      { value: "D", label: "Rename or drop the current table T, then run UNDROP TABLE T; creating a new object with the same name does not restore the dropped version" },
    ],
    correct: ["D"],
    explanation:
      "Official documentation states that creating an object with the same name does not restore the dropped object; it creates a new version, and the dropped version remains available until retention ends. If an object with the same name already exists, UNDROP fails. You rename the existing object, then undrop. UNDROP restores the object in place, in the original database and schema.",
  },
  {
    id: "q5",
    kind: "tf",
    prompt:
      "True or false: Official documentation presents Fail-safe as the supported way for users to query or UNDROP historical data after the Time Travel retention period has ended.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official Fail-safe documentation is explicit: Fail-safe is not provided as a means for accessing historical data after the Time Travel retention period has ended. It is for use only by Snowflake to recover data that may have been lost or damaged due to extreme operational failures, and only after other recovery options have been attempted.",
  },
  {
    id: "q6",
    kind: "single",
    prompt:
      "Which official statement describes CREATE TABLE ... CLONE?",
    options: [
      { value: "A", label: "It creates a new table with the same column definitions and the existing data from the source table, without actually copying the data" },
      { value: "B", label: "It always physically copies every micro-partition into a new storage location before the statement returns" },
      { value: "C", label: "It is allowed only on temporary tables, and the clone is always permanent" },
      { value: "D", label: "It can clone an external table or an internal stage, according to official Time Travel limitations" },
    ],
    correct: ["A"],
    explanation:
      "Official CREATE TABLE documentation describes this variant as creating a new table with the same column definitions and containing all the existing data from the source table, without actually copying the data. Official Time Travel limitations state that external tables and internal stages are not cloned.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about temporary and transient tables are correct?",
    options: [
      {
        value: "A",
        label: "Temporary and transient tables have the same Fail-safe period as permanent tables, 7 days",
      },
      {
        value: "B",
        label: "On Enterprise Edition, a transient table can be set to 90 days of Time Travel",
      },
      {
        value: "C",
        label: "Temporary and transient tables can have a Time Travel retention period of 0 or 1 day",
      },
      {
        value: "D",
        label: "Temporary and transient tables have no Fail-safe period",
      },
    ],
    correct: ["C", "D"],
    explanation:
      "Official Time Travel and table-type documentation limit temporary and transient tables to a retention period of 0 or 1 day, even on Enterprise Edition, and they have no Fail-safe period. Only permanent objects can use the 0-to-90-day range and the 7-day Fail-safe window.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "A Time Travel SELECT uses AT (TIMESTAMP => ...) with a timestamp older than the table’s retention period. What is the official result?",
    options: [
      { value: "A", label: "Snowflake silently reads the oldest available micro-partitions and returns a partial result" },
      { value: "B", label: "The query fails and returns an error" },
      { value: "C", label: "The statement is converted into a Fail-safe request and queued for Support" },
      { value: "D", label: "The query succeeds and returns zero rows, with no error" },
    ],
    correct: ["B"],
    explanation:
      "Official Time Travel documentation states that if the TIMESTAMP, OFFSET, or STATEMENT specified in the AT | BEFORE clause falls outside the data retention period for the table, the query fails and returns an error.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: Official documentation currently states that when a database or schema is dropped, child objects are retained for the same period as the container, even if a child had a different explicit retention period.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official Time Travel documentation describes this current behavior and recommends dropping child objects explicitly before dropping the database or schema if you need to honor the children’s own retention periods.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "MIN_DATA_RETENTION_TIME_IN_DAYS is set to 7 at the account, and a table is created with DATA_RETENTION_TIME_IN_DAYS = 1. What is the official effective retention?",
    options: [
      { value: "A", label: "7 days, because the effective period is MAX(DATA_RETENTION_TIME_IN_DAYS, MIN_DATA_RETENTION_TIME_IN_DAYS)" },
      { value: "B", label: "1 day, because a table-level setting always wins" },
      { value: "C", label: "8 days, because official documentation adds the two parameters together" },
      { value: "D", label: "0 days, because conflicting parameters deactivate Time Travel" },
    ],
    correct: ["A"],
    explanation:
      "Official documentation states that MIN_DATA_RETENTION_TIME_IN_DAYS does not replace DATA_RETENTION_TIME_IN_DAYS, but the effective data retention period for an object is MAX(DATA_RETENTION_TIME_IN_DAYS, MIN_DATA_RETENTION_TIME_IN_DAYS). A table set to 0 would likewise inherit the account minimum if that minimum is greater than 0.",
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

export default function Lesson61Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 6.1 Quiz: Time Travel, Fail-safe, Cloning, and UNDROP"
      summary="Ten harder, certification-style questions on retention, AT and BEFORE, zero-copy clones, UNDROP, and Fail-safe. Answers stay hidden until you submit."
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
            { title: "Lesson 6.1: Time Travel, Fail-safe, Cloning, and UNDROP", site: "Course page", href: LESSON },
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
