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
  "37-lesson-5-3-search-optimization-qas-and-materialized-views.html";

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
      "You want to speed up highly selective point-lookup queries on a large table. Official documentation recommends which Enterprise Edition feature that builds a persistent search access path?",
    options: [
      { value: "A", label: "The Query Acceleration Service, which is enabled on a warehouse and has no search access path" },
      { value: "B", label: "The search optimization service, enabled with ALTER TABLE ... ADD SEARCH OPTIMIZATION" },
      { value: "C", label: "Persisted query results, which require no Enterprise Edition and last at most 24 hours with no extension" },
      { value: "D", label: "Fail-safe, which official documentation describes as a user-facing index for point lookups" },
    ],
    correct: ["B"],
    explanation:
      "Official search optimization documentation describes a persistent search access path that tracks which values might be found in each micro-partition. You add it with ALTER TABLE ... ADD SEARCH OPTIMIZATION. QAS offloads work to shared compute and is enabled on a warehouse, not by building a search access path. Fail-safe is a recovery period, not an index.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that queries are not accelerated by search optimization until the search access path has been fully built, and that maintenance runs in the background without blocking operations on the table.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "That is official behavior. Building the path can take significant time. SHOW TABLES includes search_optimization_progress so you can confirm the table is fully optimized before measuring improvement. Queries that run while the path is still being updated still return correct results.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "Which official statement about Query Acceleration Service billing and scale factor is correct?",
    options: [
      { value: "A", label: "QAS credits are included in the warehouse rate, and the default scale factor is 0" },
      { value: "B", label: "QAS has a storage charge for a search access path, and the scale factor cannot be changed" },
      { value: "C", label: "QAS is billed only once per day, regardless of usage" },
      { value: "D", label: "QAS is billed by the second only when the service is in use, separately from warehouse usage; the default QUERY_ACCELERATION_MAX_SCALE_FACTOR is 8, and 0 removes the upper bound" },
    ],
    correct: ["D"],
    explanation:
      "Official QAS documentation states that the service is billed by the second, only when it is in use, and separately from warehouse usage. The default scale factor is 8. Setting the scale factor to 0 eliminates the upper bound. QAS does not have the search-access-path storage cost that search optimization has.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about how search optimization and QAS work together are correct?",
    options: [
      {
        value: "A",
        label: "Search optimization can first prune micro-partitions that are not needed for a query",
      },
      {
        value: "B",
        label: "You must disable search optimization before QAS can run, because the two services are mutually exclusive",
      },
      {
        value: "C",
        label: "For eligible queries, QAS can then offload portions of the remaining work to shared compute resources",
      },
      {
        value: "D",
        label: "Using both services always doubles query time, so official documentation recommends choosing only one",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Official optimizing-query-performance and QAS documentation state that the two services are complementary: search optimization can prune unneeded micro-partitions first, and then QAS can offload portions of the remaining work for eligible queries. Performance of queries accelerated by both varies with workload and available resources.",
  },
  {
    id: "q5",
    kind: "tf",
    prompt:
      "True or false: To benefit from a materialized view, official documentation requires that every query name the materialized view explicitly in the FROM clause.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official materialized-view documentation states that you do not need to specify the materialized view in a SQL statement for it to be used. The query optimizer can automatically rewrite queries against the base table or regular views to use the materialized view. When that happens, the view is listed in the EXPLAIN plan or Query Profile.",
  },
  {
    id: "q6",
    kind: "single",
    prompt:
      "Which official limitation applies when you create a materialized view?",
    options: [
      { value: "A", label: "The view can join any number of base tables, as long as each join is an inner join" },
      { value: "B", label: "The view definition may include CURRENT_TIMESTAMP, because maintenance will re-evaluate it on every query" },
      { value: "C", label: "A materialized view can query only a single table; joins, including self-joins, are not supported in the view definition" },
      { value: "D", label: "You must periodically run INSERT into the materialized view to keep it current" },
    ],
    correct: ["C"],
    explanation:
      "Official documentation states that a materialized view can query only a single table and that joins, including self-joins, are not supported. Functions used in the definition must be deterministic; CURRENT_TIME and CURRENT_TIMESTAMP are not permitted. Snowflake maintains the view automatically, and you cannot perform standard DML on the materialized view itself.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about materialized-view behavior are correct?",
    options: [
      {
        value: "A",
        label: "You can use Time Travel with an AT clause to query a materialized view as of a past timestamp",
      },
      {
        value: "B",
        label: "If a query runs before the materialized view is up to date, Snowflake either updates the view or uses up-to-date portions of the view and reads newer data from the base table",
      },
      {
        value: "C",
        label: "You can clone a materialized view with CREATE MATERIALIZED VIEW ... CLONE, but you cannot clone a schema that contains one",
      },
      {
        value: "D",
        label: "ALTER MATERIALIZED VIEW ... SUSPEND pauses maintenance and use; you cannot query the view until you RESUME it",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official documentation states that data accessed through materialized views is always current, using either a refresh or a combination of the view and the base table, and that SUSPEND pauses maintenance and use until RESUME. You cannot Time Travel query a materialized view. You cannot directly clone a materialized view, but cloning a schema or database that contains one includes the view.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "A colleague sees a small nonzero bytes_spilled_to_remote_storage value after QAS was enabled, even for a query that does not appear to have used the service. What is the official guidance?",
    options: [
      { value: "A", label: "When QAS is enabled, Snowflake writes a small amount of data to remote storage for each eligible query, even if QAS is not used for that query, so that value alone is not proof of a memory problem" },
      { value: "B", label: "Any remote-spill value means the warehouse is too small and must be resized immediately" },
      { value: "C", label: "The figure is a search-optimization storage charge and should be ignored only if a clustering key is defined" },
      { value: "D", label: "Official documentation says this value appears only when the result cache is disabled" },
    ],
    correct: ["A"],
    explanation:
      "Official QAS documentation includes this exact caution: when QAS is enabled, Snowflake writes a small amount of data to remote storage for each eligible query, even if QAS is not used for that query. Do not treat a nonzero bytes_spilled_to_remote_storage value by itself as evidence of spilling caused by insufficient memory.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: Official documentation lists search optimization, QAS, and materialized views as Enterprise Edition (or higher) features.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Each official topic states that the feature requires Enterprise Edition or higher. Clustering keys themselves are available more broadly, but these three Module 5.3 features are Enterprise Edition.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "Which official method helps you tell whether a completed query might benefit from QAS?",
    options: [
      { value: "A", label: "SYSTEM$CLUSTERING_DEPTH on the warehouse" },
      { value: "B", label: "UNDROP WAREHOUSE, which official documentation describes as a QAS estimate" },
      { value: "C", label: "SYSTEM$ESTIMATE_QUERY_ACCELERATION with the query ID, or the ACCOUNT_USAGE.QUERY_ACCELERATION_ELIGIBLE view" },
      { value: "D", label: "SHOW MATERIALIZED VIEWS, because QAS eligibility is stored as a materialized view" },
    ],
    correct: ["C"],
    explanation:
      "Official QAS documentation provides SYSTEM$ESTIMATE_QUERY_ACCELERATION for a previously executed query and the QUERY_ACCELERATION_ELIGIBLE Account Usage view for queries and warehouses that might benefit. The other objects and commands are not official QAS eligibility tools.",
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

export default function Lesson53Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 5.3 Quiz: Search Optimization, QAS, and Materialized Views"
      summary="Ten harder, certification-style questions on search optimization, Query Acceleration Service, and materialized views. Answers stay hidden until you submit."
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
            { title: "Lesson 5.3: Search Optimization, QAS, and Materialized Views", site: "Course page", href: LESSON },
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
