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
  "35-lesson-5-2-caching-pruning-and-clustering.html";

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
      "Official documentation states that persisted query results expire after which period, and how far can reuse extend that period?",
    options: [
      { value: "A", label: "Results expire after 6 hours, and reuse can extend them indefinitely" },
      { value: "B", label: "Results expire after 31 days, and reuse can extend them to 90 days" },
      { value: "C", label: "Results expire after 24 hours; each reuse resets the 24-hour period, up to a maximum of 31 days from the first execution" },
      { value: "D", label: "Results expire when the warehouse is suspended, and they cannot be reused after resume" },
    ],
    correct: ["C"],
    explanation:
      "Official persisted-results documentation states that the cache expires after 24 hours, that each reuse resets the 24-hour retention period, and that the maximum is 31 days from the date and time the query was first executed. The 6-hour figure is the security token for large results (greater than 100 KB), not the cache lifetime. Suspending a warehouse drops the warehouse table-data cache, not persisted results.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: Official documentation requires you to define a clustering key before Snowflake can prune micro-partitions.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official micro-partition documentation states that as data is inserted or loaded, clustering metadata is collected and recorded for each micro-partition, and Snowflake uses that information to skip unnecessary scans. An explicit clustering key is not required for pruning.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "A warehouse is suspended and later resumed. What happens to the official caches?",
    options: [
      { value: "A", label: "The warehouse table-data cache is dropped on suspend; persisted query results are not described as depending on the warehouse remaining started" },
      { value: "B", label: "Both the warehouse cache and persisted query results are purged immediately on suspend" },
      { value: "C", label: "The warehouse cache survives suspend, but persisted query results are deleted" },
      { value: "D", label: "Neither cache is affected, because both live only in Cloud Services" },
    ],
    correct: ["A"],
    explanation:
      "Official warehouse documentation states that the table-data cache is dropped when the warehouse is suspended, which can slow some queries after resume until the cache is rebuilt. Persisted query results are a Cloud Services feature with a 24-hour lifetime and are not described as being dropped by warehouse suspend.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official conditions can prevent 100 percent reuse of persisted query results?",
    options: [
      {
        value: "A",
        label: "The second query uses the same SQL text but a different warehouse of the same size",
      },
      {
        value: "B",
        label: "The second query changes only a table alias or keyword capitalization, so it is not an exact syntax match",
      },
      {
        value: "C",
        label: "The first query scanned a table that has an explicit clustering key",
      },
      {
        value: "D",
        label: "The query calls RANDOM() or UUID_STRING(), or it selects from a hybrid table",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official documentation requires an exact syntax match, including case and aliases, and states that non-reusable functions such as UUID_STRING, RANDOM, and RANDSTR, external functions, and queries that select from hybrid tables prevent reuse. Changing warehouses is not listed as a blocker, and a clustering key on a source table is not an official reason to skip the result cache.",
  },
  {
    id: "q5",
    kind: "tf",
    prompt:
      "True or false: Official documentation defines clustering depth as the average depth of overlapping micro-partitions for specified columns, where a smaller average depth means the table is better clustered on those columns.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "That is the official definition. Clustering depth is not a yes-or-no clustered flag. A depth of 1 means the micro-partitions do not overlap for the specified columns. Official documentation also says query performance is ultimately the best indicator of how well-clustered a table is.",
  },
  {
    id: "q6",
    kind: "single",
    prompt:
      "Which statement about pruning is officially correct?",
    options: [
      { value: "A", label: "Every filter predicate, including those with subqueries, can prune micro-partitions" },
      { value: "B", label: "Pruning happens only after you run ALTER TABLE ... CLUSTER BY" },
      { value: "C", label: "When partitions_scanned equals partitions_total, the scan was fully pruned" },
      { value: "D", label: "Snowflake does not prune micro-partitions based on a predicate with a subquery, even if the subquery results in a constant" },
    ],
    correct: ["D"],
    explanation:
      "Official micro-partition documentation states that not all predicate expressions can be used to prune, and that Snowflake does not prune based on a predicate with a subquery, even if the subquery results in a constant. Pruning does not require a clustering key. If partitions_scanned equals partitions_total, pruning did not reduce the scan.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt: "Which two official auto-suspend recommendations relate to the warehouse cache?",
    options: [
      {
        value: "A",
        label: "For query warehouses such as BI and SELECT workloads, set auto-suspend to at least 10 minutes to keep the cache for users",
      },
      {
        value: "B",
        label: "Never suspend a warehouse, because persisted query results are lost on suspend",
      },
      {
        value: "C",
        label: "For tasks, Snowflake recommends immediate suspension; for DevOps, DataOps, and Data Science use cases, approximately 5 minutes",
      },
      {
        value: "D",
        label: "Set auto-suspend to 24 hours so that it matches the persisted-result lifetime",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Official warehouse-cache documentation recommends immediate suspension for tasks; approximately 5 minutes for DevOps, DataOps, and Data Science workloads; and at least 10 minutes for query warehouses such as BI and SELECT, to maintain the cache. Persisted query results are not described as being dropped by warehouse suspend.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "In the Query Profile, what does percentage_scanned_from_cache officially measure?",
    options: [
      { value: "A", label: "The share of the query answered from the 24-hour Cloud Services result cache" },
      { value: "B", label: "An I/O statistic for data scanned from the warehouse local disk cache" },
      { value: "C", label: "The clustering depth of the scanned table" },
      { value: "D", label: "The percentage of micro-partitions that were pruned" },
    ],
    correct: ["B"],
    explanation:
      "Official operator statistics treat percentage_scanned_from_cache as an I/O measure of data scanned from the warehouse local disk cache. A result-cache hit typically bypasses warehouse execution entirely. Pruning is visible as partitions_scanned versus partitions_total.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: Official documentation lets you override result reuse at the account, user, and session level with the USE_CACHED_RESULT parameter.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official persisted-results documentation states that result reuse is enabled by default and can be overridden at the account, user, and session level using the USE_CACHED_RESULT session parameter. That is the official way to force re-execution during benchmarks.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "Which official statement about clustering keys is correct?",
    options: [
      { value: "A", label: "Every table should have a clustering key, because defining one has no credit cost" },
      { value: "B", label: "A table can have many independent clustering keys at the same time, one per frequently filtered column" },
      { value: "C", label: "Clustering depth of 8 or higher is the official definition of a perfectly clustered table" },
      { value: "D", label: "Clustering keys are not intended for all tables; initial clustering and automatic maintenance consume credits, and a table can be clustered on a single key that may include one or more columns or expressions" },
    ],
    correct: ["D"],
    explanation:
      "Official clustering-key documentation states that clustering keys are not intended for all tables because of the costs of initially clustering the data and maintaining the clustering, and that a table can be clustered only on a single key, which can contain one or more columns or expressions. A smaller clustering depth, not a larger one, indicates better clustering. You cannot define multiple independent clustering keys on one table; a materialized view is the official option when you want a different clustering key on a subset of the data.",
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

export default function Lesson52Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 5.2 Quiz: Caching, Pruning, and Clustering"
      summary="Ten harder, certification-style questions on persisted query results, the warehouse cache, pruning, and clustering depth. Answers stay hidden until you submit."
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
            { title: "Lesson 5.2: Caching, Pruning, and Clustering", site: "Course page", href: LESSON },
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
