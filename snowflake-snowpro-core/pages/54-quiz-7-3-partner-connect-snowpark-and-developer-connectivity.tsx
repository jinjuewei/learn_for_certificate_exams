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
  "53-lesson-7-3-partner-connect-snowpark-and-developer-connectivity.html";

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
      "When you start an Integrated SaaS trial from a Marketplace listing, official documentation says Snowflake creates which set of objects in your account?",
    options: [
      { value: "A", label: "Only a share and a reader account" },
      { value: "B", label: "Only a failover group" },
      { value: "C", label: "A materialized view and a search optimization path, named MV_<PROVIDER>" },
      { value: "D", label: "A database, warehouse, system user, and system role whose names use a PC_ prefix and the provider ID, for example PC_FIVETRAN_DB" },
    ],
    correct: ["D"],
    explanation:
      "Official trial-SaaS documentation states that Snowflake creates a database, warehouse, system user, and system role. Object names use a PC_ prefix followed by the provider ID in uppercase. The default warehouse size is X-Small. PUBLIC is granted to the new role, and the new role is granted to SYSADMIN.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that during an Integrated SaaS listing trial, using the trial warehouse is always free of Snowflake compute charges.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official documentation states that after the trial is active, querying data and using the warehouse incur standard Snowflake compute charges, but you are not charged for the listing during the trial period. Scheduled app features can also consume credits on PC_<PROVIDER>_WH.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "Official documentation currently provides Snowpark libraries for which languages?",
    options: [
      { value: "A", label: "SQL and JavaScript only" },
      { value: "B", label: "Java, Python, and Scala" },
      { value: "C", label: "PHP, Go, and Ruby only" },
      { value: "D", label: "COBOL and PL/I" },
    ],
    correct: ["B"],
    explanation:
      "Official Snowpark documentation states that Snowflake currently provides Snowpark libraries for three languages: Java, Python, and Scala. Those libraries let you process data in Snowflake without moving the data to the system where the application code runs.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about Snowpark DataFrames are correct?",
    options: [
      {
        value: "A",
        label: "The data is not retrieved when you construct the DataFrame object",
      },
      {
        value: "B",
        label: "Snowpark operations are executed lazily on the server until you perform an action such as collect",
      },
      {
        value: "C",
        label: "Constructing a DataFrame immediately exports the entire table to the client Spark cluster",
      },
      {
        value: "D",
        label: "Official documentation requires a separate compute cluster outside Snowflake for every Snowpark job",
      },
    ],
    correct: ["A", "B"],
    explanation:
      "Official Snowpark documentation states that operations are executed lazily on the server, that data is not retrieved when you construct the DataFrame, and that an action such as collect evaluates the DataFrame and sends the corresponding SQL to Snowflake. Computations run in Snowflake; a separate external cluster is not required.",
  },
  {
    id: "q5",
    kind: "tf",
    prompt:
      "True or false: Official documentation describes the Snowflake SQL API as a REST API that can submit SQL statements for execution, check statement status, and cancel statement execution.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "That is the official description. Beginning with Snowflake version 6.3, the resource is /api/v2/statements/, with statementHandle and statementHandle/cancel endpoints for status and cancel. Official documentation also says the API can execute standard queries and most DDL and DML statements.",
  },
  {
    id: "q6",
    kind: "single",
    prompt:
      "Official SQL API documentation tells you to authenticate with:",
    options: [
      { value: "A", label: "A reader-account password only, because the SQL API cannot use key-pair authentication" },
      { value: "B", label: "Fail-safe recovery credentials" },
      { value: "C", label: "OAuth or key-pair authentication" },
      { value: "D", label: "Unencrypted HTTP basic authentication only, with no other documented method" },
    ],
    correct: ["C"],
    explanation:
      "Official SQL API authentication documentation tells you to use OAuth or key-pair authentication with the Snowflake server. You can also call the API over private connectivity by substituting privatelink-account-url from SYSTEM$GET_PRIVATELINK_CONFIG.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about Snowflake Notebooks are correct?",
    options: [
      {
        value: "A",
        label: "Notebooks support Markdown cells only, and official documentation does not allow SQL or Python cells",
      },
      {
        value: "B",
        label: "When you choose Container Runtime, SQL and Snowpark queries no longer use a warehouse",
      },
      {
        value: "C",
        label: "Notebooks offer Warehouse Runtime and Container Runtime, and for both runtimes SQL and Snowpark queries are always executed on the warehouse",
      },
      {
        value: "D",
        label: "In a notebook, you can get the preconfigured Snowpark session with get_active_session()",
      },
    ],
    correct: ["C", "D"],
    explanation:
      "Official Notebooks documentation describes an interactive environment for Python, SQL, and Markdown, with Warehouse Runtime and Container Runtime. For both runtimes, SQL and Snowpark queries always execute on the warehouse. Snowpark Python is preinstalled, and official examples use get_active_session() from snowflake.snowpark.context.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "An account administrator wants to remove an Integrated SaaS trial connection and the objects Snowflake created for it. Official documentation points to:",
    options: [
      { value: "A", label: "SELECT SYSTEM$REMOVE_ETL_INTEGRATION('<partner_id>');" },
      { value: "B", label: "UNDROP SHARE of the provider account" },
      { value: "C", label: "ALTER ACCOUNT SET FAILSAFE = 0" },
      { value: "D", label: "DROP ORGANIZATION" },
    ],
    correct: ["A"],
    explanation:
      "Official documentation tells an account administrator to run SELECT SYSTEM$REMOVE_ETL_INTEGRATION('<partner_id>');. That command drops the database, warehouse, system user, and role created for the trial. It does not remove the Marketplace trial record, so you cannot start a new trial of the same listing on that account.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that Streamlit in Snowflake stores app source code and environment configuration in a Snowflake object and uses role-based access control to manage access to the app.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official Streamlit in Snowflake documentation states that Snowflake manages the underlying compute and storage, stores source code and environment configuration in a Snowflake object, and uses RBAC to manage access. You can choose a warehouse or a container runtime.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "Which official requirement applies before you can start an Integrated SaaS trial from a listing?",
    options: [
      { value: "A", label: "The account must already have Fail-safe disabled" },
      { value: "B", label: "You must use ACCOUNTADMIN, or a custom role with the privileges to create the listed objects, and you must have a verified email address in Snowflake" },
      { value: "C", label: "You must be signed in with the PUBLIC role only" },
      { value: "D", label: "You must first create a reader account for the provider" },
    ],
    correct: ["B"],
    explanation:
      "Official documentation requires ACCOUNTADMIN or a custom role with privileges to create the objects listed in the trial dialog, and a verified email address in Snowflake. The PUBLIC role is granted to the new trial role; it is not the role you use to start the trial.",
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

export default function Lesson73Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 7.3 Quiz: Partner Connect, Snowpark, and Developer Connectivity"
      summary="Ten harder, certification-style questions on Integrated SaaS trials, Snowpark, the SQL API, Notebooks, and Streamlit in Snowflake. Answers stay hidden until you submit."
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
            { title: "Lesson 7.3: Partner Connect, Snowpark, and Developer Connectivity", site: "Course page", href: LESSON },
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
