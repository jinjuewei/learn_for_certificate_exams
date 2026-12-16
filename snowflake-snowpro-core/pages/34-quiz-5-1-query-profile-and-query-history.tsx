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
  "33-lesson-5-1-query-profile-and-query-history.html";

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
      "True or false: Official documentation describes the Query Profile as a post-execution view of how a query ran, whereas EXPLAIN compiles a plan without executing the query.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official documentation presents the Query Profile, and GET_QUERY_OPERATOR_STATS, as tools for a query that has already completed. EXPLAIN compiles a plan without running the query.",
  },
  {
    id: "q2",
    kind: "single",
    prompt:
      "You need query history from 90 days ago. Which official source covers that window?",
    options: [
      { value: "A", label: "The Snowsight Query History page, which official documentation limits to 14 days" },
      { value: "B", label: "INFORMATION_SCHEMA.QUERY_HISTORY(), which official documentation limits to the last 7 days" },
      { value: "C", label: "GET_QUERY_OPERATOR_STATS, which official documentation limits to completed queries from the past 14 days" },
      { value: "D", label: "ACCOUNT_USAGE.QUERY_HISTORY, which official documentation retains for 365 days, with latency of up to 45 minutes" },
    ],
    correct: ["D"],
    explanation:
      "Official windows are 14 days in Snowsight Query History, 7 days for the Information Schema QUERY_HISTORY functions, 14 days for GET_QUERY_OPERATOR_STATS, and 365 days for ACCOUNT_USAGE.QUERY_HISTORY, which has official latency of up to 45 minutes.",
  },
  {
    id: "q3",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about INFORMATION_SCHEMA.QUERY_HISTORY() are correct?",
    options: [
      {
        value: "A",
        label: "RESULT_LIMIT defaults to 100 and has a maximum of 10,000",
      },
      {
        value: "B",
        label: "The function retains 365 days of history, the same as ACCOUNT_USAGE.QUERY_HISTORY",
      },
      {
        value: "C",
        label: "The time range and RESULT_LIMIT arguments are applied first, and the WHERE clause is applied after that",
      },
      {
        value: "D",
        label: "A time range older than 7 days returns an empty result set and never an error",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Official QUERY_HISTORY function documentation states that RESULT_LIMIT defaults to 100, ranges from 1 to 10,000, and that the time range and RESULT_LIMIT are applied first, followed by the WHERE clause. The function is limited to the last 7 days, and a time range outside that window returns an error.",
  },
  {
    id: "q4",
    kind: "single",
    prompt:
      "GET_QUERY_OPERATOR_STATS requires which official conditions?",
    options: [
      { value: "A", label: "The query can still be running, and any role in the account can call the function" },
      { value: "B", label: "The query must have completed in the past 14 days, and you need OPERATE or MONITOR on the warehouse where the query ran" },
      { value: "C", label: "The query must be at least 45 minutes old, because the function reads only ACCOUNT_USAGE" },
      { value: "D", label: "You must be ACCOUNTADMIN, and the function works only for EXPLAIN plans" },
    ],
    correct: ["B"],
    explanation:
      "Official documentation states that GET_QUERY_OPERATOR_STATS returns statistics only for queries that have completed, that you can run it for any completed query executed in the past 14 days, and that you must have OPERATE or MONITOR privileges on the warehouse where you ran the query.",
  },
  {
    id: "q5",
    kind: "tf",
    prompt:
      "True or false: If partitions_scanned equals partitions_total on a TableScan operator, official pruning statistics show that the scan was fully pruned.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official operator statistics include partitions_scanned and partitions_total. When those values are equal, the operator scanned every partition and pruning did not reduce the scan.",
  },
  {
    id: "q6",
    kind: "single",
    prompt:
      "Official documentation describes spilling as:",
    options: [
      { value: "A", label: "A Cloud Services metadata-only operation that never uses warehouse memory" },
      { value: "B", label: "The same thing as the 24-hour result cache" },
      { value: "C", label: "Disk usage when intermediate results do not fit in memory, measured as bytes spilled to local storage and bytes spilled to remote storage" },
      { value: "D", label: "The automatic conversion of an external table into an Iceberg table" },
    ],
    correct: ["C"],
    explanation:
      "Official GET_QUERY_OPERATOR_STATS and warehouse-memory documentation describe spilling as disk usage for operations whose intermediate results do not fit in memory, with separate statistics for local and remote storage. Remote spilling is the more expensive official case.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about query analysis are correct?",
    options: [
      {
        value: "A",
        label: "percentage_scanned_from_cache is the 24-hour result cache owned by Cloud Services",
      },
      {
        value: "B",
        label: "percentage_scanned_from_cache is an I/O statistic for data scanned from the local disk cache",
      },
      {
        value: "C",
        label: "A join that outputs fewer rows than it received is the official definition of an exploding join",
      },
      {
        value: "D",
        label: "Official documentation uses a join that outputs more rows than it received as a sign of an exploding join, such as an unintended Cartesian product",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official operator I/O statistics include percentage_scanned_from_cache as the percentage of data scanned from the local disk cache, which is the warehouse cache, not the result cache. Official GET_QUERY_OPERATOR_STATS documentation identifies joins with more output rows than input rows as a possible exploding join.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "Official documentation about ACCOUNT_USAGE.QUERY_HISTORY latency and hybrid tables states that:",
    options: [
      { value: "A", label: "The view can have latency of up to 45 minutes, and you should not use it to benchmark hybrid table performance because short hybrid-table queries may be missing or sampled" },
      { value: "B", label: "The view is updated instantly and is the official tool for hybrid table P99 latency" },
      { value: "C", label: "The view retains only 7 days of history" },
      { value: "D", label: "The view can be queried only with the PUBLIC role" },
    ],
    correct: ["A"],
    explanation:
      "Official exploring-execution-times documentation lists up to 45 minutes of latency for ACCOUNT_USAGE.QUERY_HISTORY. Official QUERY_HISTORY view documentation warns you not to use the view to benchmark hybrid table performance, because short-running hybrid-table queries may not generate a record or may be sampled.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that the Snowsight Query History page lets you explore queries executed in your Snowflake account over the last 14 days.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official Snowsight Query History documentation states that the page lets you explore queries executed in the account over the last 14 days. That window is longer than the Information Schema functions and shorter than ACCOUNT_USAGE.QUERY_HISTORY.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "You ran a SELECT one minute ago and want operator-level pruning and spilling statistics now. Which official tool is designed for that?",
    options: [
      { value: "A", label: "ACCOUNT_USAGE.QUERY_HISTORY only, because it is always current within a few seconds" },
      { value: "B", label: "EXPLAIN, which executes the query again and writes spilling bytes into the plan" },
      { value: "C", label: "DIRECTORY(@stage), which returns Query Profile nodes" },
      { value: "D", label: "The Query Profile tab in Snowsight, or GET_QUERY_OPERATOR_STATS(LAST_QUERY_ID()) for the completed query" },
    ],
    correct: ["D"],
    explanation:
      "Official documentation says that if you want to check a query right after it runs, use Snowsight or the Information Schema history functions, and that GET_QUERY_OPERATOR_STATS provides the same operator statistics as the Query Profile tab for a completed query. ACCOUNT_USAGE is not immediate. EXPLAIN does not execute the query.",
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

export default function Lesson51Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 5.1 Quiz: Query Profile and Query History"
      summary="Ten harder, certification-style questions on Query History windows, RESULT_LIMIT, the Query Profile, pruning, and spilling. Answers stay hidden until you submit."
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
            { title: "Lesson 5.1: Query Profile and Query History", site: "Course page", href: LESSON },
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
