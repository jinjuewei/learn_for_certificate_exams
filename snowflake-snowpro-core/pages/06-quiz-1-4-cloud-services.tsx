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
  "05-lesson-1-4-cloud-services.html";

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
    kind: "multi",
    choose: 2,
    prompt: "Which two statements about the persisted query result cache are correct?",
    options: [
      {
        value: "A",
        label: "A query can reuse a result after you add a table alias, as long as the meaning of the SQL is unchanged",
      },
      {
        value: "B",
        label: "Cost documentation places request query caching in the cloud services layer, and results are not discarded when a warehouse suspends",
      },
      {
        value: "C",
        label: "Persisted results live in the warehouse-local cache and are lost whenever the warehouse auto-suspends",
      },
      {
        value: "D",
        label: "For SHOW result reuse, the executing role must match the role that generated the cached results",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official cost documentation says the cloud services layer handles request query caching. The result cache is not the warehouse-local cache and survives suspend. Reuse requires an exact text match; adding an alias inhibits 100% reuse. For SHOW statements, the role that reads the cache must match the role that created the result. For SELECT, the role must have the required table privileges.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: EXPLAIN does not require a running warehouse and does not consume warehouse compute credits, but compilation still consumes cloud services credits.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "EXPLAIN compiles the statement without executing it. Official documentation says it does not require a running warehouse and does not consume warehouse compute credits, and that compilation still consumes cloud services credits, just as other metadata operations do.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "A session has AUTO_RESUME = FALSE, and its warehouse is suspended. A user runs SHOW TABLES IN SCHEMA CORE_LEARN_DB.LAB. What is the expected result?",
    options: [
      { value: "A", label: "The command fails because every SQL statement needs a running warehouse" },
      { value: "B", label: "Snowflake bills a 60-second warehouse minimum to retrieve the metadata" },
      { value: "C", label: "The command succeeds only if the persisted result cache already holds this exact SHOW from the same warehouse" },
      { value: "D", label: "The command succeeds because SHOW is a metadata operation and does not require a running warehouse" },
    ],
    correct: ["D"],
    explanation:
      "Official SHOW documentation states that commands such as SHOW COLUMNS and SHOW OBJECTS do not require a running warehouse. Cost documentation describes SHOW commands as entirely metadata operations that consume only cloud services resources. Auto-resume being disabled matters for statements that need warehouse compute, not for this SHOW. There is no 60-second warehouse charge when the warehouse does not start.",
  },
  {
    id: "q4",
    kind: "single",
    prompt:
      "According to Snowflake's official architecture documentation, which responsibility belongs to a virtual warehouse rather than the cloud services layer?",
    options: [
      { value: "A", label: "Executing the query plan: scanning, joining, and aggregating table data" },
      { value: "B", label: "Authentication and access control" },
      { value: "C", label: "Query parsing and optimization" },
      { value: "D", label: "Metadata management, including the Information Schema" },
    ],
    correct: ["A"],
    explanation:
      "Official key-concepts documentation lists security and authentication, metadata management, and query parsing and optimization among the services in the cloud services layer. A virtual warehouse is the independent compute cluster that executes SQL and processes data. Cloud services plan and dispatch the request; the warehouse performs the data-processing work when execution is required.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "On one UTC day an account uses 100 virtual-warehouse credits and 20 cloud services credits, and no serverless compute. Under the documented daily adjustment, how many credits are billed for that day for these two categories combined?",
    options: [
      { value: "A", label: "100, because cloud services are never billed" },
      { value: "B", label: "120, because the 10% adjustment is applied only on the monthly invoice" },
      { value: "C", label: "110, because 10 cloud services credits exceed 10% of warehouse compute and are billed" },
      { value: "D", label: "102, because only 2% of warehouse compute is added as a flat fee" },
    ],
    correct: ["C"],
    explanation:
      "Cloud services are billed only for the daily amount that exceeds 10% of that day's warehouse compute. Ten percent of 100 is 10, so 10 of the 20 cloud services credits are adjusted and 10 are billed. Total billed credits are 110. Official documentation uses this same 100 / 20 / −10 / 110 example, and it states that the adjustment is calculated daily in UTC, not only at month end.",
  },
  {
    id: "q6",
    kind: "tf",
    prompt:
      "True or false: Resource monitor limits do not take into account the daily 10% cloud services adjustment, so unbilled cloud services credits still count toward the quota.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official resource monitor documentation states that monitor limits do not take into account the daily 10% adjustment for cloud services. Snowflake uses all credit consumption by the cloud services layer when deciding whether a limit has been reached, even if that consumption is never billed.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt: "Which two statements about the cloud services billing adjustment are correct?",
    options: [
      {
        value: "A",
        label: "The daily adjustment never exceeds the actual cloud services credits used that day",
      },
      {
        value: "B",
        label: "Serverless compute such as Snowpipe or Automatic Clustering counts toward the 10% warehouse baseline",
      },
      {
        value: "C",
        label: "QUERY_HISTORY.CREDITS_USED_CLOUD_SERVICES already subtracts the daily 10% adjustment",
      },
      {
        value: "D",
        label: "If cloud services use is 5 credits and warehouse compute is 80 credits, the entire 5 credits are adjusted and not billed",
      },
    ],
    correct: ["A", "D"],
    explanation:
      "Official rules: serverless compute does not factor into the 10% adjustment. The daily adjustment is the lesser of 10% of warehouse compute or actual cloud services used, so it never exceeds that day's cloud services usage. With 80 warehouse credits, 10% would be 8, but only 5 cloud services credits were used, so all 5 are adjusted and 80 credits are billed. QUERY_HISTORY and most usage views show consumed credits, not billed credits after the adjustment. Use METERING_DAILY_HISTORY for billed amounts.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "A data application runs thousands of metadata lookups per day. Which official cost comparison is correct?",
    options: [
      {
        value: "A",
        label: "ACCOUNT_USAGE queries consume only cloud services; INFORMATION_SCHEMA queries always start a warehouse",
      },
      { value: "B", label: "Neither type consumes credits of any kind" },
      {
        value: "C",
        label: "Both types are billed only as storage, because they read catalog tables",
      },
      {
        value: "D",
        label: "INFORMATION_SCHEMA queries consume only cloud services resources; ACCOUNT_USAGE queries use a virtual warehouse",
      },
    ],
    correct: ["D"],
    explanation:
      "Official cost-optimization documentation states that queries against Information Schema views consume only cloud services resources, and that high frequency can add up. It recommends considering ACCOUNT_USAGE as an alternative and states that querying ACCOUNT_USAGE uses a virtual warehouse rather than cloud services alone.",
  },
  {
    id: "q9",
    kind: "multi",
    choose: 2,
    prompt: "Which two patterns does official Snowflake cost guidance identify as drivers of cloud services usage?",
    options: [
      {
        value: "A",
        label: "Storage of compressed micro-partitions in cloud object storage",
      },
      {
        value: "B",
        label: "An idle running warehouse with no queries, which is billed only as cloud services",
      },
      {
        value: "C",
        label: "High-frequency SHOW commands issued by applications or third-party tools",
      },
      {
        value: "D",
        label: "High-frequency DDL operations and cloning, which are entirely metadata operations",
      },
    ],
    correct: ["C", "D"],
    explanation:
      "The official optimizing-cloud-services page lists high-frequency SHOW commands and high-frequency DDL and cloning as patterns that use cloud services compute. Storage of table data is a storage cost, not a cloud services pattern. An idle running warehouse consumes warehouse compute credits, not only cloud services credits.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "User A, with role ANALYST, runs SHOW SCHEMAS and the result is persisted. User B immediately runs the identical SHOW SCHEMAS text with role SYSADMIN, and the underlying objects have not changed. What does official result-reuse documentation require?",
    options: [
      {
        value: "A",
        label: "For SHOW queries, the role executing the query must match the role that generated the cached results",
      },
      {
        value: "B",
        label: "Reuse must occur, because SHOW results are shared with every role in the account",
      },
      {
        value: "C",
        label: "Reuse depends only on whether both users have the same default warehouse",
      },
      {
        value: "D",
        label: "SHOW results cannot be persisted at all",
      },
    ],
    correct: ["A"],
    explanation:
      "Official persisted-results documentation draws a distinction: for SELECT, the executing role must have the necessary privileges on the tables used in the cached query; for SHOW, the executing role must match the role that generated the cached results. Warehouse identity is not the reuse criterion. SHOW results can be persisted.",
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

export default function Lesson14Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 1.4 Quiz: Cloud Services"
      summary="Ten harder, certification-style questions on cloud services responsibilities, metadata operations, the result cache, and the daily 10% billing adjustment. Answers stay hidden until you submit."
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
            { title: "Lesson 1.4: Cloud Services", site: "Course page", href: LESSON },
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
