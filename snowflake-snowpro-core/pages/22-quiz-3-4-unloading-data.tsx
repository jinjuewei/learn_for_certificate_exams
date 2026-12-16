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
  "21-lesson-3-4-unloading-data.html";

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
      "Official unloading documentation supports which FILE_FORMAT TYPE values?",
    options: [
      { value: "A", label: "CSV, JSON, AVRO, ORC, PARQUET, and XML, the same set used for loading" },
      { value: "B", label: "CSV, JSON, and PARQUET only" },
      { value: "C", label: "CSV and Parquet only; JSON can be loaded but not unloaded" },
      { value: "D", label: "Any type you can declare in CREATE FILE FORMAT" },
    ],
    correct: ["B"],
    explanation:
      "Official documentation for unloading supports FILE_FORMAT TYPE values CSV, JSON, and PARQUET only. Avro, ORC, and XML appear in loading documentation, but they are not official unload types.",
  },
  {
    id: "q2",
    kind: "single",
    prompt:
      "You run COPY INTO a stage and do not set SINGLE. What is the official default behavior?",
    options: [
      { value: "A", label: "SINGLE defaults to TRUE, so Snowflake always writes one file" },
      { value: "B", label: "The statement fails until you choose SINGLE or PARTITION BY" },
      { value: "C", label: "SINGLE defaults to TRUE for CSV and FALSE for Parquet" },
      { value: "D", label: "SINGLE defaults to FALSE, so COPY can write multiple files in parallel" },
    ],
    correct: ["D"],
    explanation:
      "Official COPY INTO location documentation states that SINGLE defaults to FALSE. In that mode Snowflake can write multiple files in parallel. Set SINGLE = TRUE only when you explicitly need one file, and remember that a single-file unload can be slower and has size limits.",
  },
  {
    id: "q3",
    kind: "tf",
    prompt:
      "True or false: You can combine PARTITION BY with SINGLE = TRUE to write one partitioned file.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official documentation states that PARTITION BY cannot be combined with SINGLE = TRUE or OVERWRITE = TRUE. Partitioned unloads write multiple files under separate paths based on the partition expression.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about MAX_FILE_SIZE are correct when SINGLE is FALSE?",
    options: [
      {
        value: "A",
        label: "The official default is 16777216 bytes, or 16 MB",
      },
      {
        value: "B",
        label: "The official default is 5 GB for every unload",
      },
      {
        value: "C",
        label: "The official maximum is 5368709120 bytes, or 5 GB",
      },
      {
        value: "D",
        label: "MAX_FILE_SIZE applies only to GET, not to COPY INTO a location",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Official COPY INTO location documentation lists a MAX_FILE_SIZE default of 16777216 bytes (16 MB) and a maximum of 5368709120 bytes (5 GB). The option limits the size of each unloaded file when SINGLE is FALSE.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "Which compute resource does official documentation require for COPY INTO a location?",
    options: [
      { value: "A", label: "No compute is required, because unloading is a metadata-only operation" },
      { value: "B", label: "Snowpipe serverless compute, billed per GB unloaded" },
      { value: "C", label: "A virtual warehouse that is running or can auto-resume, because the unload is a query that uses compute" },
      { value: "D", label: "Cloud Services only, the same as SHOW and USE" },
    ],
    correct: ["C"],
    explanation:
      "Official unloading documentation states that a virtual warehouse must be running, or able to resume, because the unload is a query that uses compute. Snowpipe serverless billing applies to continuous loading, not to this unload path.",
  },
  {
    id: "q6",
    kind: "tf",
    prompt:
      "True or false: After you unload files into an internal stage, official documentation uses GET on a supported client to download those files to a local directory.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official documentation uses GET to download files from an internal stage to a local directory. GET is not for external stages, because those files already live in cloud storage.",
  },
  {
    id: "q7",
    kind: "single",
    prompt:
      "You want a dry run that shows the rows that would be unloaded without writing files. Which official option does that?",
    options: [
      { value: "A", label: "VALIDATION_MODE = RETURN_ROWS" },
      { value: "B", label: "VALIDATION_MODE = RETURN_ALL_ERRORS, the same option used when loading" },
      { value: "C", label: "FORCE = TRUE" },
      { value: "D", label: "HEADER = FALSE" },
    ],
    correct: ["A"],
    explanation:
      "Official documentation states that VALIDATION_MODE = RETURN_ROWS is the validation option for unloading. It returns the rows that would be unloaded and does not write files. RETURN_ALL_ERRORS is a loading validation mode, not the official unload dry-run option.",
  },
  {
    id: "q8",
    kind: "multi",
    choose: 2,
    prompt: "Which two official data-transfer statements apply when you unload data?",
    options: [
      {
        value: "A",
        label: "Snowflake charges an ingress fee whenever files land in an internal stage",
      },
      {
        value: "B",
        label: "Same-region transfers are free",
      },
      {
        value: "C",
        label: "Unloading within the same account never uses a warehouse",
      },
      {
        value: "D",
        label: "Snowflake charges egress when data is transferred out to a different region or a different cloud platform",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official data-transfer documentation states that Snowflake does not charge for data transferred into a Snowflake account, that same-region transfers are free, and that egress is charged when data is transferred out of Snowflake to a different region or a different cloud platform, for example an external stage in another region.",
  },
  {
    id: "q9",
    kind: "single",
    prompt:
      "You unload into a stage path with OVERWRITE = TRUE. Official documentation warns that:",
    options: [
      { value: "A", label: "OVERWRITE always deletes every file in the database" },
      { value: "B", label: "OVERWRITE is required when you also set PARTITION BY" },
      { value: "C", label: "OVERWRITE writes the files only in the local client cache, not in the stage" },
      { value: "D", label: "OVERWRITE replaces files whose names match the new unload, but it does not remove unmatched files already in the path" },
    ],
    correct: ["D"],
    explanation:
      "Official documentation warns that OVERWRITE = TRUE replaces files whose names match the new unload, but it does not remove unmatched files already in the path, so a later read can mix old and new files. The official recommendation is to use INCLUDE_QUERY_ID = TRUE and to clean the path yourself when you need a fresh folder. PARTITION BY cannot be combined with OVERWRITE = TRUE.",
  },
  {
    id: "q10",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that PARTITION BY cannot be combined with OVERWRITE = TRUE.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official COPY INTO location documentation states that PARTITION BY cannot be combined with SINGLE = TRUE or OVERWRITE = TRUE.",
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

export default function Lesson34Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 3.4 Quiz: Unloading Data"
      summary="Ten harder, certification-style questions on COPY INTO a location, unload file formats, file-size options, overwrite behavior, GET, and data-transfer cost. Answers stay hidden until you submit."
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
            { title: "Lesson 3.4: Unloading Data", site: "Course page", href: LESSON },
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
