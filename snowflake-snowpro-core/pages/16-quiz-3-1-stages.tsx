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
  "15-lesson-3-1-stages.html";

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
      "A data engineer wants to upload a local CSV file into a named external stage that points to Amazon S3. Which official statement about PUT is correct?",
    options: [
      { value: "A", label: "PUT does not support external stages; files must be placed in the bucket with cloud-provider tools" },
      { value: "B", label: "PUT uploads the file to the external stage if the role has WRITE on the stage" },
      { value: "C", label: "PUT works for external stages only when AUTO_COMPRESS is set to FALSE" },
      { value: "D", label: "PUT is allowed for S3 external stages but not for Google Cloud Storage or Azure" },
    ],
    correct: ["A"],
    explanation:
      "Official documentation states that you upload files to internal stages from a local file system with PUT, and that PUT does not support external stages. For external stages, you stage files with the tools provided by the cloud storage service, then load with COPY INTO or Snowpipe.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: A table stage has no grantable privileges of its own; listing or staging files on it requires the OWNERSHIP privilege on the table.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official data-loading documentation states that a table stage is not a separate database object, has no grantable privileges of its own, and that you must have the OWNERSHIP privilege on the table to stage files to the table stage, list the files, query them on the stage, or drop them.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "Files are sitting on the table stage @%SALES. Official documentation says those files are designed to be loaded into which tables?",
    options: [
      { value: "A", label: "Any table in the same schema" },
      { value: "B", label: "Any table in the account, because table stages are account-level objects" },
      { value: "C", label: "Only tables that have a future grant of SELECT on the stage" },
      { value: "D", label: "Only the SALES table, because a table stage is tied to a single table" },
    ],
    correct: ["D"],
    explanation:
      "Official documentation states that a table stage is available for each table and is designed to store files that are staged and managed by one or more users but only loaded into a single table. It is an implicit stage tied to that table, not an account-level object.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official privilege statements about named stages are correct?",
    options: [
      {
        value: "A",
        label: "USAGE on an internal named stage is the only privilege required; READ and WRITE are used only on tables",
      },
      {
        value: "B",
        label: "For a named internal stage, grant READ to load files from the stage and WRITE to upload or remove files, for example with PUT",
      },
      {
        value: "C",
        label: "A table stage is granted to a role with GRANT READ ON STAGE @%T1",
      },
      {
        value: "D",
        label: "For a named external stage, grant USAGE, which includes the ability to read and write files on the stage",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official access-control documentation distinguishes internal and external named stages: grant READ to load from an internal stage and WRITE to write files such as with PUT; grant USAGE on an external stage, and that privilege includes read and write. Table stages have no grantable privileges.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "A team needs a stage that several users can write to, that can be granted with access-control privileges, and that can feed more than one table. Which official stage type fits?",
    options: [
      { value: "A", label: "A named stage, which is a database object you create with CREATE STAGE" },
      { value: "B", label: "A user stage, because @~ is already shared with every user in the account" },
      { value: "C", label: "A table stage, because it can be granted READ to multiple roles" },
      { value: "D", label: "Only an external stage can be granted; named internal stages cannot" },
    ],
    correct: ["A"],
    explanation:
      "Official documentation describes a named stage, internal or external, as a database object created in a schema. Because it is a database object, the ability to create, modify, use, or drop it can be controlled with privileges, and a named internal stage can store files loaded into one or more tables. User stages are personal. Table stages have no grantable privileges and load into a single table.",
  },
  {
    id: "q6",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about external stages are correct?",
    options: [
      {
        value: "A",
        label: "Loading from Amazon S3, Google Cloud Storage, or Microsoft Azure is supported regardless of the cloud platform that hosts the Snowflake account",
      },
      {
        value: "B",
        label: "An external stage can only be created in the same cloud and region as the Snowflake account",
      },
      {
        value: "C",
        label: "You cannot access data held in archival cloud storage classes that require restoration before retrieval, such as Amazon S3 Glacier Flexible Retrieval or Azure Archive Storage",
      },
      {
        value: "D",
        label: "PUT is the required command for placing files in an external stage",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Official data-loading documentation supports external stages on Amazon S3, Google Cloud Storage, and Microsoft Azure regardless of the cloud that hosts the Snowflake account, and states that archival classes that require restoration cannot be accessed. PUT does not support external stages.",
  },
  {
    id: "q7",
    kind: "tf",
    prompt:
      "True or false: A user stage cannot be altered or dropped.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official documentation states that a user stage is allocated to each user, is designed for files staged and managed by a single user, and cannot be altered or dropped. To share staged files among users, create a named stage and grant privileges on that object.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "Why does official documentation recommend a storage integration when you create an external stage?",
    options: [
      {
        value: "A",
        label: "A storage integration replaces COPY INTO and loads files automatically without a warehouse",
      },
      {
        value: "B",
        label: "It is required before you can use a user stage or a table stage",
      },
      {
        value: "C",
        label: "It stores a trust relationship with the cloud provider so the stage does not have to embed cloud credentials",
      },
      {
        value: "D",
        label: "It waives all data-transfer charges when the bucket is in another region",
      },
    ],
    correct: ["C"],
    explanation:
      "A storage integration is an official account-level object that stores a trust relationship with the cloud provider so stages can reference that integration instead of embedding secrets. It does not replace COPY or Snowpipe, is not used with user or table stages, and does not waive transfer charges.",
  },
  {
    id: "q9",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about staged files and stage commands are correct?",
    options: [
      {
        value: "A",
        label: "REMOVE is only valid on external stages; internal staged files disappear automatically after 60 seconds",
      },
      {
        value: "B",
        label: "Files staged for bulk loading or unloading incur storage costs based on the size of the files",
      },
      {
        value: "C",
        label: "LIST can list files in an internal or an external stage",
      },
      {
        value: "D",
        label: "A user stage can be dropped with DROP STAGE @~",
      },
    ],
    correct: ["B", "C"],
    explanation:
      "Official storage-cost documentation includes files staged for bulk loading or unloading. LIST works on internal and external stages. REMOVE is used to delete staged files; they do not vanish after 60 seconds. User stages cannot be altered or dropped.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "Which official statement about the GET command is correct?",
    options: [
      { value: "A", label: "GET downloads files from either an internal stage or an external stage to a local file system" },
      { value: "B", label: "GET is the only supported way to place files in an Amazon S3 external stage" },
      { value: "C", label: "GET loads staged files directly into a table without COPY INTO" },
      { value: "D", label: "GET downloads files from an internal stage to a local directory" },
    ],
    correct: ["D"],
    explanation:
      "Official GET documentation is for downloading files from an internal stage to a local directory. External files are managed with cloud-provider tools or other documented file operations, not with GET in the same way as internal stages. GET does not load rows into a table; COPY INTO does that.",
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

export default function Lesson31Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 3.1 Quiz: Stages"
      summary="Ten harder, certification-style questions on internal and external stages, PUT and GET, table-stage limits, and stage privileges. Answers stay hidden until you submit."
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
            { title: "Lesson 3.1: Stages", site: "Course page", href: LESSON },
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
