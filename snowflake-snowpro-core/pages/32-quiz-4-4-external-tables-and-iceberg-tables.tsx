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
  "31-lesson-4-4-external-tables-and-iceberg-tables.html";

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
      "Official documentation describes external tables as:",
    options: [
      { value: "A", label: "Writable native tables that store a full copy of every staged file inside Snowflake" },
      { value: "B", label: "Pipes that continuously load files with Snowpipe serverless compute" },
      { value: "C", label: "A read-only way to query data in an external stage as if it were a table, while Snowflake stores only certain file-level metadata" },
      { value: "D", label: "The only official way to query Apache Parquet files in Snowflake" },
    ],
    correct: ["C"],
    explanation:
      "Official documentation states that an external table lets you query data stored in an external stage as if the data were inside a table, that the external stage is not part of Snowflake, and that Snowflake stores certain file-level metadata. External tables are read-only. For Parquet, official documentation also points you to Iceberg tables for better query performance.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that you cannot perform DML operations on external tables, but you can query them, join them, and create views against them.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official documentation states that external tables are read-only, that you cannot perform DML operations on them, and that you can use them for query and join operations and create views against them, including materialized views.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "Which official columns are included in every external table?",
    options: [
      { value: "A", label: "A VALUE column of type VARIANT, plus the METADATA$FILENAME and METADATA$FILE_ROW_NUMBER pseudocolumns" },
      { value: "B", label: "Only the columns you list in the CREATE TABLE column list; VALUE is optional" },
      { value: "C", label: "METADATA$ACTION, METADATA$ISUPDATE, and METADATA$ROW_ID, as on a stream" },
      { value: "D", label: "A BINARY column named FILE_BYTES for each staged file" },
    ],
    correct: ["A"],
    explanation:
      "Official documentation states that all external tables include VALUE, a VARIANT column that represents a single row in the external file, plus METADATA$FILENAME and METADATA$FILE_ROW_NUMBER. SELECT * always returns the VALUE column. Virtual columns can be added as expressions if you know the schema.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about external table formats and performance are correct?",
    options: [
      {
        value: "A",
        label: "External tables support every COPY INTO file format, including XML",
      },
      {
        value: "B",
        label: "External tables can access data stored in any format that COPY INTO supports, except XML",
      },
      {
        value: "C",
        label: "For optimal query performance when you work with Parquet files, official documentation tells you to consider Apache Iceberg tables",
      },
      {
        value: "D",
        label: "External tables are always faster than native Snowflake tables because the data never uses a warehouse",
      },
    ],
    correct: ["B", "C"],
    explanation:
      "Official documentation states that external tables can access data in any format that COPY INTO supports, except XML, that querying an external table might be slower than querying native tables, that a materialized view can improve performance, and that for Parquet you should consider Iceberg tables.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "You create an external table with PARTITION_TYPE = USER_SPECIFIED and then try to turn on automatic refresh. Official documentation states that:",
    options: [
      { value: "A", label: "Automatic refresh works the same as for expression-based partitions" },
      { value: "B", label: "Snowflake converts the table to Iceberg automatically" },
      { value: "C", label: "USER_SPECIFIED partitions are added automatically from METADATA$FILENAME" },
      { value: "D", label: "Automatically refreshing an external table with user-defined partitions is not supported, and attempting a manual refresh of that type produces a user error" },
    ],
    correct: ["D"],
    explanation:
      "Official documentation states that automatically refreshing an external table with user-defined partitions is not supported, and that attempting to manually refresh this type of external table produces a user error. The method by which partitions are added cannot be changed after the external table is created.",
  },
  {
    id: "q6",
    kind: "tf",
    prompt:
      "True or false: Official documentation provides Fail-safe for Iceberg tables that use a customer-managed external volume.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official Iceberg documentation states that Snowflake does not provide Fail-safe for tables whose files are in customer-managed external storage, and that you are responsible for protection and recovery. Permanent Iceberg tables that use Snowflake storage (EXTERNAL_VOLUME = SNOWFLAKE_MANAGED) are protected by Fail-safe.",
  },
  {
    id: "q7",
    kind: "single",
    prompt:
      "Which official statement about Iceberg catalogs is correct?",
    options: [
      { value: "A", label: "An Iceberg table that uses an external catalog always has the same full Snowflake platform support as a Snowflake-managed Iceberg table, with no catalog integration" },
      { value: "B", label: "A Snowflake-managed Iceberg table, which uses Snowflake as the catalog, provides full Snowflake platform support with read and write access" },
      { value: "C", label: "Snowflake cannot be used as an Iceberg catalog" },
      { value: "D", label: "External catalogs are supported only for CSV files" },
    ],
    correct: ["B"],
    explanation:
      "Official documentation states that an Iceberg table that uses Snowflake as the catalog provides full Snowflake platform support with read and write access. A table that uses an external catalog has limited platform support and uses a catalog integration so Snowflake can retrieve the Iceberg metadata and schema. Snowflake supports Iceberg tables that use Parquet.",
  },
  {
    id: "q8",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about Iceberg storage are correct?",
    options: [
      {
        value: "A",
        label: "With EXTERNAL_VOLUME = SNOWFLAKE_MANAGED, Snowflake stores and manages the files and bills you for that storage",
      },
      {
        value: "B",
        label: "A customer-managed external volume is billed by Snowflake as table storage, and Fail-safe is always included",
      },
      {
        value: "C",
        label: "You access the cloud storage locations in an external volume by using a storage integration",
      },
      {
        value: "D",
        label: "An external volume is a named, account-level object that Snowflake uses to connect to customer-managed cloud storage",
      },
    ],
    correct: ["A", "D"],
    explanation:
      "Official documentation describes two storage options: Snowflake-managed storage, which Snowflake bills, and an external volume for customer-managed storage, which is an account-level object. Official documentation also states that you cannot access the cloud storage locations in external volumes using a storage integration, and that the cloud provider bills you for customer-managed storage.",
  },
  {
    id: "q9",
    kind: "single",
    prompt:
      "Which file format does official documentation say Snowflake supports for Iceberg tables?",
    options: [
      { value: "A", label: "CSV, JSON, and XML" },
      { value: "B", label: "Avro and ORC only" },
      { value: "C", label: "Apache Parquet" },
      { value: "D", label: "Any format that COPY INTO supports, including XML" },
    ],
    correct: ["C"],
    explanation:
      "Official Iceberg documentation states that Snowflake supports Iceberg tables that use the Apache Parquet file format. That is a narrower set than the formats allowed for external tables, which are COPY INTO formats except XML.",
  },
  {
    id: "q10",
    kind: "tf",
    prompt:
      "True or false: Official documentation still supports TABLE_FORMAT = DELTA for an external table, but states that the feature will be deprecated in a future release and recommends considering an Iceberg table instead.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official external table documentation states that Delta Lake support is still available but will be deprecated in a future release, and that you should consider using an Apache Iceberg table instead.",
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

export default function Lesson44Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 4.4 Quiz: External Tables and Iceberg Tables"
      summary="Ten harder, certification-style questions on external tables, partitions, refresh, and Core-relevant Iceberg catalog and storage facts. Answers stay hidden until you submit."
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
            { title: "Lesson 4.4: External Tables and Iceberg Tables", site: "Course page", href: LESSON },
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
