import {
  Page,
  Section,
  Text,
  Callout,
  Table,
  BulletList,
  NumberedList,
  LinkCards,
  TableOfContents,
  Diagram,
  useGrokTheme,
} from "grok/canvas";

const HUB =
  "00-hub.html";
const LESSON_35 =
  "23-lesson-3-5-data-transformation.html";
const QUIZ_35 =
  "24-quiz-3-5-data-transformation.html";
const QUIZ_41 =
  "26-quiz-4-1-snowflake-data-types.html";
const LESSON_42 =
  "27-lesson-4-2-semi-structured-data.html";

function SqlBlock({ children }: { children: string }) {
  const theme = useGrokTheme();
  return (
    <pre
      style={{
        margin: 0,
        padding: 12,
        overflowX: "auto",
        fontFamily: theme.font.mono,
        fontSize: theme.font.code.fontSize,
        lineHeight: theme.font.code.lineHeight,
        background: theme.bg.subtle,
        color: theme.text.primary,
        borderRadius: theme.radius.md,
        border: `1px solid ${theme.border.subtle}`,
        whiteSpace: "pre",
      }}
    >
      {children}
    </pre>
  );
}

export default function Lesson41() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 4.1: Snowflake Data Types"
      summary="Module 4, Lesson 1. Intermediate, about 75–100 minutes including labs. Official structured types: NUMBER and INTEGER synonyms, FLOAT versus DECFLOAT, VARCHAR and BINARY defaults, DATE and the three TIMESTAMP variations, BOOLEAN, conversion, and a short teaser for semi-structured types."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "How Snowflake types work", id: "overview" },
          { label: "Numeric types", id: "numeric" },
          { label: "Text and binary types", id: "text" },
          { label: "Date, time, and timestamp types", id: "datetime" },
          { label: "BOOLEAN and a semi-structured teaser", id: "other" },
          { label: "Conversion", id: "conversion" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 4 · Lesson 1 · Data types">
        Official documentation groups Snowflake types into numeric, string and binary,
        date and time, logical, and semi-structured families. This lesson stays with the
        structured types you will see most often on Core questions. VARIANT, OBJECT, and
        ARRAY are introduced only as a pointer to Lesson 4.2. Official documentation is
        the primary source.
      </Callout>

      <Section heading="How Snowflake types work" id="overview">
        <Text>
          When you create a table, every column has a data type that controls what values
          it can store and how those values are compared, converted, and displayed. Official
          documentation also uses synonyms so that DDL written for other databases still
          works. For exam questions, learn the Snowflake type that a synonym maps to, not
          just the synonym name.
        </Text>
        <Text>
          DESC TABLE, or DESCRIBE TABLE, is the official way to see the resolved type of
          each column. TYPEOF and SYSTEM$TYPEOF are official functions that report the type
          of an expression. Use them in labs whenever a synonym might hide the underlying
          type.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "SQL data types",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/data-types",
              },
              {
                title: "DESCRIBE TABLE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/desc-table",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Numeric types" id="numeric">
        <Text>
          NUMBER is the official fixed-point type. It stores up to 38 digits, with an
          optional precision and scale. Precision is the total number of digits. Scale is
          the number of digits to the right of the decimal point. If you omit both, the
          official default is NUMBER(38, 0). DECIMAL, DEC, and NUMERIC are official
          synonyms of NUMBER.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "num",
              label: "NUMBER(precision, scale)",
              detail: "Default is NUMBER(38, 0). Precision does not affect storage; scale does.",
              series: 0,
            },
            {
              id: "int",
              label: "INTEGER and friends",
              detail: "Always map to NUMBER(38, 0) and cannot take p and s",
              series: 1,
            },
          ]}
          edges={[
            { from: "int", to: "num", label: "synonym" },
          ]}
        />
        <Text>
          INT, INTEGER, BIGINT, SMALLINT, TINYINT, and BYTEINT are also synonymous with
          NUMBER, except that you cannot specify precision or scale. They always default to
          NUMBER(38, 0). The different integer names exist for porting from other systems;
          they do not create smaller Snowflake integer types.
        </Text>
        <Callout lead="Precision versus scale and storage">
          Official documentation states that precision, the total number of digits, does
          not affect storage. The same value occupies the same storage in NUMBER(2, 0) and
          NUMBER(38, 0). Scale, the digits after the decimal point, does affect storage.
          The same value in NUMBER(10, 5) can consume more space than in NUMBER(5, 0).
        </Callout>
        <Text>
          FLOAT, FLOAT4, and FLOAT8 are all treated as 64-bit IEEE 754 floating-point
          numbers, with approximately 15 digits of precision. DOUBLE, DOUBLE PRECISION, and
          REAL are official synonyms of FLOAT. FLOAT supports the special values NaN,
          inf, and -inf. Official comparison semantics differ from IEEE 754 in two exam-
          relevant ways: in Snowflake, NaN equals NaN, and NaN is greater than any other
          FLOAT value, including infinity.
        </Text>
        <Text>
          DECFLOAT is a newer official exact decimal-float type. It stores up to 38
          significant digits and uses a dynamic base-10 exponent, so it can represent a
          much wider range than FLOAT without binary approximation. For Core study, know
          that it exists and that it is the exact alternative when FLOAT's approximation is
          not acceptable. Do not try to memorize every DECFLOAT limitation in this lesson.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Numeric data types",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/data-types-numeric",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Text and binary types" id="text">
        <Text>
          VARCHAR holds Unicode UTF-8 characters. When you declare VARCHAR in SQL DDL and
          omit a length, official documentation states that the default is 16,777,216. You
          can also specify a larger character maximum, up to 134,217,728 characters, but a
          VARCHAR value is still limited to a maximum of 134,217,728 bytes (128 MB). STRING,
          TEXT, VARCHAR2, NVARCHAR, and several other names are official synonyms of
          VARCHAR.
        </Text>
        <Text>
          CHAR, CHARACTER, and NCHAR are also synonymous with VARCHAR, except that if you
          omit a length, the official default is CHAR(1). Official documentation states that
          Snowflake does not space-pad CHAR values to the declared length.
        </Text>
        <Text>
          A VARCHAR column consumes storage only for the data that is actually stored, and
          official documentation states that there is no performance difference between
          VARCHAR(134217728) and a smaller declared length. Choose a length when a tool or
          a downstream system needs a size cap, not because you expect a storage or speed
          win inside Snowflake.
        </Text>
        <Text>
          BINARY stores a sequence of bytes, not Unicode characters. Official documentation
          states that the maximum length is 64 MB (67,108,864 bytes). If you omit a length,
          the default is 8,388,608 bytes. VARBINARY is synonymous with BINARY.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "String and binary data types",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/data-types-text",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Date, time, and timestamp types" id="datetime">
        <Text>
          DATE stores a date with no time element. TIME stores a time of day, with an
          optional precision from 0 (seconds) to 9 (nanoseconds). The official default
          precision for TIME is 9.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "date",
              label: "DATE",
              detail: "Date only; a timestamp passed in is truncated",
              series: 0,
            },
            {
              id: "ntz",
              label: "TIMESTAMP_NTZ",
              detail: "Wall-clock time, no time zone",
              series: 1,
            },
            {
              id: "ltz",
              label: "TIMESTAMP_LTZ",
              detail: "Stored in UTC, shown in the session time zone",
              series: 1,
            },
            {
              id: "tz",
              label: "TIMESTAMP_TZ",
              detail: "Includes a time-zone offset",
              series: 2,
            },
          ]}
          edges={[
            { from: "date", to: "ntz", dashed: true },
            { from: "ntz", to: "ltz", dashed: true },
            { from: "ltz", to: "tz", dashed: true },
          ]}
        />
        <Table
          columns={["Type", "What official documentation stores", "Exam note"]}
          rows={[
            [
              "TIMESTAMP_NTZ",
              "Wallclock time, with no time zone",
              "Default mapping for the TIMESTAMP alias. DATETIME is a synonym",
            ],
            [
              "TIMESTAMP_LTZ",
              "UTC internally; operations use the session TIMEZONE parameter",
              "The same stored instant displays differently if you change the session time zone",
            ],
            [
              "TIMESTAMP_TZ",
              "UTC plus a time zone offset",
              "Stores the offset, not the named time zone, so daylight saving time is a common trap",
            ],
          ]}
        />
        <Text>
          TIMESTAMP itself is not a type that is stored in tables. Official documentation
          describes it as a user-specified alias that maps to one of the three TIMESTAMP_*
          variations, controlled by the TIMESTAMP_TYPE_MAPPING session parameter. The
          official default is TIMESTAMP_NTZ. All timestamp variations, and the TIMESTAMP
          alias, also support an optional precision from 0 to 9, with a default of 9.
        </Text>
        <Callout tone="warning" lead="TIMESTAMP_TZ stores an offset, not a zone name">
          Official documentation states that TIMESTAMP_TZ currently stores only the offset
          of a time zone at the moment the value is created, not the named zone. If you
          convert a January value in America/Los_Angeles, the stored offset is -0800. Adding
          six months keeps -0800, even though Los Angeles is on -0700 in July. That is a
          frequent exam and real-world trap.
        </Callout>
        <Text>
          Official documentation also describes interval data types that can be stored in
          columns, and interval constants that you can add to or subtract from dates and
          timestamps. Interval constants are not themselves a column type. For Core study in
          this lesson, know that those official interval features exist, and keep your
          focus on DATE, TIME, and the three TIMESTAMP variations.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Date and time data types",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/data-types-datetime",
              },
              {
                title: "TIMESTAMP_TYPE_MAPPING parameter",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/parameters#label-timestamp-type-mapping",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="BOOLEAN and a semi-structured teaser" id="other">
        <Text>
          BOOLEAN is the official logical type. It stores TRUE, FALSE, or NULL. Official
          conversion rules accept a set of string and numeric equivalents, which you should
          confirm on the logical-types page if a question gives a specific literal.
        </Text>
        <Text>
          VARIANT, OBJECT, and ARRAY are official semi-structured types. They are the right
          place to store JSON and similar nested data, and they are the subject of Lesson
          4.2. For this lesson, it is enough to know that they exist and that they are not
          a substitute for NUMBER, VARCHAR, or DATE when the value has a stable structured
          type.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Logical data types",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/data-types-logical",
              },
              {
                title: "Semi-structured data types",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/data-types-semistructured",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Conversion" id="conversion">
        <Text>
          Official documentation supports explicit conversion with CAST, the :: operator,
          and type-specific functions such as TO_NUMBER, TO_VARCHAR, and TO_TIMESTAMP.
          TRY_CAST, and the matching TRY_* functions, return NULL instead of failing when a
          conversion is not possible. That is the official way to handle dirty values
          without aborting a query.
        </Text>
        <Text>
          Implicit conversion also occurs in many expressions, but official conversion
          rules are not unlimited. If a question gives two types, prefer an explicit CAST
          or ::, and check the official conversion chart when you need to know whether a
          particular pair is allowed.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Data type conversion",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/data-type-conversion",
              },
              {
                title: "Conversion functions",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions-conversion",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Callout lead="Lab context">
          Use warehouse CORE_LEARN_WH, database CORE_LEARN_DB, and schema LAB. DESC TABLE
          is the official way to see how synonyms are stored.
        </Callout>
        <Section heading="Lab 1 · Declare types and inspect the resolved forms">
          <SqlBlock>
            {`USE WAREHOUSE CORE_LEARN_WH;
USE DATABASE CORE_LEARN_DB;
USE SCHEMA LAB;

CREATE OR REPLACE TABLE core_types_lab (
  n_default NUMBER,
  n_scaled NUMBER(10, 2),
  i_int INTEGER,
  f_float FLOAT,
  d_double DOUBLE,
  v_default VARCHAR,
  v_short VARCHAR(20),
  c_default CHAR,
  b_flag BOOLEAN,
  d_date DATE,
  t_time TIME,
  ts_default TIMESTAMP,
  ts_ntz TIMESTAMP_NTZ,
  ts_ltz TIMESTAMP_LTZ,
  ts_tz TIMESTAMP_TZ
);

DESC TABLE core_types_lab;`}
          </SqlBlock>
          <Text>
            Expect NUMBER to appear as NUMBER(38,0), INTEGER as NUMBER(38,0), DOUBLE as
            FLOAT, VARCHAR with no length as VARCHAR(16777216), CHAR with no length as
            VARCHAR(1), and TIMESTAMP as TIMESTAMP_NTZ(9) unless you changed
            TIMESTAMP_TYPE_MAPPING.
          </Text>
        </Section>
        <Section heading="Lab 2 · Conversion, TRY_CAST, and timestamp mapping">
          <SqlBlock>
            {`SELECT
  TYPEOF(1) AS typeof_int_literal,
  TYPEOF(1.23) AS typeof_decimal_literal,
  1.23::NUMBER(10, 2) AS cast_number,
  TRY_CAST('not-a-number' AS NUMBER) AS try_cast_fails_to_null,
  CURRENT_TIMESTAMP AS current_ts_ltz_context,
  CURRENT_TIMESTAMP::TIMESTAMP_NTZ AS as_ntz,
  '2024-01-01 12:00:00'::TIMESTAMP_TZ AS jan_tz;

-- Optional: see how a TZ offset is retained after DATEADD.
SELECT DATEADD(MONTH, 6, '2024-01-01 12:00:00'::TIMESTAMP_TZ) AS plus_six_months;`}
          </SqlBlock>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "TYPEOF",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/typeof",
              },
              {
                title: "TRY_CAST",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/try_cast",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Exam tips and traps" id="exam-tips">
        <Table
          columns={["Exam scenario", "Key concept"]}
          rows={[
            [
              "INTEGER looks like a 4-byte type",
              "INT and the other integer names all map to NUMBER(38, 0). You cannot specify p and s",
            ],
            [
              "NUMBER(2,0) versus NUMBER(38,0) storage",
              "Precision does not affect storage. Scale does",
            ],
            [
              "DOUBLE versus FLOAT",
              "DOUBLE, DOUBLE PRECISION, and REAL are synonyms of FLOAT, all 64-bit, about 15 digits",
            ],
            [
              "VARCHAR with no length",
              "In SQL DDL the official default is 16,777,216. CHAR with no length defaults to 1",
            ],
            [
              "A TIMESTAMP column in DESC TABLE",
              "TIMESTAMP is an alias. The default mapping is TIMESTAMP_NTZ, controlled by TIMESTAMP_TYPE_MAPPING",
            ],
            [
              "Adding six months to a January TIMESTAMP_TZ",
              "The stored offset is kept, even if the named zone would have changed for daylight saving time",
            ],
            [
              "CAST of a dirty string fails the query",
              "TRY_CAST and TRY_* functions return NULL instead of erroring",
            ],
          ]}
        />
        <Section heading="Additional traps">
          <NumberedList
            items={[
              "STRING and TEXT are synonyms of VARCHAR, not separate types with different Unicode behavior.",
              "BINARY defaults to 8,388,608 bytes if you omit a length, and its official maximum is 64 MB.",
              "Snowflake FLOAT treats NaN as equal to NaN, and as greater than every other FLOAT value, including infinity.",
              "DATE stores no time. Passing a timestamp into a DATE value truncates the time.",
              "Interval constants are for date arithmetic. They are not a substitute for declaring an interval column type.",
            ]}
          />
        </Section>
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          numbered
          links={[
            {
              title: "SQL data types",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/data-types",
            },
            {
              title: "Numeric data types",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/data-types-numeric",
            },
            {
              title: "String and binary data types",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/data-types-text",
            },
            {
              title: "Date and time data types",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/data-types-datetime",
            },
            {
              title: "Logical data types",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/data-types-logical",
            },
            {
              title: "Semi-structured data types",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/data-types-semistructured",
            },
            {
              title: "Data type conversion",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/data-type-conversion",
            },
            {
              title: "Conversion functions",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions-conversion",
            },
            {
              title: "Parameters, including TIMESTAMP_TYPE_MAPPING",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/parameters#label-timestamp-type-mapping",
            },
            {
              title: "DESCRIBE TABLE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/desc-table",
            },
            {
              title: "TYPEOF",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/typeof",
            },
            {
              title: "TRY_CAST",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/try_cast",
            },
          ]}
        />
      </Section>

      <Section heading="Knowledge checklist" id="checklist">
        <Text>
          These are the skills this lesson covers. They are a study list, not a
          live self-check.
        </Text>
        <BulletList
          items={[
            "State that NUMBER defaults to NUMBER(38, 0), and that DECIMAL and NUMERIC are synonyms.",
            "Explain that INTEGER and the other integer names always map to NUMBER(38, 0) and cannot take p and s.",
            "Recall that precision does not affect storage and that scale does.",
            "Describe FLOAT as 64-bit with about 15 digits, and name DOUBLE as a synonym. Know that DECFLOAT is the exact alternative.",
            "Give the official VARCHAR default of 16,777,216 in SQL DDL, CHAR default of 1, and BINARY default and 64 MB maximum.",
            "Contrast DATE, TIME, TIMESTAMP_NTZ, TIMESTAMP_LTZ, and TIMESTAMP_TZ, including TIMESTAMP_TYPE_MAPPING.",
            "Explain the TIMESTAMP_TZ offset versus named-zone trap around daylight saving time.",
            "Use CAST, ::, and TRY_CAST, and know that VARIANT, OBJECT, and ARRAY belong in Lesson 4.2.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 4.1 quiz, then continue to Lesson 4.2 on
          semi-structured data.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 4.1 quiz: Snowflake Data Types",
              site: "Course page",
              href: QUIZ_41,
            },
            {
              title: "Lesson 4.2: Semi-structured Data",
              site: "Course page",
              href: LESSON_42,
            },
            {
              title: "Lesson 3.5 quiz: Data Transformation",
              site: "Course page",
              href: QUIZ_35,
            },
            {
              title: "Lesson 3.5: Data Transformation",
              site: "Course page",
              href: LESSON_35,
            },
            {
              title: "SnowPro Core COF-C03 · Course Hub",
              site: "Course page",
              href: HUB,
            },
          ]}
        />
      </Section>
    </Page>
  );
}
