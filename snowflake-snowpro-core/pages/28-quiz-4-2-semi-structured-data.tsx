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
  "27-lesson-4-2-semi-structured-data.html";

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
      "What is the official maximum size of a VARIANT value?",
    options: [
      { value: "A", label: "16 MB of uncompressed data, with no official overhead caveat" },
      { value: "B", label: "8,388,608 bytes, the same default as BINARY" },
      { value: "C", label: "16,777,216 characters, the same default as VARCHAR in SQL DDL" },
      { value: "D", label: "Up to 128 MB of uncompressed data, though internal overhead usually makes the practical limit smaller" },
    ],
    correct: ["D"],
    explanation:
      "Official semi-structured type documentation states that a VARIANT value can have a maximum size of up to 128 MB of uncompressed data, and that in practice the maximum is usually smaller because of internal overhead. Do not rely on an older 16 MB figure.",
  },
  {
    id: "q2",
    kind: "tf",
    prompt:
      "True or false: When you traverse a VARIANT column, the column name is case-insensitive, but semi-structured element names are case-sensitive.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official querying documentation states that the column name is case-insensitive, but element names are case-sensitive. src:salesperson.name and SRC:salesperson.name are equivalent, but SRC:Salesperson.Name is not.",
  },
  {
    id: "q3",
    kind: "single",
    prompt:
      "You select src:dealership from a VARIANT column and the result appears in double quotes. What does official documentation say is happening?",
    options: [
      { value: "A", label: "The colon operator returns VARCHAR, and the quotes are part of the stored JSON key" },
      { value: "B", label: "The colon, dot, and bracket operators always return VARIANT values, so a string still displays in quotes until you cast it, for example src:dealership::VARCHAR" },
      { value: "C", label: "PARSE_JSON always stores every field as a quoted VARCHAR, and CAST cannot remove the quotes" },
      { value: "D", label: "The quotes mean the path was invalid, so Snowflake returned a SQL NULL" },
    ],
    correct: ["B"],
    explanation:
      "Official documentation states that the colon operator and the subsequent dot and bracket operators always return VARIANT values. VARCHAR, DATE, TIME, and TIMESTAMP values retrieved from VARIANT are surrounded by double quotes by default. Cast them to the underlying type to remove the quotes and to do arithmetic.",
  },
  {
    id: "q4",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements are correct?",
    options: [
      {
        value: "A",
        label: "In a semi-structured OBJECT, each key is a VARCHAR value and each value is a VARIANT value",
      },
      {
        value: "B",
        label: "A semi-structured ARRAY must be declared with a fixed length and a non-VARIANT element type" ,
      },
      {
        value: "C",
        label: "FLATTEN OUTER defaults to FALSE, so input rows that cannot be expanded are omitted from the output",
      },
      {
        value: "D",
        label: "FLATTEN RECURSIVE defaults to TRUE and always expands every nested element",
      },
    ],
    correct: ["A", "C"],
    explanation:
      "Official documentation states that OBJECT keys are VARCHAR and OBJECT values are VARIANT, that FLATTEN OUTER defaults to FALSE and omits rows that cannot be expanded, and that RECURSIVE defaults to FALSE. Semi-structured arrays store VARIANT elements, are not fixed in size, and do not use a declared non-VARIANT element type.",
  },
  {
    id: "q5",
    kind: "single",
    prompt:
      "You need to flatten a vehicle array and then flatten an extras array that lives inside each vehicle object. What does official documentation recommend?",
    options: [
      { value: "A", label: "Use two independent TABLE(FLATTEN(...)) calls in the FROM clause, because later FLATTEN calls can always see earlier VALUE columns" },
      { value: "B", label: "Use COPY INTO with WHERE and FLATTEN, because that is supported during a load" },
      { value: "C", label: "Use LATERAL FLATTEN so each later FLATTEN can reference the output of the previous one" },
      { value: "D", label: "FLATTEN cannot be used on nested arrays; you must store extras as a VARCHAR column first" },
    ],
    correct: ["C"],
    explanation:
      "Official documentation states that, for a single-level array, TABLE(FLATTEN(...)) and LATERAL FLATTEN(...) produce the same result, but that for nested structures where you chain several FLATTEN calls you should use LATERAL so a later FLATTEN can reference the output of the earlier one. COPY INTO a table does not support FLATTEN during a load.",
  },
  {
    id: "q6",
    kind: "tf",
    prompt:
      "True or false: PARSE_JSON('null') returns a SQL NULL, just as PARSE_JSON(NULL) does.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["false"],
    explanation:
      "Official documentation states that if the input to PARSE_JSON is SQL NULL, the output is also SQL NULL, but if the input string is the JSON token null, the result is a VARIANT null, a real value used to represent a null in semi-structured data, and it compares as equal to itself.",
  },
  {
    id: "q7",
    kind: "single",
    prompt:
      "Official considerations documentation recommends flattening OBJECT and key data into relational columns when the semi-structured data includes:",
    options: [
      { value: "A", label: "Dates and timestamps, especially non-ISO 8601 values stored as strings, numbers stored inside strings, or arrays" },
      { value: "B", label: "Only native JSON strings and numbers, because those cannot be stored in VARIANT" },
      { value: "C", label: "Any JSON document smaller than 16 MB" },
      { value: "D", label: "Only XML documents, because JSON must stay in VARIANT forever" },
    ],
    correct: ["A"],
    explanation:
      "Official documentation recommends flattening into relational columns when the data includes dates and timestamps, especially non-ISO 8601 values stored as strings, numbers within strings, or arrays. Non-native JSON dates and timestamps are stored as strings in VARIANT, which can be slower and use more space than typed columns. If you are not yet sure how you will query the data, official guidance is to store it in VARIANT for now.",
  },
  {
    id: "q8",
    kind: "multi",
    choose: 2,
    prompt: "Which two official statements about extracting and flattening values are correct?",
    options: [
      {
        value: "A",
        label: "The FLATTEN INDEX column is always the object key, and KEY is always the array index",
      },
      {
        value: "B",
        label: "The FLATTEN INDEX column is the array index, or NULL when the value is not an array element",
      },
      {
        value: "C",
        label: "GET_PATH cannot be used when a colon path exists, because the two syntaxes return different types",
      },
      {
        value: "D",
        label: "src:vehicle[0].make and GET_PATH(src, 'vehicle[0].make') produce the same result for a regular path",
      },
    ],
    correct: ["B", "D"],
    explanation:
      "Official FLATTEN output lists INDEX as the array index, or NULL when the value is not an array element, and KEY as the object key. Official querying documentation states that colon path syntax and GET_PATH produce the same result for a regular path, and that GET and GET_PATH help when a path is irregular.",
  },
  {
    id: "q9",
    kind: "tf",
    prompt:
      "True or false: If the input to PARSE_JSON is SQL NULL, official documentation states that the output is also SQL NULL.",
    options: [
      { value: "true", label: "True" },
      { value: "false", label: "False" },
    ],
    correct: ["true"],
    explanation:
      "Official documentation states that if the input is NULL, the output is also NULL. That is different from PARSE_JSON of the string null, which produces a VARIANT null value.",
  },
  {
    id: "q10",
    kind: "single",
    prompt:
      "Which official statement about a semi-structured ARRAY is correct?",
    options: [
      { value: "A", label: "Each element must be declared as INTEGER, VARCHAR, or another non-VARIANT type" },
      { value: "B", label: "The array length must be specified in the column definition, and it cannot grow" },
      { value: "C", label: "Each element is a VARIANT value, the array is declared without a fixed number of elements, and it can grow dynamically" },
      { value: "D", label: "Array indexes are 1-based, so the first element is array[1]" },
    ],
    correct: ["C"],
    explanation:
      "Official documentation states that each value in a semi-structured array is VARIANT, that a Snowflake array is declared without specifying the number of elements, that it can grow dynamically, and that Snowflake does not currently support fixed-size arrays of this kind. Indexes are 0-based.",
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

export default function Lesson42Quiz() {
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
      title="SnowPro Core COF-C03 · Lesson 4.2 Quiz: Semi-structured Data"
      summary="Ten harder, certification-style questions on VARIANT, OBJECT, ARRAY, path syntax, CAST, and FLATTEN. Answers stay hidden until you submit."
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
            { title: "Lesson 4.2: Semi-structured Data", site: "Course page", href: LESSON },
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
