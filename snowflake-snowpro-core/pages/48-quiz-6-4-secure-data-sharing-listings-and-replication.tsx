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
  "47-lesson-6-4-secure-data-sharing-listings-and-replication.html";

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
      "Official Secure Data Sharing documentation describes how shared data is stored and billed on the consumer side as:",
    options: [
      { value: "A", label: "Snowflake copies the entire database into the consumer account, and the consumer pays for that storage" },
      { value: "B", label: "The provider and the consumer each store a full physical copy, and both pay storage" },
      { value: "C", label: "No data is copied; shared data takes no storage in the consumer account, and consumers pay only for the compute used to query it" },
      { value: "D", label: "Shared data is billed as Fail-safe storage in the consumer account" },
    ],
    correct: ["C"],
    explanation:
      "Official documentation states that no actual data is copied or transferred, that sharing uses Snowflake's services layer and metadata store, that shared data does not take up storage in a consumer account, and that the only charges to consumers are for the virtual warehouses used to query the imported data. Providers continue to pay for storage of the shared data.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: Official documentation allows consumers to UPDATE and DELETE rows in tables that were imported from a share, as long as they have the OWNERSHIP privilege on the imported database.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official documentation states that all database objects shared between accounts are read-only. Consumers cannot modify or delete shared objects, including adding or modifying table data. Ownership in the consumer account does not change that.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "A provider in AWS us-west wants to share directly with a consumer account in Azure West Europe using only a direct share, with no listing and no replication. What is the official result?",
    options: [
      { value: "A", label: "A direct share works only with accounts in the same region, so this pattern is not supported" },
      { value: "B", label: "A direct share always works across clouds, with no additional setup" },
      { value: "C", label: "The consumer automatically receives a writable copy of the database" },
      { value: "D", label: "Snowflake creates a reader account in the provider region and forbids the consumer from querying it" },
    ],
    correct: ["A"],
    explanation:
      "Official documentation states that a direct share works only with accounts in the same region. To share across regions or cloud platforms, use a listing with Cross-Cloud Auto-fulfillment, or replicate databases and shares and then share from the target region.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about reader accounts are correct?",
    options: [
      {
        value: "A",
        label: "The consumer must already be a licensed Snowflake customer before a reader account can be created",
      },
      {
        value: "B",
        label: "Each reader account belongs to the provider that created it, and the provider owns and pays for the account",
      },
      {
        value: "C",
        label: "A reader account can consume data only from the provider account that created it, and users cannot perform data loading or other DML allowed in a full account",
      },
      {
        value: "D",
        label: "Users in a reader account can load data and create outbound shares to other providers",
      },
    ],
    correct: ["B", "C"],
    explanation:
      "Official documentation describes reader accounts as a way to share with a consumer who does not already have a Snowflake account. The account belongs to the provider, who owns and pays for it. It can consume data only from that provider, and users can query imported data but cannot perform DML such as data loading, insert, or update.",
  },
  {
    id: "q5",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that a data consumer can consume as many shares as desired, but can create only one database per share.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "That is the official consumer rule: consume as many shares as you want from providers, but create only one database per share.",
  },
  {
    id: "q6",
    kind: "single",
    prompt:
      "According to official documentation, when should you prefer a listing over a direct share?",
    options: [
      { value: "A", label: "Only when you want the consumer to get a writable copy of the data" },
      { value: "B", label: "Only when both accounts are in the same region and you want fewer metadata fields" },
      { value: "C", label: "When you need to share with a reader account, because listings are the only way to create reader accounts" },
      { value: "D", label: "When you want to share across regions, offer data on the Snowflake Marketplace, charge for access, include richer metadata, or view consumer usage metrics" },
    ],
    correct: ["D"],
    explanation:
      "Official Secure Data Sharing documentation contrasts the options and says to use a listing when you want to share across regions, offer data publicly on the Marketplace, charge for access, include metadata such as descriptions and sample queries, or view consumer usage metrics. Reader accounts are a separate provider feature and are not the reason to choose a listing.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about replication and failover edition availability are correct?",
    options: [
      {
        value: "A",
        label: "Database replication and share replication are available to all accounts",
      },
      {
        value: "B",
        label: "Failover groups are available on Standard Edition",
      },
      {
        value: "C",
        label: "Replication of inbound shares from providers is supported on every edition",
      },
      {
        value: "D",
        label: "Failover groups, and replication of account objects other than databases and shares, require Business Critical Edition or higher",
      },
    ],
    correct: ["A", "D"],
    explanation:
      "The official replication feature matrix lists database replication, share replication, and replication groups as available on all editions, and lists failover groups plus replication of other account objects as Business Critical or VPS features. Official documentation also states that replication of inbound shares is not supported.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "What is the official difference between a replication group and a failover group?",
    options: [
      { value: "A", label: "A replication group is writable in the target account; a failover group is always read-only, even after promotion" },
      { value: "B", label: "A replication group provides read-only access to replicated objects; a failover group can also fail over, and promoting the secondary group to primary makes read-write access available" },
      { value: "C", label: "They are different names for the same object, and official documentation uses the terms interchangeably on Standard Edition" },
      { value: "D", label: "A failover group can only replicate Stages, and a replication group can only replicate Users" },
    ],
    correct: ["B"],
    explanation:
      "Official documentation defines a replication group as a collection of objects replicated as a unit with read-only access in the target account. A failover group is a replication group that can also fail over. When a secondary failover group is promoted to primary, read-write access is available.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that databases created from shares cannot be replicated.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Current limitations of replication officially include that databases created from shares cannot be replicated. Inbound shares from providers also cannot be replicated.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "Which official statement about promoting or refreshing failover objects is correct?",
    options: [
      { value: "A", label: "Secondary objects in a target account are already writable, so promotion is never needed" },
      { value: "B", label: "You can create a failover group in a Standard Edition account and replicate it to another Standard Edition account" },
      { value: "C", label: "Failover groups can be created only in a Business Critical Edition or higher account, and can be replicated only to Business Critical or higher accounts; a secondary failover group must be promoted to become the primary before it is writable" },
      { value: "D", label: "Promotion automatically copies shared data into Fail-safe in every consumer account" },
    ],
    correct: ["C"],
    explanation:
      "Official documentation states that failover groups can only be created in a Business Critical Edition or higher account and can only be replicated to Business Critical or higher accounts. A secondary failover group provides read-only access until it is promoted to primary, after which read-write access is available.",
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

export default function Lesson64Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 6.4 Quiz: Secure Data Sharing, Listings, and Replication"
      summary="Ten harder, certification-style questions on Secure Data Sharing, reader accounts, listings, and replication or failover. Answers stay hidden until you submit."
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
            { title: "Lesson 6.4: Secure Data Sharing, Listings, and Replication", site: "Course page", href: LESSON },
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
