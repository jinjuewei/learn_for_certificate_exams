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
  "51-lesson-7-2-private-connectivity-account-identifiers-and-connection-urls.html";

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
      "You are setting the account value in a Snowflake CLI or driver configuration file. Which form does official documentation prefer?",
    options: [
      { value: "A", label: "orgname.account_name, because official documentation uses a period in every client configuration file" },
      { value: "B", label: "The account locator only, because official documentation has withdrawn organization-account names" },
      { value: "C", label: "orgname-account_name" },
      { value: "D", label: "The account name alone, because an organization prefix is never used outside SQL" },
    ],
    correct: ["C"],
    explanation:
      "Official account-identifier documentation prefers the organization name and account name, written with a hyphen for URLs and client configuration (orgname-account_name). A period is used in SQL statements and for data-sharing account identifiers (orgname.account_name). The locator still works but is not preferred.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that private connectivity for inbound network traffic to the Snowflake service requires Business Critical (or higher).",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "The official inbound private-connectivity topic, and the AWS PrivateLink, Azure Private Link, and Google Cloud Private Service Connect topics, all state that the feature requires Business Critical (or higher).",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "Which URL is the official private-connectivity form of a preferred account-name URL?",
    options: [
      { value: "A", label: "https://orgname-account_name.privatelink.snowflakecomputing.com" },
      { value: "B", label: "https://orgname-account_name.snowflakecomputing.com, because private connectivity uses the same public host" },
      { value: "C", label: "https://privatelink.snowflakecomputing.com/orgname-account_name" },
      { value: "D", label: "https://orgname-account_name.snowflakecomputing.com.privatelink" },
    ],
    correct: ["A"],
    explanation:
      "Official connecting documentation states that when you use private connectivity to the Snowflake service, the string privatelink must be appended to the account identifier in the account URL, producing https://orgname-account_name.privatelink.snowflakecomputing.com.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about inbound private connectivity are correct?",
    options: [
      {
        value: "A",
        label: "AWS PrivateLink is the official way for a Snowflake UDF to call an external API on the public internet",
      },
      {
        value: "B",
        label: "An account hosted on AWS uses AWS PrivateLink for inbound private connectivity to the Snowflake service",
      },
      {
        value: "C",
        label: "Inbound private connectivity is included on every Standard Edition account",
      },
      {
        value: "D",
        label: "An account hosted on Azure uses Azure Private Link for inbound private connectivity to the Snowflake service",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official documentation maps the inbound service to the cloud that hosts the Snowflake account: AWS PrivateLink, Azure Private Link, or Google Cloud Private Service Connect. The feature requires Business Critical or higher. PrivateLink controls inbound connectivity to Snowflake; outbound access to private data sources is documented separately.",
  },
  {
    id: "q5",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that authorizing AWS PrivateLink, Azure Private Link, or Google Cloud Private Service Connect automatically blocks all public-internet access to the account.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official AWS PrivateLink documentation recommends optionally blocking public access after you test private connectivity, by activating a network policy that allows only the intended CIDR ranges. That step is recommended, not automatic.",
  },
  {
    id: "q6",
    kind: "single",
    prompt:
      "What is the official difference between SYSTEM$ALLOWLIST and SYSTEM$ALLOWLIST_PRIVATELINK?",
    options: [
      { value: "A", label: "They return identical hostnames, and official documentation treats the two function names as synonyms" },
      { value: "B", label: "SYSTEM$ALLOWLIST returns only internal-stage endpoints, and SYSTEM$ALLOWLIST_PRIVATELINK returns only Snowsight URLs" },
      { value: "C", label: "SYSTEM$ALLOWLIST_PRIVATELINK is the public-internet hostname list, and SYSTEM$ALLOWLIST is the private list" },
      { value: "D", label: "SYSTEM$ALLOWLIST returns hostnames and ports for standard public connectivity, and SYSTEM$ALLOWLIST_PRIVATELINK returns the corresponding hostnames and ports for private connectivity" },
    ],
    correct: ["D"],
    explanation:
      "Official hostname-allowlist and system-function documentation uses SYSTEM$ALLOWLIST for public connectivity and SYSTEM$ALLOWLIST_PRIVATELINK when Snowflake is accessed through AWS PrivateLink, Azure Private Link, or Google Cloud Private Service Connect.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about account-identifier punctuation are correct?",
    options: [
      {
        value: "A",
        label: "In a SQL statement, and when a provider asks for a data-sharing account identifier, official documentation uses orgname.account_name with a period",
      },
      {
        value: "B",
        label: "Account names can include hyphens, but they cannot include underscores",
      },
      {
        value: "C",
        label: "If an account name includes underscores, Snowflake automatically accepts a hyphenated form for features that do not accept underscores, such as Okta SSO and SCIM",
      },
      {
        value: "D",
        label: "Official documentation requires you to rename the account whenever a URL cannot contain an underscore",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Official documentation uses a period between organization and account name in SQL and for data-sharing identifiers. Account names can include underscores but cannot include hyphens. If underscores are present, Snowflake automatically accepts a hyphen-substituted form; you should not rename the account just to get that URL.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "Why does official documentation tell you to run SYSTEM$GET_PRIVATELINK_CONFIG after private connectivity is authorized?",
    options: [
      { value: "A", label: "The function creates a network policy that immediately blocks the public URL" },
      { value: "B", label: "It returns the private connectivity values, including privatelink-account-url, that you use to create DNS CNAME records and to connect" },
      { value: "C", label: "It upgrades a Standard Edition account to Business Critical" },
      { value: "D", label: "It lists reader accounts that must be recreated before PrivateLink will work" },
    ],
    correct: ["B"],
    explanation:
      "Official documentation tells you to call SYSTEM$GET_PRIVATELINK_CONFIG and use values such as privatelink-account-url, Snowsight private URLs, and, on AWS, privatelink-vpce-id. The account URL should be used to create a CNAME for DNS resolution. DNS must resolve those hostnames to private IP addresses.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: Official documentation now recommends the Snowflake-assigned account locator, rather than the organization-account name, as the preferred account identifier for new work.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official documentation prefers the account name prefixed by the organization name. The locator is still supported, but official documentation no longer recommends that legacy format and describes locator URLs as currently supported but discouraged.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "If your organization uses Client Redirect, official documentation says a client can connect with:",
    options: [
      { value: "A", label: "The name of a connection object in place of the account name in the account identifier, including a privatelink form when private connectivity is used" },
      { value: "B", label: "Only a reader-account locator, because connection names cannot appear in a URL" },
      { value: "C", label: "Only JDBC, because Client Redirect is documented as a JDBC-only setting" },
      { value: "D", label: "The Fail-safe window of the primary account" },
    ],
    correct: ["A"],
    explanation:
      "Official connecting documentation states that a connection name can replace the account name in the identifier, and it publishes both public and privatelink URL forms: https://orgname-connection_name.snowflakecomputing.com and https://orgname-connection_name.privatelink.snowflakecomputing.com. Find connection names with SHOW CONNECTIONS.",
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

export default function Lesson72Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 7.2 Quiz: Private Connectivity, Account Identifiers, and Connection URLs"
      summary="Ten harder, certification-style questions on account identifiers, connection URLs, and inbound private connectivity. Answers stay hidden until you submit."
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
            { title: "Lesson 7.2: Private Connectivity, Account Identifiers, and Connection URLs", site: "Course page", href: LESSON },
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
