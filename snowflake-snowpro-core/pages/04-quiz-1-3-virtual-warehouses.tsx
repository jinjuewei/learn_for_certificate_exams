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

type Kind = "single" | "multi" | "tf";

type Option = {
  value: string;
  label: string;
};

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
      "A Medium Generation 1 standard warehouse (4 credits per hour) is suspended. Auto-resume starts it, a query runs for 25 seconds, and the warehouse then auto-suspends immediately. Using Gen1 rates and Snowflake's per-second billing with a 60-second minimum, how many credits are billed for this run, rounded to three decimal places?",
    options: [
      { value: "A", label: "0.028 credits (billed only for the 25 seconds)" },
      { value: "B", label: "0.067 credits (billed for the 60-second minimum)" },
      { value: "C", label: "0 credits (runs under one minute are not billed)" },
      { value: "D", label: "4.000 credits (a full hour is billed at start)" },
    ],
    correct: ["B"],
    explanation:
      "Snowflake bills virtual-warehouse compute per second, with a 60-second minimum each time the warehouse starts or resumes. A 25-second run is therefore billed as 60 seconds. At the Gen1 Medium rate of 4 credits per hour, that is 4 × 60 / 3600 = 0.0667 credits, which rounds to 0.067 in the same three-decimal convention used in Snowflake's warehouse billing tables. After the warehouse suspends, idle time is not billed, and there is no free window for sub-minute runs.",
  },
  {
    id: "q2",
    kind: "single",
    prompt:
      "A Large Generation 1 standard warehouse (8 credits per hour) starts, runs for 61 seconds, and is suspended. It is later resumed, runs for 40 seconds, and is suspended again. The warehouse is idle between the two runs. How many credits are billed in total, rounded to three decimal places?",
    options: [
      { value: "A", label: "0.224 credits (101 seconds at the hourly rate)" },
      { value: "B", label: "0.267 credits (two full 60-second periods only)" },
      { value: "C", label: "0.269 credits (121 billable seconds)" },
      { value: "D", label: "0.133 credits (a single 60-second minimum)" },
    ],
    correct: ["C"],
    explanation:
      "Each start or resume begins a new 60-second minimum; after that first minute of a continuous run, billing is per second. The first run lasts 61 seconds, so it bills 61 seconds. The second run lasts 40 seconds, so it bills another 60 seconds. Official documentation uses this 61-plus-under-60 pattern as 121 billable seconds (60 + 1 + 60). At 8 credits per hour, 8 × 121 / 3600 ≈ 0.269 credits. The idle gap between suspend and resume is not billed.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "One complex analytical query on a Medium warehouse runs for about eight minutes, with heavy joins and aggregations. Query History shows almost no queued overload time, and other users are not waiting. What is the first compute change to investigate?",
    options: [
      { value: "A", label: "Enable a multi-cluster warehouse in Auto-scale mode" },
      { value: "B", label: "Scale up by increasing the warehouse size" },
      { value: "C", label: "Set SCALING_POLICY to ECONOMY" },
      { value: "D", label: "Set AUTO_SUSPEND to 10 seconds" },
    ],
    correct: ["B"],
    explanation:
      "When a single statement is slow and concurrency is not the problem, the first compute change to consider is scaling up: a larger warehouse size gives that one cluster more CPU, memory, and parallelism. Multi-cluster scaling is intended to raise concurrent-query throughput, not to split one SQL statement across clusters for speed. Economy policy and a very short auto-suspend interval do not address the execution time of a heavy join.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two statements about multi-cluster warehouses are correct?",
    options: [
      {
        value: "A",
        label:
          "They are primarily a concurrency tool; starting another cluster does not usually make one query faster",
      },
      {
        value: "B",
        label:
          "MAX_CLUSTER_COUNT = 4 means four clusters are always running while the warehouse is active",
      },
      {
        value: "C",
        label: "SCALING_POLICY applies in Auto-scale mode, not in Maximized mode",
      },
      {
        value: "D",
        label: "Multi-cluster warehouses are available in every Snowflake edition, including Standard",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Multi-cluster warehouses, an Enterprise Edition (or higher) feature, add clusters so more queries can run at once. They are not a way to slice one statement across clusters for speed. In Auto-scale, MAX_CLUSTER_COUNT is a ceiling, not a guarantee that every cluster is running. Scaling policy only matters in Auto-scale; in Maximized mode, minimum and maximum are equal and greater than one, and all of those clusters start with the warehouse.",
  },
  {
    id: "q5",
    kind: "tf",
    prompt:
      "True or false: Setting MIN_CLUSTER_COUNT = 3 and MAX_CLUSTER_COUNT = 3 puts the warehouse in Maximized mode, so Snowflake starts all three clusters whenever the warehouse is running.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Maximized mode is enabled by setting the same minimum and maximum cluster count, and that value must be greater than 1. When the warehouse starts, Snowflake starts all of those clusters so the configured capacity is available the whole time the warehouse is running. That differs from Auto-scale, where the minimum and maximum differ and Snowflake adds or removes clusters as load changes.",
  },
  {
    id: "q6",
    kind: "single",
    prompt:
      "A cost-sensitive nightly batch warehouse runs in Auto-scale with MIN_CLUSTER_COUNT = 1 and MAX_CLUSTER_COUNT = 5. The team will accept some queuing if it saves credits. Which configuration matches that goal and Snowflake's documented behavior?",
    options: [
      {
        value: "A",
        label: "Standard scaling policy, which starts a cluster only after six minutes of queuing",
      },
      {
        value: "B",
        label:
          "Economy scaling policy, which starts another cluster only if Snowflake estimates at least six minutes of work for it",
      },
      {
        value: "C",
        label: "Economy scaling policy, which starts a cluster as soon as any query is queued",
      },
      {
        value: "D",
        label: "Maximized mode, because scaling policy is the only way to cap cluster count",
      },
    ],
    correct: ["B"],
    explanation:
      "SCALING_POLICY applies only in Auto-scale mode. Economy conserves credits by starting another cluster only when Snowflake estimates there is enough work to keep it busy for at least six minutes, which can mean more queuing. Standard favors starting additional clusters more readily when queries queue or when running clusters are estimated to lack capacity. Maximized is a mode (minimum equals maximum), not a scaling policy, and would keep five clusters running whenever the warehouse is up.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt:
      "A BI dashboard submits a query about every 45 seconds to a warehouse with AUTO_SUSPEND = 10 and AUTO_RESUME = TRUE. Why is this often a poor choice? Choose two.",
    options: [
      {
        value: "A",
        label:
          "Each resume restarts the 60-second billing minimum, so short suspends can cost more than staying up for the gap",
      },
      {
        value: "B",
        label:
          "Suspending drops the warehouse-local data cache, so similar follow-up queries may lose that performance benefit",
      },
      {
        value: "C",
        label: "The persisted query result cache is deleted whenever the warehouse suspends",
      },
      {
        value: "D",
        label: "Auto-resume does not work when AUTO_SUSPEND is set below 60 seconds",
      },
    ],
    correct: ["A", "B"],
    explanation:
      "With a query about every 45 seconds and a 10-second auto-suspend, the warehouse will typically suspend between requests and then auto-resume. Each resume starts a new 60-second billing minimum, which can cost more than leaving the warehouse running across a short gap. Suspension also drops the warehouse-local data cache. The persisted result cache is not tied to the warehouse lifecycle, and auto-resume does work with short auto-suspend intervals.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "An analyst runs a query, then a similar but not identical query (a different WHERE clause on the same table) is noticeably faster on the still-running warehouse. After the warehouse is suspended and resumed, that second query is slower again. Table data has not changed. What best explains the pattern?",
    options: [
      {
        value: "A",
        label: "The persisted query result cache was lost when the warehouse suspended",
      },
      {
        value: "B",
        label: "The warehouse-local data cache was dropped on suspend and was not restored on resume",
      },
      {
        value: "C",
        label: "Cloud services metadata used for pruning lives only on the warehouse and was cleared",
      },
      {
        value: "D",
        label: "Auto-resume always disables result reuse for 24 hours after a restart",
      },
    ],
    correct: ["B"],
    explanation:
      "The persisted result cache can be reused only when the new statement matches the previous one exactly (and other reuse conditions hold), so a similar but not identical query cannot use it. That follow-up can still benefit from table data cached on the running warehouse's local resources. That warehouse-local cache is dropped when the warehouse is suspended and is not restored on resume, which can make the same query slower after a restart. Metadata used by cloud services is not warehouse-local, and suspend does not wipe the persisted result cache.",
  },
  {
    id: "q9",
    kind: "single",
    prompt:
      "A query's total elapsed time is 40 seconds. QUERY_HISTORY shows EXECUTION_TIME of 3 seconds, QUEUED_OVERLOAD_TIME of 35 seconds, and QUEUED_PROVISIONING_TIME of 0. What should you investigate first?",
    options: [
      {
        value: "A",
        label: "Scale up and inspect the Query Profile; the SQL itself is the bottleneck",
      },
      {
        value: "B",
        label:
          "Concurrency: scale out, isolate workloads, or otherwise reduce simultaneous demand",
      },
      {
        value: "C",
        label: "Warehouse startup or resize delays, as shown by provisioning time",
      },
      {
        value: "D", label: "Transaction blocking from a concurrent DML statement" },
    ],
    correct: ["B"],
    explanation:
      "QUEUED_OVERLOAD_TIME is time spent waiting because the warehouse is already busy with its current query workload. Here most of the 40 seconds is overload queuing, while execution itself is only 3 seconds, so concurrency is the issue rather than a slow plan. First remedies include multi-cluster scaling (scaling out) or isolating heavy work onto another warehouse. QUEUED_PROVISIONING_TIME would indicate waits to create, resume, or resize compute, and that value is 0 here. Transaction blocking is a different metric, TRANSACTION_BLOCKED_TIME.",
  },
  {
    id: "q10",
    kind: "multi",
    choose: 2,
    prompt: "Which two statements about Snowflake cost controls and cost categories are correct?",
    options: [
      {
        value: "A",
        label:
          "Resource monitors can notify or suspend warehouses at credit thresholds, but they do not cap serverless features such as Snowpipe or Automatic Clustering",
      },
      {
        value: "B",
        label:
          "A resource monitor is a universal spending cap that also covers storage and all serverless compute",
      },
      {
        value: "C",
        label:
          "Cloud services compute is billed only for the daily portion that exceeds 10% of that day's virtual-warehouse compute, under the documented adjustment rules",
      },
      {
        value: "D",
        label:
          "SUSPEND and SUSPEND_IMMEDIATE are identical, because both cancel statements that are already running",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Resource monitors track credit use by warehouses (and the cloud-services credits that support those warehouses) and can notify, suspend after running statements finish, or suspend immediately. They are not a cap on storage, serverless features such as Snowpipe or Automatic Clustering, or AI services. Separately, cloud-services compute is charged only for the daily amount that exceeds 10% of that day's virtual-warehouse compute, with the adjustment calculated daily. SUSPEND waits for running statements to finish; SUSPEND_IMMEDIATE cancels them.",
  },
];

function kindCaption(question: Question): string {
  if (question.kind === "multi") {
    return `Choose ${question.choose ?? 2}`;
  }
  if (question.kind === "tf") {
    return "True or false";
  }
  return "Choose one";
}

function formatCorrect(question: Question): string {
  const labels = question.correct.map((value) => {
    const option = question.options.find((item) => item.value === value);
    if (question.kind === "tf") {
      return option?.label ?? value;
    }
    return option ? `${option.value}. ${option.label}` : value;
  });
  return labels.join("; ");
}

function isCorrect(question: Question, given: string[]): boolean {
  const expected = [...question.correct].sort().join(",");
  const actual = [...given].sort().join(",");
  return expected === actual;
}

export default function Lesson13Quiz() {
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [submitted, setSubmitted] = useState(false);

  const allAnswered = QUESTIONS.every((question) => {
    const selected = answers[question.id] ?? [];
    if (question.kind === "multi") {
      return selected.length === (question.choose ?? 2);
    }
    return selected.length === 1;
  });

  const score = useMemo(() => {
    if (!submitted) {
      return 0;
    }
    return QUESTIONS.filter((question) =>
      isCorrect(question, answers[question.id] ?? []),
    ).length;
  }, [submitted, answers]);

  const missed = useMemo(() => {
    if (!submitted) {
      return [] as number[];
    }
    return QUESTIONS.flatMap((question, index) =>
      isCorrect(question, answers[question.id] ?? []) ? [] : [index + 1],
    );
  }, [submitted, answers]);

  function setSingle(id: string, value: string) {
    if (submitted) {
      return;
    }
    setAnswers((previous) => ({ ...previous, [id]: [value] }));
  }

  function setMulti(id: string, value: string, on: boolean) {
    if (submitted) {
      return;
    }
    setAnswers((previous) => {
      const current = previous[id] ?? [];
      const next = on
        ? current.includes(value)
          ? current
          : [...current, value]
        : current.filter((item) => item !== value);
      return { ...previous, [id]: next };
    });
  }

  function reset() {
    setAnswers({});
    setSubmitted(false);
  }

  const scoreTone =
    score >= 8 ? "success" : score >= 6 ? "warning" : "danger";

  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 1.3 Quiz: Virtual Warehouses"
      summary="Ten harder, certification-style questions on Gen1 warehouse billing, scaling up versus out, multi-cluster modes and policies, auto-suspend, the three caches, queuing metrics, resource monitors, and cost categories. Answers stay hidden until you submit."
      width="column"
    >
      <Callout tone="info" lead="How this quiz works">
        Select an answer for every question, then press Submit. Until then, the
        score, the correct answers, and the explanations stay hidden. Credit
        questions use Generation 1 standard warehouse rates and the 60-second
        minimum that applies each time a warehouse starts or resumes. After you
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
                detail:
                  missed.length === 0
                    ? "No misses"
                    : `Missed ${missed.join(", ")}`,
              },
            ]}
          />
          <Callout lead="Record this attempt">
            Reply in this chat with your score and the question numbers you
            missed so the course hub can be updated.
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
                      label:
                        question.kind === "tf"
                          ? option.label
                          : `${option.value}. ${option.label}`,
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
      <Section heading="Course hub">
        <LinkCards
          links={[
            {
              title: "SnowPro Core COF-C03 · Course Hub",
              site: "Course page",
              href: "00-hub.html",
            },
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
