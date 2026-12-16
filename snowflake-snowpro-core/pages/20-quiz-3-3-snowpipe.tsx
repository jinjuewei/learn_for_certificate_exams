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
  "19-lesson-3-3-snowpipe.html";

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
      "Official documentation compares Snowpipe with bulk loading. Which statement correctly describes Snowpipe compute and billing?",
    options: [
      { value: "A", label: "Snowpipe requires you to size a dedicated warehouse, and you pay for the time that warehouse runs" },
      { value: "B", label: "Snowpipe is billed only by the number of files loaded, regardless of file size" },
      { value: "C", label: "Snowpipe uses Snowflake-managed serverless compute and charges a fixed number of credits per GB loaded" },
      { value: "D", label: "Snowpipe is included in the daily 10% cloud-services adjustment and is never billed separately" },
    ],
    correct: ["C"],
    explanation:
      "Official Snowpipe documentation states that Snowflake provides and scales serverless compute for every load, and that Snowpipe charges a fixed number of credits per GB of data loaded, with no charge for warehouse time or for the number of files. Bulk COPY is the model that uses a warehouse you size.",
  },
  {
    id: "q2",
    kind: "single",
    prompt:
      "You create a pipe and do not set AUTO_INGEST. What is the official default, and how do you load files?",
    options: [
      { value: "A", label: "AUTO_INGEST defaults to FALSE; load files by calling the Snowpipe REST API, or later enable auto-ingest and event notifications" },
      { value: "B", label: "AUTO_INGEST defaults to TRUE, so every new file in any stage is loaded automatically" },
      { value: "C", label: "AUTO_INGEST is required; CREATE PIPE fails if you omit it" },
      { value: "D", label: "The default is TRUE for internal stages and FALSE for external stages" },
    ],
    correct: ["A"],
    explanation:
      "Official documentation states that the default is AUTO_INGEST = FALSE. To load files from your application, leave auto-ingest off and call the REST API with the file names. AUTO_INGEST = TRUE turns on automated loading, which also requires event notifications from the cloud storage service.",
  },
  {
    id: "q3",
    kind: "tf",
    prompt:
      "True or false: By default, Snowpipe uses ON_ERROR = SKIP_FILE, so a file that contains an error is not loaded and Snowpipe continues with the other files.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official documentation states that, by default, Snowpipe does not load any file that contains an error (ON_ERROR = SKIP_FILE) and continues to load the other files. Bulk loading, in contrast, defaults to ON_ERROR = ABORT_STATEMENT, an option that pipes do not support.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about Snowpipe load metadata are correct?",
    options: [
      {
        value: "A",
        label: "Each pipe keeps load metadata for files it processed in the last 14 days",
      },
      {
        value: "B",
        label: "Pipe load metadata is kept on the target table for 64 days, just like bulk COPY metadata",
      },
      {
        value: "C",
        label: "Truncating the target table immediately clears the pipe's load metadata",
      },
      {
        value: "D",
        label: "Snowpipe ignores a staged file whose path and name match a file in that record, even if the file was modified or previously failed to load",
      },
    ],
    correct: ["A", "D"],
    explanation:
      "Official documentation states that each pipe keeps load metadata for the last 14 days, and that Snowpipe ignores any staged file whose path and name match a file in this record, even if the file was modified and has a different ETag, or previously failed to load. Bulk COPY keeps separate 64-day metadata on the table. Truncating the target table does not clear the pipe's load metadata.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "How does official cost documentation bill a CSV file versus a Parquet file that Snowpipe loads?",
    options: [
      { value: "A", label: "Both are billed on the compressed size of the staged file" },
      { value: "B", label: "Text files such as CSV are billed on uncompressed size; Parquet, Avro, and ORC are billed on their size in storage, regardless of compression" },
      { value: "C", label: "Both are billed only as warehouse credits for a hidden X-Small warehouse" },
      { value: "D", label: "Parquet files are free; only CSV and JSON incur Snowpipe credits" },
    ],
    correct: ["B"],
    explanation:
      "Official Snowpipe cost documentation states that text files, such as CSV and JSON, are billed on their uncompressed size, and that binary files, such as Parquet, Avro, and ORC, are billed on their size in storage (observed size), regardless of compression.",
  },
  {
    id: "q6",
    kind: "tf",
    prompt:
      "True or false: A pipe's COPY INTO statement can use VALIDATION_MODE and FORCE, just as a bulk COPY statement can.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official documentation lists VALIDATION_MODE, FORCE, LOAD_UNCERTAIN_FILES, ON_ERROR = ABORT_STATEMENT, PURGE, RETURN_FAILED_ONLY, SIZE_LIMIT, and the FILES parameter among the options that a pipe's COPY INTO statement cannot use. Those remain bulk-COPY features.",
  },
  {
    id: "q7",
    kind: "single",
    prompt:
      "You need to load files that were already in the stage before auto-ingest was set up. Official documentation about ALTER PIPE ... REFRESH states that it queues:",
    options: [
      { value: "A", label: "Every file ever staged in that location, with no time limit" },
      { value: "B", label: "Only files older than 64 days" },
      { value: "C", label: "Only files that bulk COPY already loaded, because REFRESH ignores Snowpipe metadata" },
      { value: "D", label: "Only files that were staged within the last 7 days, and it checks both pipe load metadata and the target table's load metadata" },
    ],
    correct: ["D"],
    explanation:
      "Official documentation states that ALTER PIPE ... REFRESH queues only files that were staged within the last 7 days. It also states that REFRESH is the exception that checks both the pipe's load metadata and the target table's load metadata. Older files need a different official backfill procedure.",
  },
  {
    id: "q8",
    kind: "multi",
    choose: 2,
    prompt: "Which two official privilege statements about Snowpipe are correct?",
    options: [
      {
        value: "A",
        label: "The REST caller must have INSERT on the target table, because files load with that caller's privileges",
      },
      {
        value: "B",
        label: "OPERATE on the pipe is required to pause, resume, or refresh the pipe, and to call the insertFiles REST endpoint",
      },
      {
        value: "C",
        label: "The pipe owner must keep INSERT on the target table and the required stage privilege, or the pipe cannot load files",
      },
      {
        value: "D",
        label: "Any role with USAGE on the warehouse that owns the pipe can drop the pipe",
      },
    ],
    correct: ["B", "C"],
    explanation:
      "Official access-control documentation requires OPERATE to pause, resume, or refresh a pipe and to call insertFiles. After you create a pipe, the owning role must keep the listed load privileges, including INSERT on the table and USAGE or READ on the stage, or the pipe cannot load files. Snowpipe loads with the pipe owner's privileges, not the REST caller's. Pipes do not use a user-managed warehouse for the load.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: Snowpipe does not load files from user stages or temporary stages.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official Snowpipe limitations state that Snowpipe does not load files from user stages or temporary stages. Named internal stages, table stages, and supported external stages are the documented file locations.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "An application calls the Snowpipe insertFiles endpoint. The calling role has USAGE on the database and schema and OPERATE on the pipe, but no privilege on the target table. What does official documentation describe?",
    options: [
      { value: "A", label: "The request fails, because the caller must also have INSERT on the table" },
      { value: "B", label: "The request succeeds only if the caller's default role is ACCOUNTADMIN" },
      { value: "C", label: "The caller does not need privileges on the stage or the target table, because Snowpipe loads files with the privileges of the role that owns the pipe" },
      { value: "D", label: "insertFiles is a SQL command that must be run in a worksheet, not over HTTPS" },
    ],
    correct: ["C"],
    explanation:
      "Official REST API documentation states that the calling role needs USAGE on the database and schema and OPERATE on the pipe for insertFiles, and that the role does not need privileges on the stage or the target table, because Snowpipe loads files with the privileges of the role that owns the pipe. Requests also run with the user's default role.",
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

export default function Lesson33Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 3.3 Quiz: Snowpipe"
      summary="Ten harder, certification-style questions on pipes, auto-ingest, serverless billing, load metadata, and Snowpipe privileges. Answers stay hidden until you submit."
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
            { title: "Lesson 3.3: Snowpipe", site: "Course page", href: LESSON },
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
