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
  "45-lesson-6-3-encryption-masking-row-access-and-tagging.html";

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
      "Official key-management documentation describes default Snowflake encryption as:",
    options: [
      { value: "A", label: "Optional at-rest encryption that you must enable with ALTER ACCOUNT before any table is protected" },
      { value: "B", label: "All customer data encrypted by default, using strong AES encryption and a hierarchical key model, with no customer configuration required for that default behavior" },
      { value: "C", label: "Encryption only in transit, because data at rest is stored as plain text micro-partitions" },
      { value: "D", label: "A customer-managed key with no Snowflake-managed key, required on every edition" },
    ],
    correct: ["B"],
    explanation:
      "Official documentation states that all Snowflake customer data is encrypted by default, that Snowflake uses strong AES encryption with a hierarchical key model, and that customer data encryption and key management require no configuration for this default behavior. Official security overview documentation also states that data is encrypted at rest and in transit.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that Snowflake-managed keys are automatically rotated when they are more than 30 days old, after which a retired key is used only to decrypt data.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official key-management documentation states that keys are automatically rotated when they are more than 30 days old. Active keys encrypt data. Retired keys are used solely to decrypt. When a key is destroyed, it is not used for encryption or decryption.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "Which official statement about Tri-Secret Secure is correct?",
    options: [
      { value: "A", label: "It replaces MFA and is available on Standard Edition" },
      { value: "B", label: "It encrypts raw table data directly with the customer-managed key alone" },
      { value: "C", label: "It combines a Snowflake-maintained key and a customer-managed key into a composite master key; if the customer-managed key is revoked, Snowflake can no longer decrypt the data" },
      { value: "D", label: "Revoking the customer-managed key has no effect, because Snowflake always keeps an independent plaintext copy" },
    ],
    correct: ["C"],
    explanation:
      "Official Tri-Secret Secure documentation describes a dual-key model that creates a composite master key. That key wraps keys in the account hierarchy and is not used to encrypt raw data directly. Official documentation warns that if the customer-managed key is revoked, your data can no longer be decrypted by Snowflake. Official feature availability is Business Critical or VPS.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about Dynamic Data Masking are correct?",
    options: [
      {
        value: "A",
        label: "Applying a masking policy rewrites the stored column values in the table, which is official static masking",
      },
      {
        value: "B",
        label: "A masking policy is a schema-level object that masks column data at query time without modifying the existing table",
      },
      {
        value: "C",
        label: "Object owners can always see unmasked values and can always unset any masking policy on tables they own",
      },
      {
        value: "D",
        label: "Column-level Security, including Dynamic Data Masking, requires Enterprise Edition or higher",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official Column-level Security documentation requires Enterprise Edition or higher and states that sensitive data is not modified in an existing table. Conditions are evaluated at query runtime. The same documentation describes segregation of duties: by default, object owners do not have the privilege to unset masking policies and cannot view column data when a policy applies.",
  },
  {
    id: "q5",
    kind: "tf",
    prompt:
      "True or false: When a table has both a row access policy and a masking policy, official documentation says Snowflake evaluates the masking policy first and applies the row access policy only to already-masked rows.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official row access and column-security documentation states that when a database object has both a row access policy and one or more masking policies, Snowflake evaluates the row access policy first.",
  },
  {
    id: "q6",
    kind: "single",
    prompt:
      "Which official limitation applies to row access policies?",
    options: [
      { value: "A", label: "They do not currently prevent rows from being inserted, or prevent visible rows from being updated or deleted" },
      { value: "B", label: "They apply only to INSERT statements and never to SELECT" },
      { value: "C", label: "A row access policy can be set on only one table in the account" },
      { value: "D", label: "They statically delete unauthorized rows from the stored table" },
    ],
    correct: ["A"],
    explanation:
      "Official documentation states that a row access policy determines whether a given row can be viewed from SELECT and from rows selected by UPDATE, DELETE, and MERGE, and that row access policies do not currently prevent rows from being inserted, or prevent visible rows from being updated or deleted. A single policy can be set on different tables and views at the same time.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about object tags are correct?",
    options: [
      {
        value: "A",
        label: "Creating and setting tags is available to all accounts, while tag-based masking policies and tag propagation require Enterprise Edition or higher",
      },
      {
        value: "B",
        label: "A tag can be assigned only to tables, never to warehouses or columns",
      },
      {
        value: "C",
        label: "Tags are inherited; for example, a tag set on a table is inherited by the columns in that table",
      },
      {
        value: "D",
        label: "A tag-based masking policy always overrides a masking policy assigned directly to the column",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Official tagging documentation states that creating and setting tags is available to all accounts, and that tag propagation and tag-based masking require Enterprise Edition or higher. Tags are inherited down the securable-object hierarchy. A tag can be assigned to many object types, including warehouses, tables, and columns. A masking policy assigned directly to a column takes precedence over a tag-based masking policy.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "Can the same table column appear in both a masking policy signature and a row access policy signature?",
    options: [
      { value: "A", label: "Yes, and official documentation requires that pattern whenever both policies are used" },
      { value: "B", label: "Yes, but only if the column is a VARIANT" },
      { value: "C", label: "Only if the table is transient" },
      { value: "D", label: "No. Official documentation states that a given column can be specified in either a masking policy signature or a row access policy signature, not both at the same time" },
    ],
    correct: ["D"],
    explanation:
      "Official Column-level Security and row access documentation both state that the same column cannot be specified in both a masking policy signature and a row access policy signature at the same time, including when the column is used as a conditional column in a masking policy.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that a masking policy assigned directly to a column takes precedence over a tag-based masking policy.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Both the Column-level Security overview and the tag-based masking documentation state that a masking policy directly assigned to a column takes precedence over a tag-based masking policy.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "Which official edition statement matches object tagging capabilities?",
    options: [
      { value: "A", label: "You cannot create a tag unless the account is Business Critical Edition" },
      { value: "B", label: "You can create and set tags in all accounts, but you need Enterprise Edition or higher for tag-based masking and tag propagation" },
      { value: "C", label: "Tag-based masking is included on Standard Edition, but creating tags requires VPS" },
      { value: "D", label: "Tags are available only inside reader accounts" },
    ],
    correct: ["B"],
    explanation:
      "Official object-tagging documentation has a section on capabilities that require Enterprise Edition. It states that creating and setting tags is available to all accounts, and that tag propagation and tag-based masking policies require Enterprise Edition or higher.",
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

export default function Lesson63Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 6.3 Quiz: Encryption, Masking, Row Access, and Tagging"
      summary="Ten harder, certification-style questions on encryption, Tri-Secret Secure, masking, row access policies, and tags. Answers stay hidden until you submit."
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
            { title: "Lesson 6.3: Encryption, Masking, Row Access, and Tagging", site: "Course page", href: LESSON },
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
