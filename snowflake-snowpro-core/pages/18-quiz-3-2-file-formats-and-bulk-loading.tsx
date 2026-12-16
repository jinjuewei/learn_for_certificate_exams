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
  "17-lesson-3-2-file-formats-and-bulk-loading.html";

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
      "A COPY INTO statement does not set ON_ERROR. An error is found in the first data file. Official COPY documentation specifies which default behavior?",
    options: [
      { value: "A", label: "CONTINUE, so valid rows in the file are loaded and the rest of the files still load" },
      { value: "B", label: "SKIP_FILE, which discards only the bad file and continues with the remaining files" },
      { value: "C", label: "ABORT_STATEMENT, which stops the load when the first error is found" },
      { value: "D", label: "FORCE, which reloads every file and ignores errors" },
    ],
    correct: ["C"],
    explanation:
      "Official COPY INTO documentation lists ON_ERROR values of CONTINUE, SKIP_FILE and its numeric variants, and ABORT_STATEMENT, and states that the default is ABORT_STATEMENT. FORCE is a separate copy option that controls whether already loaded files are reloaded.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: VALIDATION_MODE instructs COPY to test the files for errors but not to load them into the table.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official documentation states that VALIDATION_MODE instructs the COPY command to validate the data files instead of loading them into the specified table. The command tests the files for errors but does not load them.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "Load metadata for a table has expired for a file staged more than 64 days ago, and the load status is unknown. Official documentation describes the default COPY behavior and the safer way to load that file as:",
    options: [
      {
        value: "A",
        label: "The file is skipped by default; set LOAD_UNCERTAIN_FILES = TRUE to load it, and use FORCE only if you accept possible duplicates",
      },
      {
        value: "B",
        label: "The file is loaded automatically, because expired metadata is treated as a new file",
      },
      {
        value: "C",
        label: "The file can be loaded only after you drop and recreate the target table",
      },
      {
        value: "D",
        label: "The file is moved to Fail-safe and can no longer be loaded",
      },
    ],
    correct: ["A"],
    explanation:
      "Official loading-considerations documentation states that load metadata is retained for 64 days, and that files older than 64 days are skipped by default when their load status is unknown. To load them, set LOAD_UNCERTAIN_FILES = TRUE. Use FORCE only when you accept the risk of duplicate rows.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about reloading staged files are correct?",
    options: [
      {
        value: "A",
        label: "FORCE = TRUE is the default, so every COPY reloads all files unless you turn it off",
      },
      {
        value: "B",
        label: "Once a file has been loaded, it can never be loaded again, even with FORCE = TRUE",
      },
      {
        value: "C",
        label: "By default, FORCE is FALSE, and COPY uses load metadata to skip files that were already loaded and have not changed",
      },
      {
        value: "D",
        label: "FORCE = TRUE reloads files even if they were loaded previously, which can duplicate data in the table",
      },
    ],
    correct: ["C", "D"],
    explanation:
      "Official COPY documentation defines FORCE as a Boolean that specifies whether to load all files regardless of whether they were loaded previously and have not changed, and states that this option can duplicate data. The default is FALSE, so unchanged, already loaded files are skipped unless you override that behavior.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "After a successful COPY, the source files are still in the internal stage and later appear in stage storage usage. Which official copy option removes successfully loaded files from the stage, and what is its default?",
    options: [
      { value: "A", label: "FORCE = TRUE removes them; the default is TRUE" },
      { value: "B", label: "PURGE = TRUE removes them; the default is FALSE" },
      { value: "C", label: "VALIDATION_MODE = 'RETURN_ERRORS' removes them automatically" },
      { value: "D", label: "There is no option to remove staged files; DROP STAGE is the only method" },
    ],
    correct: ["B"],
    explanation:
      "Official COPY documentation includes PURGE = TRUE | FALSE, which removes successfully loaded files from the stage. The default is FALSE, so files remain and continue to incur storage cost until you REMOVE them or drop the stage. FORCE controls reloading, not cleanup. VALIDATION_MODE does not load or purge files.",
  },
  {
    id: "q6",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about transforming data during a COPY load are correct?",
    options: [
      {
        value: "A",
        label: "The data files must have the same number and order of columns as the target table, even when you use a transforming SELECT",
      },
      {
        value: "B",
        label: "Supported options include column reordering, column omission, casts, and truncating text that exceeds the target column length",
      },
      {
        value: "C",
        label: "VALIDATION_MODE is the required option for every transforming COPY statement",
      },
      {
        value: "D",
        label: "COPY transformations are not supported when you load from a table stage",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official data-loading documentation lists those simple transformations and states that files do not have to have the same number and ordering of columns as the target table. Transformations during COPY are not supported from a table stage, and VALIDATION_MODE cannot be combined with a transforming COPY.",
  },
  {
    id: "q7",
    kind: "tf",
    prompt:
      "True or false: Bulk loading with COPY INTO uses a user-provided virtual warehouse that you size; it does not use Snowflake-managed serverless compute.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official data-loading documentation states that bulk loading relies on user-provided virtual warehouses, which are specified for the COPY statement, and that users must size the warehouse appropriately. Serverless, Snowflake-managed compute is the Snowpipe model, not bulk COPY.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "A COPY INTO statement uses ON_ERROR = ABORT_STATEMENT and fails when an error is detected in a data file. What does official LOAD_HISTORY documentation say about Information Schema history for that attempt?",
    options: [
      { value: "A", label: "A row is always added with STATUS = LOAD FAILED" },
      { value: "B", label: "The view keeps that history forever, even if the target table is later dropped" },
      { value: "C", label: "INFORMATION_SCHEMA.LOAD_HISTORY includes every in-flight COPY, including statements that have not finished" },
      { value: "D", label: "No record is added if the aborting copy option stops the load, or if the transaction is rolled back" },
    ],
    correct: ["D"],
    explanation:
      "Official Information Schema LOAD_HISTORY documentation states that the view includes only COPY INTO commands that executed to completion, with or without errors, and that no record is added if the transaction is rolled back or if ON_ERROR = ABORT_STATEMENT aborts the load because of a detected error. Historical data is also removed when the table is dropped. The view is limited to 14 days and 10,000 rows.",
  },
  {
    id: "q9",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about file formats and COPY syntax are correct?",
    options: [
      {
        value: "A",
        label: "FORMAT_NAME and TYPE are mutually exclusive in the same COPY FILE_FORMAT clause; specifying both can result in unexpected behavior",
      },
      {
        value: "B",
        label: "A user stage can be altered to store a default named file format, just like a named stage",
      },
      {
        value: "C",
        label: "A named file format created with CREATE FILE FORMAT can be reused by stages and COPY statements",
      },
      {
        value: "D",
        label: "CSV is the only file type officially supported by CREATE FILE FORMAT",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Official COPY documentation states that FORMAT_NAME and TYPE are mutually exclusive and that specifying both in the same COPY command might result in unexpected behavior. Named file formats are reusable schema objects. User stages cannot be altered or dropped, so they cannot store a default file format. Official CREATE FILE FORMAT types include CSV, JSON, AVRO, ORC, PARQUET, and XML.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "You add VALIDATION_MODE = 'RETURN_ERRORS' to a COPY INTO statement that transforms data during the load, for example by selecting and casting columns from the stage. What is the official result?",
    options: [
      { value: "A", label: "The statement returns an error, because VALIDATION_MODE does not support transforming COPY statements" },
      { value: "B", label: "Snowflake validates and then loads only the transformed rows" },
      { value: "C", label: "VALIDATION_MODE is ignored, and the load proceeds with ON_ERROR = CONTINUE" },
      { value: "D", label: "The transformation is applied only in the Information Schema, not in the table" },
    ],
    correct: ["A"],
    explanation:
      "Official COPY documentation states that VALIDATION_MODE does not support COPY statements that transform data during a load. If the parameter is specified, the COPY statement returns an error. The VALIDATE table function has the same limitation.",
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

export default function Lesson32Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 3.2 Quiz: File Formats and Bulk Loading"
      summary="Ten harder, certification-style questions on COPY INTO options, validation mode, load metadata, transformations, and load history. Answers stay hidden until you submit."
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
            {
              title: "Lesson 3.2: File Formats and Bulk Loading",
              site: "Course page",
              href: LESSON,
            },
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
