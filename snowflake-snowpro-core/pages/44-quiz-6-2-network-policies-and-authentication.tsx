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
  "43-lesson-6-2-network-policies-and-authentication.html";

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
      "Official documentation lists this evaluation order when more than one type of security policy is active:",
    options: [
      { value: "A", label: "Session policies, then password policies, then authentication policies, then network policies" },
      { value: "B", label: "Authentication policies first; network policies are checked only after a successful login" },
      { value: "C", label: "Password policies first for every client, including key-pair and SAML users" },
      { value: "D", label: "Network policies, then authentication policies, then password policies, then session policies" },
    ],
    correct: ["D"],
    explanation:
      "Official authentication-policy documentation states that network policies take precedence and are evaluated first. If a request is blocked there, the authentication policy is not checked. The official order is network policies, authentication policies, password policies (local authentication only), then session policies.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: Creating a network policy immediately restricts inbound traffic, even if the policy has not been activated for an account, user, or security integration.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official network-policy documentation states that a network policy does not restrict network traffic until it is activated for an account, user, or security integration.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "A network policy is set on the account, a different policy is set on a user, and a third policy is set on a SCIM security integration. Which official precedence applies?",
    options: [
      { value: "A", label: "The account policy always wins, because it is the broadest control" },
      { value: "B", label: "The security-integration policy is the most specific and overrides both the user and account policies; a user policy overrides the account policy" },
      { value: "C", label: "Snowflake merges all three lists, and an address allowed in any policy is always allowed" },
      { value: "D", label: "User-level policies override security-integration policies, but not account policies" },
    ],
    correct: ["B"],
    explanation:
      "Official documentation summarizes precedence as: account policies are the most general; user policies override account policies; security-integration policies are the most specific and override both. A SCIM integration policy is an official example of an integration-level policy that overrides the account policy.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about network rules and allow or block lists are correct?",
    options: [
      {
        value: "A",
        label: "A network rule groups related identifiers; the network policy, not the rule, places that group on an allowed or blocked list",
      },
      {
        value: "B",
        label: "If the same IP address appears in both the allowed list and the blocked list, the allowed list always wins",
      },
      {
        value: "C",
        label: "If an identifier is on both lists, or overlapping identifiers appear in both, the blocked values always take precedence",
      },
      {
        value: "D",
        label: "New network policies must use only ALLOWED_IP_LIST, because official documentation has withdrawn network rules",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Official documentation describes network rules as logical groups of identifiers and says the policy adds those rules to allowed or blocked lists. If the same or overlapping identifiers appear in both lists, blocked values always take precedence. New policies should use network rules, not the older IP-list parameters, as the recommended approach.",
  },
  {
    id: "q5",
    kind: "tf",
    prompt:
      "True or false: By default, Snowflake does not require MFA for users who authenticate with single sign-on, and it relies on the identity provider to enforce MFA or another strong authentication method.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "That is official MFA documentation. To require Snowflake MFA after SSO, you use an authentication policy, including MFA_ENROLLMENT = 'REQUIRED' and MFA_POLICY=(ENFORCE_MFA_ON_EXTERNAL_AUTHENTICATION='ALL').",
  },
  {
    id: "q6",
    kind: "single",
    prompt:
      "In official federated-authentication terminology, what is Snowflake's role?",
    options: [
      { value: "A", label: "The identity provider that stores every user's password" },
      { value: "B", label: "A SCIM client that provisions users into Okta" },
      { value: "C", label: "The service provider (SP); an external IdP authenticates the user for SSO access" },
      { value: "D", label: "A network rule of TYPE = SAML2" },
    ],
    correct: ["C"],
    explanation:
      "Official federated-authentication documentation states that in a Snowflake federated environment, Snowflake serves as the service provider, and the identity provider is the external entity that authenticates users for SSO access to the SP.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about key-pair authentication are correct?",
    options: [
      {
        value: "A",
        label: "The minimum key size official documentation requires is a 1024-bit DSA key",
      },
      {
        value: "B",
        label: "The minimum requirement is a 2048-bit RSA key pair, and the public key is assigned to the Snowflake user",
      },
      {
        value: "C",
        label: "Key-pair authentication can be used only in Snowsight, not in drivers or CLI clients",
      },
      {
        value: "D",
        label: "Snowflake supports rotating public keys, including the use of RSA_PUBLIC_KEY and RSA_PUBLIC_KEY_2",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official key-pair documentation requires, at a minimum, a 2048-bit RSA key pair, with the public key assigned to the Snowflake user. Snowflake also supports rotating public keys. The method is supported by Snowflake CLI, SnowSQL, and several drivers, not only Snowsight.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "Which official statement about SCIM is correct?",
    options: [
      { value: "A", label: "SCIM provisions and synchronizes users and groups, but the SCIM process does not automatically enable single sign-on" },
      { value: "B", label: "Completing a SCIM integration automatically turns on SAML SSO for every provisioned user" },
      { value: "C", label: "A SCIM network policy cannot override an account-level network policy" },
      { value: "D", label: "SCIM replaces network policies, so SCIM-provisioned users bypass IP allow lists" },
    ],
    correct: ["A"],
    explanation:
      "Official SCIM documentation describes provisioning and synchronization of users and groups. Official custom SCIM documentation states that SCIM does not automatically enable SSO, and that a network policy applied to a SCIM security integration overrides a network policy applied to the entire account so the provider can provision without opening those IPs to all users.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: Official documentation describes the CLIENT_TYPES property of an authentication policy as a best-effort control that should not be the sole security boundary, and notes that it does not restrict access to the Snowflake REST APIs.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "That warning is official. CLIENT_TYPES can be used to influence which clients users may use, such as Snowsight, Snowflake CLI, drivers, or SnowSQL, but it is not a complete network or API control.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "You add a single IPv4 address to the allowed list of a network policy and activate the policy. What is the official effect on other IPv4 addresses?",
    options: [
      { value: "A", label: "All other IPv4 addresses remain allowed until you list them on the blocked list" },
      { value: "B", label: "Only IPv6 addresses are blocked; other IPv4 addresses are still allowed" },
      { value: "C", label: "The policy has no effect until a password policy is also set" },
      { value: "D", label: "All other IPv4 addresses are blocked; you do not have to use the blocked list to restrict those other IPv4 addresses" },
    ],
    correct: ["D"],
    explanation:
      "Official documentation states that when you add a network rule to the allowed list, you do not have to use the blocked list to explicitly block other identifiers of the same type; only the allowed identifiers have access. The documentation gives the example of a single IPv4 address on the allowed list blocking all other IPv4 addresses.",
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

export default function Lesson62Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 6.2 Quiz: Network Policies and Authentication"
      summary="Ten harder, certification-style questions on network policies, MFA, SSO, key-pair authentication, and SCIM. Answers stay hidden until you submit."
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
            { title: "Lesson 6.2: Network Policies and Authentication", site: "Course page", href: LESSON },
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
