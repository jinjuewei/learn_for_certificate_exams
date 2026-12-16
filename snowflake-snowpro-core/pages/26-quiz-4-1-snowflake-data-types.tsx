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
  "25-lesson-4-1-snowflake-data-types.html";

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
      "You declare a column as NUMBER with no precision or scale. What is the official default?",
    options: [
      { value: "A", label: "NUMBER(38, 0)" },
      { value: "B", label: "NUMBER(10, 2)" },
      { value: "C", label: "NUMBER(38, 38)" },
      { value: "D", label: "FLOAT, because NUMBER without p and s is treated as approximate" },
    ],
    correct: ["A"],
    explanation:
      "Official numeric-type documentation states that, by default, precision is 38 and scale is 0; that is, NUMBER(38, 0). DECIMAL, DEC, and NUMERIC are synonyms of NUMBER and follow the same default.",
  },
  {
    id: "q2",
    kind: "single",
    prompt:
      "Which official statement about INTEGER and the other named integer types is correct?",
    options: [
      { value: "A", label: "INTEGER is a 32-bit type, BIGINT is 64-bit, and TINYINT is 8-bit, each with a different storage size" },
      { value: "B", label: "You can declare INTEGER(5, 0) to limit the column to five digits" },
      { value: "C", label: "INT, INTEGER, BIGINT, SMALLINT, TINYINT, and BYTEINT are synonymous with NUMBER, except that precision and scale cannot be specified, so they always default to NUMBER(38, 0)" },
      { value: "D", label: "INTEGER is a synonym of FLOAT" },
    ],
    correct: ["C"],
    explanation:
      "Official documentation states that INT, INTEGER, BIGINT, SMALLINT, TINYINT, and BYTEINT are synonymous with NUMBER, except that precision and scale cannot be specified, so they always default to NUMBER(38, 0). The different names exist for porting from other systems; they do not create smaller Snowflake integer types.",
  },
  {
    id: "q3",
    kind: "tf",
    prompt:
      "True or false: Official documentation states that precision, the total number of digits, affects NUMBER storage in the same way that scale does.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official documentation states that precision does not affect storage. The same value occupies the same storage in NUMBER(2, 0) and NUMBER(38, 0). Scale, the digits after the decimal point, does affect storage.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements are correct?",
    options: [
      {
        value: "A",
        label: "FLOAT in Snowflake is a 32-bit type with about 7 digits of precision",
      },
      {
        value: "B",
        label: "FLOAT, FLOAT4, and FLOAT8 are all treated as 64-bit IEEE 754 numbers, with approximately 15 digits of precision, and DOUBLE is a synonym of FLOAT",
      },
      {
        value: "C",
        label: "The TIMESTAMP alias is stored in tables as its own type, separate from TIMESTAMP_NTZ, TIMESTAMP_LTZ, and TIMESTAMP_TZ",
      },
      {
        value: "D",
        label: "TIMESTAMP is an alias that maps to one of the TIMESTAMP_* variations, and the official default mapping is TIMESTAMP_NTZ",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official documentation treats FLOAT, FLOAT4, and FLOAT8 as 64-bit IEEE 754 floating-point numbers with approximately 15 digits of precision, and lists DOUBLE, DOUBLE PRECISION, and REAL as synonyms of FLOAT. TIMESTAMP is a user-specified alias, not a type stored in tables. The official default for TIMESTAMP_TYPE_MAPPING is TIMESTAMP_NTZ.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "A column is declared as TIMESTAMP_LTZ. Which official description is correct?",
    options: [
      { value: "A", label: "It stores a wallclock time with no time zone, and changing the session time zone never changes how values display" },
      { value: "B", label: "It stores a named time zone such as America/Los_Angeles beside every row, and DATEADD always follows later daylight saving rules for that name" },
      { value: "C", label: "It is a synonym of DATE and cannot store a time of day" },
      { value: "D", label: "It stores UTC internally, and operations are performed in the current session's time zone, which is controlled by the TIMEZONE session parameter" },
    ],
    correct: ["D"],
    explanation:
      "Official documentation states that TIMESTAMP_LTZ internally stores UTC values, and that all operations are performed in the current session's time zone, controlled by the TIMEZONE session parameter. The same stored instant can therefore display differently if you change the session time zone. Wallclock-only behavior is TIMESTAMP_NTZ. Storing an offset rather than a named zone is the TIMESTAMP_TZ caveat.",
  },
  {
    id: "q6",
    kind: "tf",
    prompt:
      "True or false: Official documentation lists STRING and TEXT as synonyms of VARCHAR.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official string-type documentation lists STRING, TEXT, VARCHAR2, NVARCHAR, and several other names as synonymous with VARCHAR. In SQL DDL, VARCHAR with no length defaults to 16,777,216.",
  },
  {
    id: "q7",
    kind: "single",
    prompt:
      "You need to convert a string that might not be numeric, and you do not want the query to fail on a bad value. Which official function is designed for that?",
    options: [
      { value: "A", label: "CAST, which official documentation states will return NULL for every invalid input" },
      { value: "B", label: "TRY_CAST, or a matching TRY_* function, which returns NULL when the conversion is not possible" },
      { value: "C", label: "TYPEOF, which converts the value and also reports whether it was valid" },
      { value: "D", label: "SYSTEM$PIPE_STATUS, which validates numeric strings during a load" },
    ],
    correct: ["B"],
    explanation:
      "Official conversion documentation supports TRY_CAST, and matching TRY_* functions, which return NULL instead of failing when a conversion is not possible. CAST and :: raise an error if the conversion cannot be performed. TYPEOF reports the type of an expression; it does not convert dirty strings.",
  },
  {
    id: "q8",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements are correct?",
    options: [
      {
        value: "A",
        label: "VARIANT, OBJECT, and ARRAY are official semi-structured types for nested data such as JSON",
      },
      {
        value: "B",
        label: "DATE stores a date and a time of day, and is a synonym of TIMESTAMP_NTZ",
      },
      {
        value: "C",
        label: "DATE stores a date with no time element. If a timestamp is used as a DATE input, the time is truncated",
      },
      {
        value: "D",
        label: "BOOLEAN is stored as VARCHAR(5) and cannot be NULL",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Official documentation describes VARIANT, OBJECT, and ARRAY as semi-structured types, and DATE as a type that stores a date with no time element. Accepted TIMESTAMP inputs are valid for DATE, but the TIME information is truncated. DATETIME, not DATE, is a synonym of TIMESTAMP_NTZ. BOOLEAN stores TRUE, FALSE, or NULL.",
  },
  {
    id: "q9",
    kind: "single",
    prompt:
      "Why can DATEADD(MONTH, 6, a January TIMESTAMP_TZ value) keep a -0800 offset even if the session time zone is America/Los_Angeles, which is on -0700 in July?",
    options: [
      { value: "A", label: "TIMESTAMP_TZ ignores offsets completely and always displays UTC" },
      { value: "B", label: "DATEADD is not supported on TIMESTAMP_TZ columns" },
      { value: "C", label: "Official documentation states that TIMESTAMP_TZ stores the offset at creation time, not the named time zone, so later daylight saving rules for that zone are not applied to the stored offset" },
      { value: "D", label: "The session TIMEZONE parameter cannot be America/Los_Angeles" },
    ],
    correct: ["C"],
    explanation:
      "Official documentation states that TIMESTAMP_TZ currently stores only the offset of a time zone at the moment the value is created, not the named zone. A January value created in America/Los_Angeles stores -0800, and adding six months keeps -0800 even though that zone is on -0700 in July.",
  },
  {
    id: "q10",
    kind: "tf",
    prompt:
      "True or false: Official documentation lists DECIMAL, DEC, and NUMERIC as synonyms of NUMBER.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official numeric-type documentation lists DECIMAL, DEC, and NUMERIC as synonymous with NUMBER. They use the same precision and scale rules, including the NUMBER(38, 0) default.",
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

export default function Lesson41Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 4.1 Quiz: Snowflake Data Types"
      summary="Ten harder, certification-style questions on NUMBER and INTEGER synonyms, FLOAT, VARCHAR, the three TIMESTAMP variations, and conversion. Answers stay hidden until you submit."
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
            { title: "Lesson 4.1: Snowflake Data Types", site: "Course page", href: LESSON },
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
