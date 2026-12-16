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
  "11-lesson-2-3-warehouse-configuration.html";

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
      "A role is granted only USAGE on a suspended warehouse that has AUTO_RESUME enabled. The user runs a SELECT with that warehouse as the current warehouse. What does official privilege documentation describe?",
    options: [
      { value: "A", label: "The query fails until a role with OPERATE resumes the warehouse" },
      { value: "B", label: "USAGE lets the query compile, but MONITOR is required before any warehouse compute starts" },
      { value: "C", label: "USAGE can start the warehouse only if the same role also has MODIFY" },
      { value: "D", label: "USAGE allows the query to run and also resumes the warehouse automatically" },
    ],
    correct: ["D"],
    explanation:
      "Official access-control documentation states that USAGE enables using a virtual warehouse and therefore executing queries on it, and that if AUTO_RESUME is enabled, USAGE also resumes a suspended warehouse automatically. OPERATE is required to start, stop, suspend, or resume the warehouse explicitly and to abort queries. MONITOR and MODIFY are not required to run a query.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: Resource monitors work for warehouses only and cannot be used to track credit usage by serverless features such as Snowpipe and Automatic Clustering.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official resource-monitor documentation states that resource monitors work for warehouses only. You cannot use a resource monitor to track spending associated with serverless features and AI services. Official documentation points to budgets for that consumption. An account-level monitor also does not control Snowflake-provided compute for features such as Snowpipe, Automatic Clustering, and materialized views.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "A custom role has the MODIFY privilege on warehouse WH1 and tries to assign WH1 to an existing resource monitor. According to official ALTER WAREHOUSE documentation, what is required?",
    options: [
      { value: "A", label: "MODIFY is required, but only the ACCOUNTADMIN role can assign a warehouse to a resource monitor" },
      { value: "B", label: "MODIFY is sufficient, so the custom role can complete the assignment" },
      { value: "C", label: "OPERATE is the privilege that assigns a warehouse to a resource monitor" },
      { value: "D", label: "Any role with MONITOR on the resource monitor can assign warehouses to it" },
    ],
    correct: ["A"],
    explanation:
      "Official ALTER WAREHOUSE documentation states that MODIFY is required to assign a warehouse to a resource monitor, and that only the ACCOUNTADMIN role can assign warehouses to resource monitors. MONITOR on the monitor lets a role view it; OPERATE controls warehouse state, not monitor assignment.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two statements about resource monitor credit quotas are correct?",
    options: [
      {
        value: "A",
        label: "Only billed warehouse credits count; cloud-services credits are always excluded from the quota",
      },
      {
        value: "B",
        label: "A resource monitor automatically applies the same 10% daily cloud-services adjustment used for billing",
      },
      {
        value: "C",
        label: "The quota accounts for credits consumed by assigned virtual warehouses and by cloud services that support those warehouses",
      },
      {
        value: "D",
        label: "Resource monitor limits do not take into account the daily 10% adjustment for cloud services, so unbilled cloud-services credits still count toward the quota",
      },
    ],
    correct: ["C", "D"],
    explanation:
      "Official documentation states that the credit quota accounts for credits consumed by user-managed virtual warehouses and by virtual warehouses used by cloud services. It also states that resource monitor limits do not take into account the daily 10% adjustment for cloud services, and that Snowflake uses all cloud-services credit consumption to calculate whether a limit has been reached, even if that consumption is never billed.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "STATEMENT_TIMEOUT_IN_SECONDS is 7200 at the account, 600 at the warehouse, and 0 in the current session. Official parameter behavior enforces which timeout?",
    options: [
      { value: "A", label: "7200 seconds, because the account setting always wins" },
      { value: "B", label: "0, because the session setting always overrides warehouse and account values" },
      { value: "C", label: "The query never times out, because any 0 value disables all other timeouts" },
      { value: "D", label: "600 seconds, because the lowest non-zero value is enforced" },
    ],
    correct: ["D"],
    explanation:
      "Official documentation states that STATEMENT_TIMEOUT_IN_SECONDS can be set at the account, user, session, or warehouse level, and that when it is set at more than one level, the lowest non-zero value is enforced. 0 means that level does not apply a limit, so the warehouse value of 600 seconds is the one that is enforced.",
  },
  {
    id: "q6",
    kind: "tf",
    prompt:
      "True or false: A warehouse can be assigned to only one resource monitor below the account level.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official documentation states that a warehouse monitor can have one or more warehouses assigned to it, but each warehouse can be assigned to only one resource monitor below the account level. The warehouse can also be covered by the single account-level monitor, if one exists, in addition to that one warehouse-level monitor.",
  },
  {
    id: "q7",
    kind: "single",
    prompt:
      "A warehouse-level resource monitor has a trigger ON 90 PERCENT DO SUSPEND and another trigger ON 100 PERCENT DO SUSPEND_IMMEDIATE. What happens when used credits first reach 90% of the quota?",
    options: [
      {
        value: "A",
        label: "A notification is sent and assigned Standard warehouses are suspended after currently executing statements complete; new queries are not started",
      },
      {
        value: "B",
        label: "Assigned Standard warehouses are suspended immediately, and all running statements are canceled",
      },
      {
        value: "C",
        label: "Only a notification is sent; warehouses keep accepting new queries until 100%",
      },
      {
        value: "D",
        label: "The monitor drops the warehouses so they cannot incur further storage cost",
      },
    ],
    correct: ["A"],
    explanation:
      "Official documentation describes SUSPEND as sending a notification and suspending assigned Standard warehouses after currently executing statements complete. In the documented 90%/100% example, currently executing queries complete, but the monitor prevents the warehouses from executing any new queries. SUSPEND_IMMEDIATE, at 100% in that example, cancels currently executing statements. Resource monitors do not drop warehouses.",
  },
  {
    id: "q8",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about Snowpark-optimized warehouses are correct?",
    options: [
      {
        value: "A",
        label: "Official documentation recommends them for every SQL workload because they are always cheaper than Standard warehouses of the same size",
      },
      {
        value: "B",
        label: "They are recommended for Snowpark workloads with large memory requirements, such as some machine-learning training in a stored procedure",
      },
      {
        value: "C",
        label: "They cannot run Snowpark user-defined functions; those functions require a Standard warehouse",
      },
      {
        value: "D",
        label: "Initial creation and resumption might take longer than for a Standard warehouse",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official Snowpark-optimized warehouse documentation recommends them for Snowpark workloads with large memory requirements or a specific CPU-architecture dependency, including machine-learning training use cases using a stored procedure, and notes that some UDF or UDTF workloads might also benefit. It also states that initial creation and resumption might take longer than for Standard warehouses, and that workloads that do not use Snowpark might not benefit. It does not claim they are universally cheaper or that they cannot run Snowpark UDFs.",
  },
  {
    id: "q9",
    kind: "single",
    prompt:
      "A warehouse-level resource monitor suspends its assigned Standard warehouse after the suspend threshold is reached. A user then issues a metadata-style query that still uses that warehouse. Official documentation warns that:",
    options: [
      {
        value: "A",
        label: "No further charges of any kind are possible until the next monthly billing cycle",
      },
      {
        value: "B",
        label: "The resource monitor automatically aborts every cloud-services operation in the account",
      },
      {
        value: "C",
        label: "Subsequent queries run against that warehouse can still result in additional cloud-services costs, and a warehouse-level monitor can monitor but cannot suspend cloud-services credit usage",
      },
      {
        value: "D",
        label: "Snowflake immediately refunds all cloud-services credits used after the warehouse is suspended",
      },
    ],
    correct: ["C"],
    explanation:
      "Official resource-monitor documentation states that a warehouse-level resource monitor can monitor, but cannot suspend, credit usage by cloud services. After a Standard virtual warehouse is suspended, subsequent queries run against that warehouse can still result in additional cloud-services costs.",
  },
  {
    id: "q10",
    kind: "multi",
    choose: 2,
    prompt: "Which two statements about resource monitor scope and operations are correct?",
    options: [
      {
        value: "A",
        label: "An account can have only one account-level resource monitor",
      },
      {
        value: "B",
        label: "If both an account monitor and a warehouse monitor exist, the warehouse monitor always overrides the account monitor and the account quota is ignored",
      },
      {
        value: "C",
        label: "Any role with USAGE on a warehouse can create a resource monitor and attach that warehouse to it",
      },
      {
        value: "D",
        label: "Official guidance recommends using a buffer, such as a 90% threshold instead of 100%, because even SUSPEND_IMMEDIATE can take some time and consume additional credits",
      },
    ],
    correct: ["A", "D"],
    explanation:
      "Official documentation states that an account can have only one account monitor, and it recommends buffers in quota thresholds, for example 90% instead of 100%, because assigned warehouses may take some time to suspend or disable even when the action is SUSPEND_IMMEDIATE. An account-level monitor does not override warehouse assignment; if either monitor reaches its threshold and a suspend action is defined, warehouses are suspended or disabled. Only ACCOUNTADMIN can create a resource monitor or assign warehouses to one.",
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

export default function Lesson23Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 2.3 Quiz: Warehouse Configuration"
      summary="Ten harder, certification-style questions on warehouse privileges, statement timeouts, Snowpark-optimized warehouses, and resource monitors. Answers stay hidden until you submit."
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
            { title: "Lesson 2.3: Warehouse Configuration", site: "Course page", href: LESSON },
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
