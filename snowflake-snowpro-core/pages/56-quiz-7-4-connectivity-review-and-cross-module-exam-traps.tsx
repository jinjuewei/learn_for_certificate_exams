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
  "55-lesson-7-4-connectivity-review-and-cross-module-exam-traps.html";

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
      "A query is reused later the same day against unchanged data and returns instantly without using a running warehouse. Official documentation attributes that behavior primarily to:",
    options: [
      { value: "A", label: "Fail-safe, which official documentation describes as a 24-hour result cache" },
      { value: "B", label: "Persisted query results, a cloud services feature that can be reused for 24 hours when the underlying data has not changed" },
      { value: "C", label: "The warehouse local disk cache only, which official documentation says is kept for 24 hours after the warehouse is suspended" },
      { value: "D", label: "A reader account, which official documentation classifies as a cache" },
    ],
    correct: ["B"],
    explanation:
      "Official documentation on persisted query results describes a 24-hour result cache owned by cloud services, used when the underlying data has not changed. That is different from the warehouse table-data cache on local disk, which is lost when the warehouse is suspended.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that an explicit clustering key is not required for partition pruning to occur.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official pruning and clustering documentation states that Snowflake can prune micro-partitions using metadata even when no explicit clustering key is defined. Natural insertion order can still support pruning. That fact is a common exam trap from earlier performance lessons.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "Which official statement about Time Travel and Fail-safe is correct?",
    options: [
      { value: "A", label: "Fail-safe is a user-queryable 90-day window that starts as soon as a row is inserted" },
      { value: "B", label: "UNDROP can restore an object from Fail-safe after Time Travel has expired" },
      { value: "C", label: "Temporary tables have a 7-day Fail-safe period and no Time Travel" },
      { value: "D", label: "Fail-safe is a fixed 7-day period after Time Travel ends, and you cannot query Fail-safe yourself; UNDROP is limited to the Time Travel retention window" },
    ],
    correct: ["D"],
    explanation:
      "Official continuous data protection documentation gives Standard Edition a default 1-day Time Travel window and lets Enterprise Edition and higher set retention up to 90 days. Fail-safe is 7 days after Time Travel and is not user-queryable. Temporary and transient tables have no Fail-safe. UNDROP works only while Time Travel still has the object.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about network policies and private connectivity are correct?",
    options: [
      {
        value: "A",
        label: "A network policy has no effect until it is activated on the account, a user, or a security integration",
      },
      {
        value: "B",
        label: "Authorizing AWS PrivateLink automatically blocks every public URL, with no network policy required",
      },
      {
        value: "C",
        label: "Inbound private connectivity is included on Standard Edition",
      },
      {
        value: "D",
        label: "Inbound private connectivity to the Snowflake service requires Business Critical or higher, and the private URL includes the string privatelink",
      },
    ],
    correct: ["A", "D"],
    explanation:
      "Official network-policy documentation states that a policy does nothing until it is activated, and that blocked lists win over allow lists. Official private-connectivity documentation requires Business Critical or higher and inserts privatelink into the account URL. Blocking public access with a network policy is a recommended later step, not an automatic result of authorization.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "A consumer queries a direct share in the same region. Official documentation says the consumer pays for:",
    options: [
      { value: "A", label: "A second full copy of the provider's storage, billed to the consumer at rest" },
      { value: "B", label: "Fail-safe on the provider's tables" },
      { value: "C", label: "The compute used to query the share, not a storage charge for a copied database of that shared data" },
      { value: "D", label: "Nothing, because official documentation states that all shares are always free of compute charges" },
    ],
    correct: ["C"],
    explanation:
      "Official Secure Data Sharing documentation states that sharing does not copy the data. The consumer pays for the compute used to query the share. Direct shares are same-region; cross-region delivery uses listings with auto-fulfillment or replication.",
  },
  {
    id: "q6",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that SCIM automatically enables federated SSO for every provisioned user, so a separate SAML or OIDC security integration is never required.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official documentation describes SCIM as a way to provision users and groups. It does not automatically enable federated SSO. SSO uses a separate SAML 2 or OIDC security integration, with Snowflake acting as the service provider.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about masking and row access policies are correct?",
    options: [
      {
        value: "A",
        label: "Applying a masking policy rewrites the stored column values on disk immediately",
      },
      {
        value: "B",
        label: "Row access policies are evaluated first, then masking policies, and both are applied at query time",
      },
      {
        value: "C",
        label: "The same column cannot appear in both a row access policy signature and a masking policy signature",
      },
      {
        value: "D",
        label: "A row access policy prevents INSERT, and it also prevents UPDATE and DELETE on rows the policy makes visible",
      },
    ],
    correct: ["B", "C"],
    explanation:
      "Official column-level security and row-access documentation states that these policies are evaluated at query time and do not rewrite stored data. Row access is evaluated first, then masking. The same column cannot be in both policy signatures. A row access policy does not prevent INSERT, and it does not prevent UPDATE or DELETE on visible rows.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "You are starting a new command-line project and also writing a Java application. Official documentation points you to:",
    options: [
      { value: "A", label: "Snowflake CLI for new command-line work, and the JDBC driver for the Java application" },
      { value: "B", label: "SnowSQL only, because official documentation has withdrawn both Snowflake CLI and JDBC" },
      { value: "C", label: "A reader account as the only supported Java client" },
      { value: "D", label: "SYSTEM$REMOVE_ETL_INTEGRATION as the Java driver" },
    ],
    correct: ["A"],
    explanation:
      "Official documentation identifies Snowflake CLI as the preferred command-line client for new installs and new work, and describes the JDBC driver as the way to connect from most client tools and applications that support JDBC. SnowSQL is legacy, with 1.5.x supported through 16 April 2028.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that you can replicate a database that was created from a share, and that failover groups are available on all Snowflake editions.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official replication documentation states that you cannot replicate databases created from shares or inbound shares. Database and share replication, and replication groups, are available on all editions, but failover groups and failover of other account objects require Business Critical or higher.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "Queries are queuing because many concurrent users are competing for one warehouse, and individual queries are otherwise well sized. Official documentation's first scaling direction is:",
    options: [
      { value: "A", label: "Scale up only, because multi-cluster warehouses cannot help concurrency" },
      { value: "B", label: "Enable Fail-safe on the warehouse" },
      { value: "C", label: "Drop the result cache" },
      { value: "D", label: "Scale out with a multi-cluster warehouse (Enterprise Edition or higher) to add compute clusters for concurrent queries" },
    ],
    correct: ["D"],
    explanation:
      "Official warehouse documentation distinguishes scale-up, which gives one query more resources, from scale-out, which adds clusters to serve concurrent queries and reduce queuing. Multi-cluster warehouses require Enterprise Edition or higher.",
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

export default function Lesson74Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 7.4 Quiz: Connectivity Review and Cross-Module Exam Traps"
      summary="Ten harder review questions that mix connectivity with official traps from earlier modules. Answers stay hidden until you submit."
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
            { title: "Lesson 7.4: Connectivity Review and Cross-Module Exam Traps", site: "Course page", href: LESSON },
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
