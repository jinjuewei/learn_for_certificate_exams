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
  "29-lesson-4-3-unstructured-data-and-directory-tables.html";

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
      "Official documentation describes a directory table as:",
    options: [
      { value: "A", label: "A standalone schema object that you grant SELECT on, like a regular table" },
      { value: "B", label: "An implicit object layered on a stage, not a separate database object, with no grantable privileges of its own" },
      { value: "C", label: "A view in ACCOUNT_USAGE that lists every file in the account" },
      { value: "D", label: "A pipe that loads unstructured files into a VARIANT column" },
    ],
    correct: ["B"],
    explanation:
      "Official directory table documentation states that a directory table is an implicit object layered on a stage, not a separate database object, and that it has no grantable privileges of its own. Access is controlled by privileges on the stage.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: After you run ALTER STAGE ... SET DIRECTORY = (ENABLE = TRUE), the directory table immediately lists every existing staged file with no further command.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official documentation states that after you create a stage with a directory table, you must execute ALTER STAGE ... REFRESH to refresh the metadata. If that first refresh is not completed successfully, querying the directory table can return no results until a notification event later refreshes it.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "How do you query the files cataloged by a directory table?",
    options: [
      { value: "A", label: "SELECT * FROM TABLE(STAGE_FILES('mystage'))" },
      { value: "B", label: "SELECT * FROM mystage" },
      { value: "C", label: "LIST DIRECTORY mystage" },
      { value: "D", label: "SELECT ... FROM DIRECTORY(@mystage)" },
    ],
    correct: ["D"],
    explanation:
      "Official documentation queries a directory table with SELECT ... FROM DIRECTORY(@stage_name). The output includes file metadata such as size, a last-modified timestamp, and a Snowflake file URL.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about directory table refresh billing and defaults are correct?",
    options: [
      {
        value: "A",
        label: "AUTO_REFRESH defaults to FALSE",
      },
      {
        value: "B",
        label: "Manual ALTER STAGE ... REFRESH charges appear in PIPE_USAGE_HISTORY",
      },
      {
        value: "C",
        label: "Automatic refresh is billed as warehouse credits for a named X-Small warehouse that you must size",
      },
      {
        value: "D",
        label: "Overhead for automatic refreshes appears as Snowpipe charges, because Snowpipe is used for the event notifications",
      },
    ],
    correct: ["A", "D"],
    explanation:
      "Official documentation states that AUTO_REFRESH defaults to FALSE, that automatic directory-table refresh overhead appears as Snowpipe charges because Snowpipe is used for event notifications, and that manual ALTER STAGE ... REFRESH is billed under the standard cloud services model and does not appear in PIPE_USAGE_HISTORY.",
  },
  {
    id: "q5",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that only the user who generates a scoped URL can use that URL to access the referenced file, and that the URL expires when the persisted query result period ends, currently 24 hours.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official unstructured-data documentation states that only the user who generates a scoped URL can use it, and that the URL expires when the persisted query result period ends, which is currently 24 hours. Scoped URLs are generated with BUILD_SCOPED_FILE_URL.",
  },
  {
    id: "q6",
    kind: "single",
    prompt:
      "What is the official default expiration for GET_PRESIGNED_URL?",
    options: [
      { value: "A", label: "60 seconds" },
      { value: "B", label: "24 hours, the same as a scoped URL" },
      { value: "C", label: "3,600 seconds, or 60 minutes" },
      { value: "D", label: "There is no expiration; pre-signed URLs are permanent" },
    ],
    correct: ["C"],
    explanation:
      "Official GET_PRESIGNED_URL documentation lists a default expiration of 3,600 seconds (60 minutes). The official maximum is 604,800 seconds (7 days), except that stages using AWS_ROLE and Microsoft Fabric OneLake stages have a maximum of 3,600 seconds. File URLs, not pre-signed URLs, are permanent.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about sharing file access URLs are correct?",
    options: [
      {
        value: "A",
        label: "Scoped URLs and pre-signed URLs can be used by data consumers through column values in a secure view",
      },
      {
        value: "B",
        label: "File URLs are the official recommended type for Secure Data Sharing, because they never expire and require no stage privilege",
      },
      {
        value: "C",
        label: "Official documentation states that unstructured files cannot be accessed by data consumers through file URL column values in a secure view",
      },
      {
        value: "D",
        label: "A pre-signed URL can be used only by the role that has OWNERSHIP on the stage",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Official documentation states that scoped and pre-signed URLs can be accessed by data consumers through secure views, and that file URLs cannot. A pre-signed URL can be used by anyone who has the URL, for the life of the token, without authenticating to Snowflake.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "You create an internal stage with default encryption and then generate a pre-signed URL. Official documentation warns that:",
    options: [
      { value: "A", label: "Internal stages cannot store unstructured files" },
      { value: "B", label: "Default encryption is SNOWFLAKE_SSE, so the URL always opens in a browser" },
      { value: "C", label: "You can ALTER the internal stage later to switch from client-side encryption to SNOWFLAKE_SSE" },
      { value: "D", label: "Files on an internal stage are client-side encrypted by default, and those files are unreadable using pre-signed, file, or scoped URLs" },
    ],
    correct: ["D"],
    explanation:
      "Official documentation states that staged files on an internal stage are client-side encrypted by default, that the encryption keys are owned by Snowflake, and that client-side encrypted files are unreadable by users and external tools using pre-signed, file, or scoped URLs. Consider SNOWFLAKE_SSE when you create the stage. You cannot change the encryption type after the stage is created.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: To query a directory table on an internal stage, official documentation requires the READ privilege on the stage.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official access-control documentation requires READ on an internal stage to retrieve file URLs with SELECT FROM DIRECTORY, and READ or USAGE on an external stage. Refreshing metadata requires WRITE on an internal stage, or WRITE or USAGE on an external stage.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "Which function generates a permanent Snowflake file URL to a staged file?",
    options: [
      { value: "A", label: "GET_PRESIGNED_URL" },
      { value: "B", label: "BUILD_STAGE_FILE_URL, or a query of the directory table that returns the file URL" },
      { value: "C", label: "BUILD_SCOPED_FILE_URL" },
      { value: "D", label: "SYSTEM$PIPE_STATUS" },
    ],
    correct: ["B"],
    explanation:
      "Official documentation generates a file URL by querying the directory table or by calling BUILD_STAGE_FILE_URL. File URLs are permanent and require sufficient stage privileges to use. GET_PRESIGNED_URL generates a temporary open HTTPS URL, and BUILD_SCOPED_FILE_URL generates a scoped URL that expires with the result cache.",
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

export default function Lesson43Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 4.3 Quiz: Unstructured Data and Directory Tables"
      summary="Ten harder, certification-style questions on directory tables, metadata refresh, and scoped, file, and pre-signed URLs. Answers stay hidden until you submit."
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
            { title: "Lesson 4.3: Unstructured Data and Directory Tables", site: "Course page", href: LESSON },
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
