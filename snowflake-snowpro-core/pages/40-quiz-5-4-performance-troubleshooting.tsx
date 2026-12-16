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
  "39-lesson-5-4-performance-troubleshooting.html";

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
      "A query is slow, warehouse running load is low, and there is no queuing. Official load-monitoring guidance points you toward which action?",
    options: [
      { value: "A", label: "Convert the warehouse to Economy scaling so clusters stay fully loaded" },
      { value: "B", label: "Decrease MIN_CLUSTER_COUNT immediately, because low load always means too many clusters" },
      { value: "C", label: "Ignore warehouse size and enable Fail-safe on the table" },
      { value: "D", label: "Resize the warehouse to provide more compute resources, then restart the query once the new resources are fully provisioned" },
    ],
    correct: ["D"],
    explanation:
      "Official monitoring guidance says that if running query load is low and performance is still slow, you could resize the warehouse, and that you would need to restart the query once the new resources were fully provisioned. High load or queuing is the official case for adding a warehouse or more clusters. Economy scaling can increase queuing, which is the opposite problem.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that remote spilling to cloud-provider storage results in even worse performance than spilling to local disk.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official warehouse-memory documentation says performance degrades drastically when a warehouse runs out of memory and spills to local disk, and that if the query requires even more memory it spills onto remote cloud-provider storage, which results in even worse performance.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "Many modest queries wait to start, and the warehouse activity chart shows Queued load from overload, not provisioning. Which official response is the best first match?",
    options: [
      { value: "A", label: "Increase warehouse size only, because official documentation says scale-up is the remedy for all queues" },
      { value: "B", label: "Create additional warehouses and distribute queries, or use a multi-cluster warehouse and increase the maximum number of clusters" },
      { value: "C", label: "Drop the warehouse cache by suspending immediately, then resume" },
      { value: "D", label: "Set DATA_RETENTION_TIME_IN_DAYS = 0 to reduce queuing" },
    ],
    correct: ["B"],
    explanation:
      "Official reducing-queues documentation recommends additional warehouses for a regular warehouse, converting to multi-cluster so the warehouse can provision additional compute when demand spikes, or increasing the maximum number of clusters if you already use multi-cluster. Queuing from overload is a concurrency problem; resizing one cluster is not the official first remedy for that pattern.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official remedies does Snowflake recommend when a query spills to storage?",
    options: [
      {
        value: "A",
        label: "Use a larger warehouse, which increases available memory and local storage space",
      },
      {
        value: "B",
        label: "Enable Fail-safe on the warehouse, which official documentation describes as extra query memory",
      },
      {
        value: "C",
        label: "Set USE_CACHED_RESULT = FALSE, which official documentation lists as the primary anti-spilling setting",
      },
      {
        value: "D",
        label: "Process the data in smaller batches",
      },
    ],
    correct: ["A", "D"],
    explanation:
      "Official memory documentation recommends using a larger warehouse or processing data in smaller batches, and using the Query Profile to see which operator nodes spilled. Fail-safe is a data-recovery period, not extra warehouse memory. USE_CACHED_RESULT controls persisted query results, not spilling.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "In official warehouse load monitoring, what does Blocked load mean?",
    options: [
      { value: "A", label: "Queries waiting because the warehouse is overloaded" },
      { value: "B", label: "Queries waiting while a resumed warehouse provisions compute resources" },
      { value: "C", label: "Queries that were blocked during the interval due to a transaction lock" },
      { value: "D", label: "Queries that spilled to remote storage" },
    ],
    correct: ["C"],
    explanation:
      "Official load-monitoring documentation defines Blocked as queries blocked during the interval due to a transaction lock. Queued is waiting because of warehouse overload. Queued (Provisioning) is waiting while the warehouse provisions compute, typically after a resume. Spilling is a memory statistic, not a load-category label.",
  },
  {
    id: "q6",
    kind: "tf",
    prompt:
      "True or false: Official documentation says the Economy scaling policy favors starting additional clusters immediately, so it never causes queries to queue.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official reducing-queues documentation states that the Economy scaling policy favors conserving credits over cluster elasticity by keeping running clusters fully loaded rather than starting additional clusters. That might result in queries being queued and taking longer to complete.",
  },
  {
    id: "q7",
    kind: "single",
    prompt:
      "A warehouse is running and consuming credits, but total query load is less than 1 for substantial periods. Which official options match this pattern?",
    options: [
      { value: "A", label: "Consider decreasing warehouse size, or, for a multi-cluster warehouse, decreasing MIN_CLUSTER_COUNT" },
      { value: "B", label: "Always raise the maximum cluster count, because low load means you need more clusters" },
      { value: "C", label: "Enable search optimization on the warehouse" },
      { value: "D", label: "Turn off auto-suspend so the warehouse can rebuild Fail-safe" },
    ],
    correct: ["A"],
    explanation:
      "Official load-monitoring documentation treats this pattern as inefficient warehouse use. It suggests decreasing warehouse size, noting that this generally increases execution time, or decreasing MIN_CLUSTER_COUNT for a multi-cluster warehouse. Search optimization is a table feature, not a warehouse setting.",
  },
  {
    id: "q8",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about troubleshooting are correct?",
    options: [
      {
        value: "A",
        label: "Queued (Provisioning) and Queued (overload) are the same official category and have the same remedy",
      },
      {
        value: "B",
        label: "When QAS is enabled, a small nonzero bytes_spilled_to_remote_storage value can appear even if QAS was not used for that query",
      },
      {
        value: "C",
        label: "If running load is high or there is queuing, consider a separate warehouse or additional multi-cluster capacity rather than only resizing",
      },
      {
        value: "D",
        label: "Every slow query should first be fixed by adding a clustering key, according to official troubleshooting docs",
      },
    ],
    correct: ["B", "C"],
    explanation:
      "Official QAS documentation warns about a small remote-spill figure when QAS is enabled. Official load monitoring says high running load or queuing points to moving work or adding clusters, while low load plus a slow query points to resizing. Provisioning queues and overload queues are different official categories. Clustering is one storage-side option, not the required first fix for every slow query.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: Official documentation recommends using the Query Profile to identify which operation nodes are causing data to spill to storage.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official warehouse-memory documentation states that you can use the Query Profile to identify which operation nodes are causing data to spill to storage. GET_QUERY_OPERATOR_STATS exposes the same operator statistics in SQL for a completed query.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "Which official view helps you find warehouses that had queued load over a recent period?",
    options: [
      { value: "A", label: "INFORMATION_SCHEMA.VIEWS, which official documentation uses to list warehouse queues" },
      { value: "B", label: "ACCOUNT_USAGE.TABLES, filtered on queued_load" },
      { value: "C", label: "SHOW MATERIALIZED VIEWS HISTORY" },
      { value: "D", label: "ACCOUNT_USAGE.WAREHOUSE_LOAD_HISTORY, using columns such as avg_running and avg_queued_load" },
    ],
    correct: ["D"],
    explanation:
      "Official reducing-queues and WAREHOUSE_LOAD_HISTORY documentation query avg_running and avg_queued_load, and they use a HAVING filter on summed queued load to list warehouses that queued. The other objects are not official warehouse-queue sources.",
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

export default function Lesson54Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 5.4 Quiz: Performance Troubleshooting"
      summary="Ten harder, certification-style questions on spilling, queuing, warehouse load, and scale-up versus scale-out. Answers stay hidden until you submit."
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
            { title: "Lesson 5.4: Performance Troubleshooting", site: "Course page", href: LESSON },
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
