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
  "49-lesson-7-1-drivers-connectors-and-client-tools.html";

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
      "Official documentation identifies which command-line client as preferred for new installs and new work?",
    options: [
      { value: "A", label: "Snowflake CLI" },
      { value: "B", label: "SnowSQL, because official documentation has withdrawn Snowflake CLI" },
      { value: "C", label: "The classic web console only, with no command-line option" },
      { value: "D", label: "JDBC, which official documentation classifies as a command-line shell" },
    ],
    correct: ["A"],
    explanation:
      "Official Snowflake CLI and SnowSQL documentation states that Snowflake CLI is the preferred command-line client for new installs and new work. SnowSQL is the legacy command-line client. JDBC is a driver, not a CLI.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that SnowSQL is a legacy command-line client, that Snowflake will only add new features and enhancements to Snowflake CLI, and that Snowflake supports SnowSQL 1.5.x through 16 April 2028.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "That wording is official on both the Snowflake CLI overview and the SnowSQL connection page. If you already use SnowSQL, official documentation points you to the migration guide. If you are starting a new project, install Snowflake CLI.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "To sign in to Snowsight over the public internet, official documentation tells you to:",
    options: [
      { value: "A", label: "Open SnowSQL and run SELECT * FROM SNOWSIGHT" },
      { value: "B", label: "Connect only through a failover group, because Snowsight cannot use the public internet" },
      { value: "C", label: "Install the ODBC driver first, because the web interface requires ODBC" },
      { value: "D", label: "In a supported browser, go to https://app.snowflake.com, provide your account identifier or account URL, choose an authentication method, and sign in" },
    ],
    correct: ["D"],
    explanation:
      "Official sign-in documentation gives those exact public-internet steps. It also states that you can access Snowsight over the public internet or through private connectivity. The first sign-in might prompt you to configure MFA.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about drivers and connectors are correct?",
    options: [
      {
        value: "A",
        label: "Official drivers include Go, JDBC, .NET, Node.js, ODBC, PHP PDO, and the Snowflake Connector for Python",
      },
      {
        value: "B",
        label: "Snowflake Connectors are the same thing as SnowSQL configuration files",
      },
      {
        value: "C",
        label: "Official documentation states that Snowflake drivers do not support TLS",
      },
      {
        value: "D",
        label: "Snowflake Connectors integrate third-party applications and database systems with Snowflake",
      },
    ],
    correct: ["A", "D"],
    explanation:
      "Official driver documentation lists those language drivers and the Python connector, and states that all Snowflake drivers support TLS. Official connector documentation describes connectors as a way to integrate third-party applications and database systems. That is different from SnowSQL, the legacy CLI.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "You are writing a new Java application that should run SQL in Snowflake. Which official client type is the best first match?",
    options: [
      { value: "A", label: "SnowSQL only, because Java applications cannot use a driver" },
      { value: "B", label: "A reader account, because applications are not allowed to use drivers" },
      { value: "C", label: "The JDBC driver, which official documentation describes as the way to connect from most client tools and applications that support JDBC" },
      { value: "D", label: "A failover group, which official documentation classifies as a Java driver" },
    ],
    correct: ["C"],
    explanation:
      "Official driver documentation describes the JDBC driver as the way to connect to Snowflake from most client tools and applications that support JDBC. SnowSQL is a command-line client, not the Java application API.",
  },
  {
    id: "q6",
    kind: "tf",
    prompt:
      "True or false: Official documentation says Snowsight can be reached only through private connectivity and cannot be used over the public internet.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official documentation states that you can access Snowsight over the public internet or through private connectivity to the Snowflake service. The public-internet path is documented at https://app.snowflake.com.",
  },
  {
    id: "q7",
    kind: "single",
    prompt:
      "Which official SnowSQL authenticator value is documented for using any IdP with a web browser?",
    options: [
      { value: "A", label: "authenticator=keypair, which official documentation lists as the only browser SSO value" },
      { value: "B", label: "externalbrowser" },
      { value: "C", label: "failsafe" },
      { value: "D", label: "reader_account" },
    ],
    correct: ["B"],
    explanation:
      "Official SnowSQL connection documentation lists --authenticator values including 'snowflake', 'externalbrowser' (to use any IdP and a web browser), an Okta URL for native Okta, and 'oauth' or 'workload_identity' where those methods apply.",
  },
  {
    id: "q8",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about choosing a client are correct?",
    options: [
      {
        value: "A",
        label: "If you are starting a new command-line project, official documentation tells you to keep installing SnowSQL instead of Snowflake CLI",
      },
      {
        value: "B",
        label: "If you are getting started with Snowflake, official documentation tells you to start by using Snowsight",
      },
      {
        value: "C",
        label: "If you already use SnowSQL, official documentation points you to migrating from SnowSQL to Snowflake CLI",
      },
      {
        value: "D",
        label: "Official documentation has withdrawn Snowsight in favor of SnowSQL only",
      },
    ],
    correct: ["B", "C"],
    explanation:
      "Official sign-in documentation tells new users to start with Snowsight. Official CLI documentation tells you to install Snowflake CLI for a new project, and to see the migration guide if you already use SnowSQL. Snowsight remains the official web interface.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that all Snowflake drivers support TLS to secure communications between the client and the Snowflake service.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official driver documentation includes a TLS support section and states that all Snowflake drivers support TLS. It also states that TLS 1.3 or later is supported for all drivers, except as noted in a driver-specific table.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "You need to integrate an existing third-party application or database system with Snowflake, not write a new app from scratch in Python or Java. Official documentation points you first to:",
    options: [
      { value: "A", label: "Fail-safe" },
      { value: "B", label: "A row access policy, which official documentation classifies as a driver" },
      { value: "C", label: "Creating a reader account inside the third-party application" },
      { value: "D", label: "Snowflake Connectors, which integrate third-party applications and database systems with Snowflake" },
    ],
    correct: ["D"],
    explanation:
      "Official connecting and connector documentation distinguishes Snowflake Connectors, used to integrate third-party applications and database systems, from drivers, which you use when writing an application in a supported language.",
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

export default function Lesson71Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 7.1 Quiz: Drivers, Connectors, and Client Tools"
      summary="Ten harder, certification-style questions on Snowsight, Snowflake CLI, SnowSQL, drivers, and connectors. Answers stay hidden until you submit."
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
            { title: "Lesson 7.1: Drivers, Connectors, and Client Tools", site: "Course page", href: LESSON },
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
