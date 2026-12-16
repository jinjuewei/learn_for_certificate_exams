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
  "23-lesson-3-5-data-transformation.html";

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
      "True or false: A standalone SELECT from a stream, including a SELECT you run only to inspect the changes, does not advance the stream offset.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official documentation states that the stream offset advances only when the stream is consumed in a DML transaction. A standalone SELECT from the stream does not advance the offset, so the same change rows can appear again until a consuming DML transaction commits.",
  },
  {
    id: "q2",
    kind: "single",
    prompt:
      "Which official limit applies to a SELECT list in COPY INTO a table?",
    options: [
      { value: "A", label: "The SELECT list can include WHERE, JOIN, GROUP BY, and FLATTEN, just like a worksheet query" },
      { value: "B", label: "The SELECT list can join to any table in the same schema, but it cannot filter rows" },
      { value: "C", label: "COPY INTO a table cannot transform data at all; every column must be loaded as-is" },
      { value: "D", label: "You can reorder, omit, or cast columns, and truncate strings, but you cannot use WHERE, JOIN, GROUP BY, or FLATTEN" },
    ],
    correct: ["D"],
    explanation:
      "Official load-transform documentation allows a COPY INTO table SELECT list that reorders columns, omits columns, casts or converts types, and truncates strings. It does not support WHERE, JOIN, GROUP BY, or FLATTEN in that COPY statement. Those operations belong in a later SQL step.",
  },
  {
    id: "q3",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about table streams are correct?",
    options: [
      {
        value: "A",
        label: "A stream stores a full extra copy of the source table, which doubles storage for that table",
      },
      {
        value: "B",
        label: "A query of a standard stream includes METADATA$ACTION, with values INSERT or DELETE, plus METADATA$ISUPDATE and METADATA$ROW_ID",
      },
      {
        value: "C",
        label: "Only INSERT statements can consume a stream; CREATE TABLE ... AS SELECT leaves the offset unchanged",
      },
      {
        value: "D",
        label: "CREATE TABLE ... AS SELECT can consume a stream, because official documentation includes CTAS among the DML transactions that advance the offset",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official documentation describes a stream as storing an offset, not a copy of the table. A standard stream query includes METADATA$ACTION (INSERT or DELETE), METADATA$ISUPDATE, and METADATA$ROW_ID. The offset advances when the stream is consumed in a DML transaction, and official documentation includes CREATE TABLE ... AS SELECT and COPY INTO a location along with INSERT, UPDATE, DELETE, and MERGE.",
  },
  {
    id: "q4",
    kind: "single",
    prompt:
      "You run CREATE TASK successfully and then wait for the schedule. Why might the task never run?",
    options: [
      { value: "A", label: "Tasks run only when ACCOUNTADMIN is the current role" },
      { value: "B", label: "CREATE TASK immediately starts the first run, so a later schedule is never used" },
      { value: "C", label: "Official documentation states that a newly created task is created in a suspended state, so you must ALTER TASK ... RESUME before it will run on its schedule" },
      { value: "D", label: "Tasks cannot have a SCHEDULE; they run only when a stream is queried" },
    ],
    correct: ["C"],
    explanation:
      "Official documentation states that a newly created task is created in a suspended state. You must run ALTER TASK ... RESUME before it will run on its schedule. EXECUTE TASK can run a task immediately without waiting for the schedule, which is useful in a lab.",
  },
  {
    id: "q5",
    kind: "tf",
    prompt:
      "True or false: In a task graph, each child task keeps its own independent SCHEDULE, and the predecessor's AFTER clause is only documentation.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official documentation states that child tasks do not have their own schedule. AFTER attaches a child to a predecessor, and the root task's schedule starts the graph.",
  },
  {
    id: "q6",
    kind: "single",
    prompt:
      "A task should process a stream, but it should not start compute when the stream has no pending rows. Which official clause and function do that?",
    options: [
      { value: "A", label: "A WHEN clause that calls SYSTEM$STREAM_HAS_DATA on the stream" },
      { value: "B", label: "VALIDATION_MODE = RETURN_ROWS on the task" },
      { value: "C", label: "AUTO_INGEST = TRUE on the task" },
      { value: "D", label: "SHOW_INITIAL_ROWS on the task, which skips empty runs automatically" },
    ],
    correct: ["A"],
    explanation:
      "Official task documentation supports a WHEN clause that can skip a scheduled run when a condition is false. SYSTEM$STREAM_HAS_DATA is the official function commonly used there, so a task that processes a stream does not start compute when the stream is empty. SHOW_INITIAL_ROWS is a stream creation option, not a task skip condition.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements are correct?",
    options: [
      {
        value: "A",
        label: "MERGE can apply WHEN MATCHED and WHEN NOT MATCHED actions in one statement, a common pattern for upserts",
      },
      {
        value: "B",
        label: "If more than one process must read the same table changes, each consumer needs its own stream",
      },
      {
        value: "C",
        label: "Two independent jobs can safely share a single stream, because SELECT and DML both leave the offset unchanged",
      },
      {
        value: "D",
        label: "MERGE is supported only on external tables, not on standard tables",
      },
    ],
    correct: ["A", "B"],
    explanation:
      "Official MERGE syntax includes WHEN MATCHED and WHEN NOT MATCHED actions in one statement. Official stream documentation states that each consumer needs its own stream, because the first consumer to run a consuming DML advances the offset. Independent jobs should not share one stream.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "Official pipeline documentation describes a Core-sized continuous pattern as:",
    options: [
      { value: "A", label: "Unload the table to an internal stage every minute, then PUT the files back in" },
      { value: "B", label: "Run only FLATTEN inside COPY INTO a table, because that is the supported way to join and aggregate during a load" },
      { value: "C", label: "Land files into a raw table with Snowpipe or COPY, track new or changed rows with a stream, and apply them with a task when the stream has data" },
      { value: "D", label: "Replace the raw table with CREATE OR REPLACE TABLE on every file, because streams cannot see inserts" },
    ],
    correct: ["C"],
    explanation:
      "Official data-pipeline documentation describes landing data continuously and then applying incremental SQL. A Core-sized version of that pattern is to load files into a raw table, create a stream on that table, and run a task that applies INSERT, MERGE, or related SQL when SYSTEM$STREAM_HAS_DATA is true.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: Official documentation includes CREATE TABLE ... AS SELECT and COPY INTO a location among the transactions that can consume a stream and advance its offset.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official documentation states that the stream offset advances when the stream is consumed in a DML transaction, and it includes INSERT, UPDATE, DELETE, MERGE, CREATE TABLE ... AS SELECT, and COPY INTO a location in that set.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "You consume a stream with an INSERT ... SELECT in a transaction that commits. In a later transaction, with no new changes on the source table, a SELECT from the stream returns:",
    options: [
      { value: "A", label: "The same change rows again, because only DROP STREAM can clear them" },
      { value: "B", label: "An error, because a stream can be queried only once in the life of the table" },
      { value: "C", label: "The entire current contents of the source table" },
      { value: "D", label: "No pending change rows, unless new changes have occurred after the consuming transaction" },
    ],
    correct: ["D"],
    explanation:
      "Once a consuming DML transaction commits, the stream offset advances. A later SELECT in a new transaction returns no pending rows unless the source object has new changes after that offset. The stream remains usable for those later changes; it is not a one-time object.",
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

export default function Lesson35Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 3.5 Quiz: Data Transformation"
      summary="Ten harder, certification-style questions on COPY transformations, CTAS and MERGE, stream offsets, and tasks. Answers stay hidden until you submit."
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
            { title: "Lesson 3.5: Data Transformation", site: "Course page", href: LESSON },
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
