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
  "57-lesson-7-5-cortex-ai-data-clean-rooms-and-git-integration.html";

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
      "Official documentation describes Snowflake Cortex AI Functions as a way to:",
    options: [
      { value: "A", label: "Run AI on text and images with LLMs deployed within the Snowflake Service perimeter, so you do not have to move the data to a separate AI service first" },
      { value: "B", label: "Export every table to an unmanaged public LLM endpoint as the only supported pattern" },
      { value: "C", label: "Replace virtual warehouses with Fail-safe" },
      { value: "D", label: "Disable RBAC on unstructured data" },
    ],
    correct: ["A"],
    explanation:
      "Official Cortex documentation states that the LLMs Snowflake provides through these AI features are deployed within the Snowflake Service perimeter. The Core positioning is that AI comes to governed data in Snowflake.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: Official documentation says that with a data clean room, collaborators can directly query the other party's raw tables the same way a consumer queries a share or listing.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official clean-room documentation draws this distinction: with a share or listing, the consumer can directly query the shared data. With a clean room, analyses run only through approved templates, and collaborators do not get unrestricted access to the underlying raw data.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "Official documentation describes Cortex Analyst as:",
    options: [
      { value: "A", label: "A keyword-only search index that cannot use a semantic model" },
      { value: "B", label: "A reader account type" },
      { value: "C", label: "A fully managed, LLM-powered feature that helps applications answer natural-language business questions on structured Snowflake data, using a semantic model and available as a REST API" },
      { value: "D", label: "The official name for ALTER GIT REPOSITORY FETCH" },
    ],
    correct: ["C"],
    explanation:
      "Official Cortex Analyst documentation describes a managed text-to-answer service for structured data. Business users do not have to write SQL. A semantic model, typically a YAML file, supplies business meaning that a raw schema lacks. The feature is available as a REST API.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about Cortex Search are correct?",
    options: [
      {
        value: "A",
        label: "Cortex Search is officially the same feature as Cortex Analyst",
      },
      {
        value: "B",
        label: "Cortex Search uses a hybrid approach: vector search, keyword search, and semantic reranking",
      },
      {
        value: "C",
        label: "Official use cases include Retrieval Augmented Generation (RAG) for LLM chat applications and enterprise search",
      },
      {
        value: "D",
        label: "Official documentation requires you to manage embedding infrastructure and index refreshes yourself",
      },
    ],
    correct: ["B", "C"],
    explanation:
      "Official Cortex Search documentation describes a managed hybrid search engine over Snowflake text data, with vector search, keyword search, and semantic reranking. It is positioned for RAG and enterprise search, and official documentation says you do not have to manage embeddings, infrastructure, or index refreshes yourself. Cortex Analyst is a different feature, for natural-language questions on structured data.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "To refresh a Git repository clone in Snowflake with the latest remote branches, tags, and commits, official documentation tells you to:",
    options: [
      { value: "A", label: "Do nothing, because official documentation states that clones auto-refresh continuously" },
      { value: "B", label: "DROP GIT REPOSITORY and hope the account recreates it" },
      { value: "C", label: "UNDROP the remote Git server" },
      { value: "D", label: "Run ALTER GIT REPOSITORY ... FETCH" },
    ],
    correct: ["D"],
    explanation:
      "Official Git documentation describes fetching the latest version of branches, tags, and commits from the remote repository with ALTER GIT REPOSITORY ... FETCH. The clone does not keep itself current automatically.",
  },
  {
    id: "q6",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that a Git repository in Snowflake is not required for CI/CD, because a typical CI runner can check out the repository and deploy directly to Snowflake.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "That wording is official on the Git overview page. Official documentation tells you to create a Git repository in Snowflake when Snowflake services such as Workspaces need access to repository files.",
  },
  {
    id: "q7",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about setting up Git in Snowflake are correct?",
    options: [
      {
        value: "A",
        label: "The API integration used with CREATE GIT REPOSITORY must have API_PROVIDER set to git_https_api",
      },
      {
        value: "B",
        label: "The remote origin URL must use FTP, because official documentation does not allow HTTPS",
      },
      {
        value: "C",
        label: "CREATE GIT REPOSITORY can be issued without an API integration",
      },
      {
        value: "D",
        label: "CREATE GIT REPOSITORY specifies ORIGIN, API_INTEGRATION, and, when credentials are needed, GIT_CREDENTIALS pointing at a Snowflake secret",
      },
    ],
    correct: ["A", "D"],
    explanation:
      "Official CREATE GIT REPOSITORY and CREATE API INTEGRATION documentation require an API integration with API_PROVIDER = git_https_api, an HTTPS ORIGIN URL, and, when the remote repository needs authentication, GIT_CREDENTIALS that reference a secret allowed by that integration.",
  },
  {
    id: "q8",
    kind: "single",
    prompt:
      "Official documentation describes USE SECONDARY ROLES ALL as:",
    options: [
      { value: "A", label: "A command that drops the primary role and makes ACCOUNTADMIN the only role in the session" },
      { value: "B", label: "A session command that activates every role granted to the current user as secondary roles, so the session can use the union of those privileges while the primary role remains the context for creating and owning objects" },
      { value: "C", label: "The official way to disable RBAC" },
      { value: "D", label: "A clean-room template type" },
    ],
    correct: ["B"],
    explanation:
      "Official access-control and USE SECONDARY ROLES documentation distinguish the primary role, set with USE ROLE, from secondary roles. USE SECONDARY ROLES ALL activates granted roles as secondary roles. USE SECONDARY ROLES NONE leaves only the primary role active.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that for new work you should start with SNOWFLAKE.CORTEX.COMPLETE and SNOWFLAKE.CORTEX.SENTIMENT, because AI_COMPLETE and AI_SENTIMENT have been withdrawn.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official documentation tells you to start new use cases with AI_COMPLETE and AI_SENTIMENT. The SNOWFLAKE.CORTEX.COMPLETE page is provided for backward compatibility and states that the legacy function will be deprecated by the end of 2026. The official exam outline is still conceptual: know the purpose of the AI SQL functions, not every parameter.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "Which official edition statement about Snowflake Data Clean Rooms is correct?",
    options: [
      { value: "A", label: "Data providers can use only Standard Edition, and analysis runners must use VPS" },
      { value: "B", label: "Clean rooms are available only on government and VPS deployments" },
      { value: "C", label: "Data providers must use Enterprise Edition; owners and analysis runners can use Standard Edition; activating results to another Snowflake account also requires Enterprise Edition" },
      { value: "D", label: "Clean rooms have no edition requirements of any kind" },
    ],
    correct: ["C"],
    explanation:
      "Official clean-room documentation states those edition requirements. It also states that the feature is not available in government and VPS deployments, and not in the People's Republic of China. Collaboration roles are Owner, Data Provider, and Analysis Runner.",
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

export default function Lesson75Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 7.5 Quiz: Cortex AI, Data Clean Rooms, and Git Integration"
      summary="Ten harder, certification-style questions on Cortex AI, clean rooms, Git integration, and related official-guide items. Answers stay hidden until you submit."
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
            { title: "Lesson 7.5 (Add-on): Cortex AI, Data Clean Rooms, and Git Integration", site: "Course page", href: LESSON },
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
