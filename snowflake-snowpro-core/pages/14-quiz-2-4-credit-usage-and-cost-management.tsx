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
  "13-lesson-2-4-credit-usage-and-cost-management.html";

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
      "According to official overall-cost documentation, the total cost of using Snowflake is the aggregate of which usage types?",
    options: [
      { value: "A", label: "Virtual warehouse credits only" },
      { value: "B", label: "Storage and Time Travel only" },
      { value: "C", label: "Ingress, query compilation, and Fail-safe" },
      { value: "D", label: "Compute, storage, and data transfer" },
    ],
    correct: ["D"],
    explanation:
      "Official overall-cost documentation states that the total cost of using Snowflake is the aggregate of the cost of using data transfer, storage, and compute resources. Ingress is not a Snowflake fee. Time Travel and Fail-safe are part of storage, not separate top-level usage types.",
  },
  {
    id: "q2",
    kind: "single",
    prompt:
      "How does official documentation describe the way Snowflake calculates storage cost?",
    options: [
      {
        value: "A",
        label: "Average number of on-disk bytes stored each day, billed monthly at a flat rate per TB, using compressed table size",
      },
      {
        value: "B",
        label: "Peak uncompressed table size during the month, billed hourly",
      },
      { value: "C", label: "A fixed fee per database, regardless of size" },
      {
        value: "D",
        label: "Only the current active micro-partitions; Time Travel and staged files are never billed",
      },
    ],
    correct: ["A"],
    explanation:
      "Official documentation states that the monthly cost for storing data is based on a flat rate per terabyte, and that storage is calculated monthly based on the average number of on-disk bytes stored each day. Snowflake automatically compresses table data and uses the compressed file size. Staged files, Time Travel, and Fail-safe are included in storage cost.",
  },
  {
    id: "q3",
    kind: "tf",
    prompt:
      "True or false: Snowflake does not charge a data ingress fee when you load files from cloud storage into a Snowflake account.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official overall-cost and data-transfer documentation states that Snowflake does not charge data ingress fees to bring data into your account. A cloud storage provider might still charge its own egress fee to move data to the region that hosts your Snowflake account.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about Snowflake data transfer charges are correct?",
    options: [
      {
        value: "A",
        label: "Snowflake always charges egress when a client or driver retrieves query results from another region",
      },
      {
        value: "B",
        label: "Snowflake charges a per-byte fee when users transfer data from a Snowflake account into a different region on the same cloud platform, or into a different cloud platform",
      },
      {
        value: "C",
        label: "Unloading data to cloud storage in the same region as the Snowflake account always incurs a Snowflake data-transfer fee",
      },
      {
        value: "D",
        label: "Data transfers within the same region are free",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official data-transfer documentation states that Snowflake charges a per-byte fee for egress into a different region on the same cloud platform or into a completely different cloud platform, and that data transfers within the same region are free. It also states that Snowflake does not apply data egress charges when a Snowflake client or driver retrieves query results across regions.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "Official compute-cost documentation states that usage of the cloud services layer is charged only when which condition is met?",
    options: [
      {
        value: "A",
        label: "Daily consumption of cloud services resources exceeds 10% of daily warehouse usage",
      },
      {
        value: "B",
        label: "Any cloud-services activity occurs, because cloud services have no adjustment",
      },
      {
        value: "C",
        label: "The account has used more than 10 credits of warehouse compute in the current month",
      },
      {
        value: "D",
        label: "A resource monitor has already applied the 10% cloud-services adjustment",
      },
    ],
    correct: ["A"],
    explanation:
      "Official overall-cost and compute-cost documentation states that usage of the cloud services layer is charged only if the daily consumption of cloud services resources exceeds 10% of the daily warehouse usage. Resource monitors do not apply that billing adjustment; they count all supporting cloud-services credits toward a quota.",
  },
  {
    id: "q6",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about temporary and transient tables are correct?",
    options: [
      {
        value: "A",
        label: "They have no Fail-safe period, and Time Travel can be 0 or 1 day",
      },
      {
        value: "B",
        label: "They never contribute to storage charges while they exist",
      },
      {
        value: "C",
        label: "Official documentation states they can, at most, incur one day's worth of storage cost for historical data",
      },
      {
        value: "D",
        label: "Temporary tables remain in the account after the creating session ends and can be queried by any role with SELECT",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Official storage-cost documentation states that transient and temporary tables can have a Time Travel retention period of 0 or 1 day, have no Fail-safe period, and can at most incur one day's worth of storage cost for historical data. They still contribute to storage charges while they exist. Temporary tables exist only for the lifetime of the creating session and are purged when that session ends.",
  },
  {
    id: "q7",
    kind: "single",
    prompt:
      "You want daily usage cost in currency across the accounts in an organization. Which official view should you query?",
    options: [
      {
        value: "A",
        label: "SNOWFLAKE.ACCOUNT_USAGE.USAGE_IN_CURRENCY_DAILY",
      },
      {
        value: "B",
        label: "INFORMATION_SCHEMA.USAGE_IN_CURRENCY_DAILY",
      },
      {
        value: "C",
        label: "SNOWFLAKE.ORGANIZATION_USAGE.USAGE_IN_CURRENCY_DAILY",
      },
      {
        value: "D",
        label: "SNOWFLAKE.ACCOUNT_USAGE.TABLE_STORAGE_METRICS",
      },
    ],
    correct: ["C"],
    explanation:
      "USAGE_IN_CURRENCY_DAILY is an ORGANIZATION_USAGE view, not an ACCOUNT_USAGE or Information Schema view. It reports daily usage cost in currency across accounts in the organization. TABLE_STORAGE_METRICS is an account-level view of table storage bytes, not currency.",
  },
  {
    id: "q8",
    kind: "tf",
    prompt:
      "True or false: Official documentation points to budgets, not resource monitors, to track credit usage by serverless features such as Snowpipe and Search Optimization.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official resource-monitor documentation states that resource monitors work for warehouses only and cannot track spending associated with serverless features and AI services. Official documentation points to budgets for that consumption.",
  },
  {
    id: "q9",
    kind: "single",
    prompt:
      "A team loads files from an Amazon S3 bucket in another region into Snowflake. Snowflake does not charge ingress. What additional official warning should you remember?",
    options: [
      {
        value: "A",
        label: "Snowflake still always charges a same-region data-transfer fee for every COPY statement",
      },
      {
        value: "B",
        label: "Time Travel is billed as data transfer, not storage, for the first 24 hours",
      },
      {
        value: "C",
        label: "Query results returned to a client in another region always incur a Snowflake egress charge",
      },
      {
        value: "D",
        label: "The cloud storage provider might charge its own data egress fee to transfer data to the network and region that host the Snowflake account",
      },
    ],
    correct: ["D"],
    explanation:
      "Official data-transfer documentation states that although Snowflake does not charge ingress, a cloud storage provider might charge a data egress fee for transferring data from the provider to the Snowflake account. Same-region Snowflake transfers are free. Time Travel is a storage cost. Snowflake does not apply egress charges when a client or driver retrieves query results.",
  },
  {
    id: "q10",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about cloned tables and historical storage are correct?",
    options: [
      {
        value: "A",
        label: "Creating a clone always stores a full independent physical copy of every micro-partition immediately",
      },
      {
        value: "B",
        label: "A zero-copy clone initially shares the underlying storage and does not incur additional storage cost until changes are made to the cloned object",
      },
      {
        value: "C",
        label: "Time Travel and Fail-safe fees are calculated for each 24-hour period from the time the data changed",
      },
      {
        value: "D",
        label: "Fail-safe storage is billed as data transfer, not as storage",
      },
    ],
    correct: ["B", "C"],
    explanation:
      "Official storage-cost documentation describes zero-copy cloning as an instant snapshot that initially shares underlying storage and does not incur additional costs until changes are made to the cloned object. Changes create new micro-partitions owned exclusively by the clone. Time Travel and Fail-safe fees are calculated for each 24-hour period from the time the data changed, and they are storage costs, not data-transfer costs.",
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

export default function Lesson24Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 2.4 Quiz: Credit Usage and Cost Management"
      summary="Ten harder, certification-style questions on overall Snowflake cost, storage billing, temporary and transient tables, data transfer, usage views, and cost controls. Answers stay hidden until you submit."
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
            {
              title: "Lesson 2.4: Credit Usage and Cost Management",
              site: "Course page",
              href: LESSON,
            },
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
