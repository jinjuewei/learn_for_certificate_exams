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
const LESSON_34 =
  "21-lesson-3-4-unloading-data.html";
const QUIZ_34 =
  "22-quiz-3-4-unloading-data.html";
const QUIZ_35 =
  "24-quiz-3-5-data-transformation.html";
const LESSON_41 =
  "25-lesson-4-1-snowflake-data-types.html";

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

export default function Lesson35() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 3.5: Data Transformation"
      summary="Module 3, Lesson 5. Intermediate, about 90–120 minutes including labs. COPY transformations versus SQL DML, CTAS, MERGE, table streams as change tracking, and tasks that process those changes on a schedule."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "Where transformation happens", id: "where" },
          { label: "COPY transformations and SQL DML", id: "dml" },
          { label: "Streams and change tracking", id: "streams" },
          { label: "Tasks and task graphs", id: "tasks" },
          { label: "A simple official pipeline", id: "pipeline" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 3 · Lesson 5 · Transformation">
        Official documentation treats loading and transformation as related but not
        identical jobs. COPY INTO a table can apply only simple transformations as
        files land. Richer work, such as filters, joins, updates, and incremental
        processing, happens later with SQL, streams, and tasks. Official documentation
        is the primary source.
      </Callout>

      <Section heading="Where transformation happens" id="where">
        <Text>
          A common official pattern is to land files first, often into a raw table with
          bulk COPY or Snowpipe, and then transform that data into curated tables. You can
          also transform during a load, but only within the limits of a COPY SELECT list.
        </Text>
        <Text>
          Official data-pipeline documentation also describes continuous incremental
          processing: a stream records the change data capture, CDC, for a source object,
          and a task runs SQL when those changes should be applied. Dynamic tables are
          another official option for declarative pipelines. This lesson stays with the
          SQL, stream, and task building blocks that Core questions commonly test.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Introduction to data pipelines",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-pipelines-intro",
              },
              {
                title: "Transforming data during a load",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-transform",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="COPY transformations and SQL DML" id="dml">
        <Text>
          Official load-transform documentation allows a SELECT list in COPY INTO a table
          that reorders columns, omits columns, casts or converts types, and truncates
          strings. It does not support WHERE, JOIN, GROUP BY, or FLATTEN in that COPY
          statement. Those operations belong in a later SQL step, or in the query you use
          when unloading with COPY INTO a location.
        </Text>
        <Text>
          After the data is in a table, official SQL includes the usual DML and table-creation
          statements:
        </Text>
        <BulletList
          items={[
            "CREATE TABLE ... AS SELECT, CTAS, to build a new table from a query. Official syntax lives on the CREATE TABLE page.",
            "INSERT, including INSERT ... SELECT, to add rows to an existing table.",
            "UPDATE and DELETE to change or remove rows that are already loaded.",
            "MERGE to join a source to a target and apply WHEN MATCHED and WHEN NOT MATCHED actions in one statement, a common pattern for upserts.",
          ]}
        />
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "CREATE TABLE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-table",
              },
              {
                title: "MERGE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/merge",
              },
              {
                title: "INSERT",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/insert",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Streams and change tracking" id="streams">
        <Text>
          Official documentation describes a stream as an object that records change data
          capture for a source, most often a table. The stream itself does not store the
          table's data. It stores an offset, and a query of the stream returns the row-level
          changes that have occurred after that offset. Official documentation also describes
          streams on other objects, including views, directory tables, external tables, and
          dynamic tables. This lesson focuses on table streams.
        </Text>
        <Text>
          A query of a standard stream includes the source columns plus metadata columns.
          METADATA$ACTION is INSERT or DELETE. METADATA$ISUPDATE is true when an update was
          stored as a delete plus an insert for the same METADATA$ROW_ID. Those columns let
          you tell new rows, deleted rows, and updates apart when you apply the changes.
        </Text>
        <Callout tone="warning" lead="A SELECT does not consume a stream">
          Official documentation states that the stream offset advances only when the stream
          is consumed in a DML transaction. That includes INSERT, UPDATE, DELETE, MERGE,
          CREATE TABLE ... AS SELECT, and COPY INTO a location. A standalone SELECT from the
          stream, including a SELECT that you run only to inspect the changes, does not
          advance the offset.
        </Callout>
        <Text>
          Two official stream options are worth remembering. APPEND_ONLY tracks inserts only,
          which is lighter when the source is insert-only. SHOW_INITIAL_ROWS, used when you
          create the stream, can include the current rows as an initial snapshot. If more than
          one process must read the same changes, official documentation states that each
          consumer needs its own stream. One stream cannot safely be shared by independent
          consumers, because the first consumer to run a consuming DML advances the offset.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Streams",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/streams-intro",
              },
              {
                title: "CREATE STREAM",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-stream",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Tasks and task graphs" id="tasks">
        <Text>
          A task is a schema object that runs a SQL statement, or a procedure call, on a
          schedule or after another task. Official documentation states that a newly created
          task is created in a suspended state. You must run ALTER TASK ... RESUME before it
          will run on its schedule.
        </Text>
        <Text>
          SCHEDULE can be a number of minutes or a USING CRON expression. A task can use a
          virtual warehouse that you name, or serverless task compute, which official syntax
          configures with parameters such as USER_TASK_MANAGED_INITIAL_WAREHOUSE_SIZE when you
          omit a warehouse. A WHEN clause can skip a scheduled run when a condition is false.
          SYSTEM$STREAM_HAS_DATA is the official function commonly used there, so a task that
          processes a stream does not start compute when the stream is empty.
        </Text>
        <Text>
          Task graphs use AFTER to make one or more child tasks run when a predecessor
          finishes. Official documentation states that child tasks do not have their own
          schedule. The root task's schedule starts the graph. EXECUTE TASK runs a task
          immediately, which is useful in labs and for a one-time catch-up. To change most
          task properties, official documentation requires you to suspend the task first.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Tasks",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/tasks-intro",
              },
              {
                title: "CREATE TASK",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-task",
              },
              {
                title: "SYSTEM$STREAM_HAS_DATA",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/system_stream_has_data",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="A simple official pipeline" id="pipeline">
        <Text>
          Official pipeline documentation describes landing data continuously, then applying
          incremental SQL. A Core-sized version of that pattern is:
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "files",
              label: "New files",
              detail: "Snowpipe or a scheduled COPY INTO",
              series: 0,
            },
            {
              id: "raw",
              label: "Raw table",
              series: 1,
            },
            {
              id: "st",
              label: "Stream",
              detail: "Only the new or changed rows; updates are DELETE + INSERT",
              series: 1,
            },
            {
              id: "task",
              label: "Task",
              detail: "Created suspended; resume only when you intend it to run",
              series: 2,
            },
            {
              id: "curated",
              label: "Curated table",
              detail: "INSERT, MERGE, or CTAS from the stream",
              series: 2,
            },
          ]}
          edges={[
            { from: "files", to: "raw" },
            { from: "raw", to: "st" },
            { from: "st", to: "task" },
            { from: "task", to: "curated" },
          ]}
        />
        <NumberedList
          items={[
            "Load new files into a raw table with Snowpipe or a scheduled COPY INTO.",
            "Create a stream on the raw table to see only the new or changed rows.",
            "Create a task that, when SYSTEM$STREAM_HAS_DATA is true, runs INSERT, MERGE, or CTAS logic into a curated table.",
            "Resume the task only when you intend it to run. A resumed task will execute on its schedule.",
          ]}
        />
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Introduction to data pipelines",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-pipelines-intro",
              },
              {
                title: "EXECUTE TASK",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/execute-task",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Callout tone="warning" lead="Lab context and a scheduling warning">
          Use warehouse CORE_LEARN_WH, database CORE_LEARN_DB, and schema LAB. The stream
          lab is safe to run. The task statements are shown as reference SQL. If you create
          and resume a task, it can run on its schedule and consume credits. Prefer EXECUTE
          TASK for a one-time test, then drop or suspend the task.
        </Callout>
        <Section heading="Lab 1 · Transform with CTAS and MERGE">
          <SqlBlock>
            {`USE WAREHOUSE CORE_LEARN_WH;
USE DATABASE CORE_LEARN_DB;
USE SCHEMA LAB;

CREATE OR REPLACE TABLE taxi_curated AS
SELECT
  VENDORID,
  CAST(FARE_AMOUNT AS NUMBER(10, 2)) AS fare_amount
FROM TAXI_LARGE
WHERE FARE_AMOUNT IS NOT NULL
LIMIT 100;

CREATE OR REPLACE TABLE taxi_updates (
  VENDORID NUMBER,
  fare_amount NUMBER(10, 2)
);

INSERT INTO taxi_updates VALUES (1, 12.50);

MERGE INTO taxi_curated t
USING taxi_updates s
  ON t.VENDORID = s.VENDORID
WHEN MATCHED THEN
  UPDATE SET t.fare_amount = s.fare_amount
WHEN NOT MATCHED THEN
  INSERT (VENDORID, fare_amount) VALUES (s.VENDORID, s.fare_amount);

SELECT * FROM taxi_curated ORDER BY VENDORID LIMIT 20;`}
          </SqlBlock>
        </Section>
        <Section heading="Lab 2 · Consume a stream with DML, not with SELECT">
          <SqlBlock>
            {`CREATE OR REPLACE TABLE taxi_raw (id NUMBER, note STRING);
CREATE OR REPLACE TABLE taxi_applied (id NUMBER, note STRING);
CREATE OR REPLACE STREAM taxi_raw_stream ON TABLE taxi_raw;

INSERT INTO taxi_raw VALUES (1, 'first'), (2, 'second');

-- Inspection only: this SELECT does not advance the stream offset.
SELECT
  id,
  note,
  METADATA$ACTION,
  METADATA$ISUPDATE,
  METADATA$ROW_ID
FROM taxi_raw_stream;

-- Consuming DML: the offset advances when this transaction commits.
INSERT INTO taxi_applied
SELECT id, note
FROM taxi_raw_stream
WHERE METADATA$ACTION = 'INSERT';

-- In a new transaction, the stream should now have no pending rows.
SELECT * FROM taxi_raw_stream;`}
          </SqlBlock>
        </Section>
        <Section heading="Lab 3 · Optional task syntax (keep it suspended unless you intend a run)">
          <SqlBlock>
            {`-- Reference SQL. Do not RESUME unless you want the schedule to fire.
-- CREATE OR REPLACE TASK taxi_apply_task
--   WAREHOUSE = CORE_LEARN_WH
--   SCHEDULE = '60 MINUTE'
--   WHEN SYSTEM$STREAM_HAS_DATA('taxi_raw_stream')
-- AS
-- INSERT INTO taxi_applied
-- SELECT id, note
-- FROM taxi_raw_stream
-- WHERE METADATA$ACTION = 'INSERT';
--
-- EXECUTE TASK taxi_apply_task;
-- ALTER TASK taxi_apply_task SUSPEND;
-- DROP TASK IF EXISTS taxi_apply_task;`}
          </SqlBlock>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "ALTER TASK",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/alter-task",
              },
              {
                title: "UPDATE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/update",
              },
              {
                title: "DELETE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/delete",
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
              "Can COPY INTO a table filter with WHERE or flatten JSON?",
              "No. Official COPY transformations are limited to the SELECT list: reorder, omit, cast, or truncate",
            ],
            [
              "You selected from a stream and later saw the same rows again",
              "A standalone SELECT does not advance the offset. Only a consuming DML transaction does",
            ],
            [
              "Which statements consume a stream?",
              "INSERT, UPDATE, DELETE, MERGE, CTAS, and COPY INTO a location, when the stream is read in that transaction",
            ],
            [
              "Two jobs share one stream and one of them misses changes",
              "Each consumer needs its own stream. The first consuming DML advances the shared offset",
            ],
            [
              "A new task never runs",
              "Tasks are created SUSPENDED. You must ALTER TASK ... RESUME, or use EXECUTE TASK for a one-time run",
            ],
            [
              "A child task has SCHEDULE = '5 MINUTE'",
              "Child tasks in a task graph do not have their own schedule. AFTER attaches them to a predecessor",
            ],
            [
              "A scheduled task starts a warehouse when the stream is empty",
              "Add WHEN SYSTEM$STREAM_HAS_DATA so the task can skip empty runs",
            ],
          ]}
        />
        <Section heading="Additional traps">
          <NumberedList
            items={[
              "METADATA$ACTION values are INSERT and DELETE. Updates appear as a delete plus an insert, with METADATA$ISUPDATE true.",
              "APPEND_ONLY streams track inserts only.",
              "Resume a task only when you intend it to run. A resumed task follows its schedule and uses compute.",
              "Official documentation often requires a task to be suspended before you change its properties.",
            ]}
          />
        </Section>
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          numbered
          links={[
            {
              title: "Transforming data during a load",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-transform",
            },
            {
              title: "Introduction to data pipelines",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-pipelines-intro",
            },
            {
              title: "Streams",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/streams-intro",
            },
            {
              title: "Tasks",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/tasks-intro",
            },
            {
              title: "CREATE TABLE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-table",
            },
            {
              title: "INSERT",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/insert",
            },
            {
              title: "UPDATE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/update",
            },
            {
              title: "DELETE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/delete",
            },
            {
              title: "MERGE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/merge",
            },
            {
              title: "CREATE STREAM",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-stream",
            },
            {
              title: "CREATE TASK",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-task",
            },
            {
              title: "ALTER TASK",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/alter-task",
            },
            {
              title: "EXECUTE TASK",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/execute-task",
            },
            {
              title: "SYSTEM$STREAM_HAS_DATA",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/system_stream_has_data",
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
            "Contrast simple COPY transformations with later SQL that can filter, join, and aggregate.",
            "Use CTAS, INSERT, UPDATE, DELETE, and MERGE, including WHEN MATCHED and WHEN NOT MATCHED.",
            "Explain that a stream stores an offset, not a copy of the table, and name the metadata columns.",
            "State that only a consuming DML transaction advances the offset, and that SELECT does not.",
            "Give each consumer its own stream, and recognize APPEND_ONLY and SHOW_INITIAL_ROWS.",
            "Create tasks in a suspended state, resume them only on purpose, and schedule them with minutes or cron.",
            "Use WHEN SYSTEM$STREAM_HAS_DATA, AFTER for child tasks, and EXECUTE TASK for a one-time run.",
            "Describe a simple official pipeline: land files, track changes with a stream, apply them with a task.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 3.5 quiz, then continue to Lesson 4.1 on
          Snowflake data types.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 3.5 quiz: Data Transformation",
              site: "Course page",
              href: QUIZ_35,
            },
            {
              title: "Lesson 4.1: Snowflake Data Types",
              site: "Course page",
              href: LESSON_41,
            },
            {
              title: "Lesson 3.4 quiz: Unloading Data",
              site: "Course page",
              href: QUIZ_34,
            },
            {
              title: "Lesson 3.4: Unloading Data",
              site: "Course page",
              href: LESSON_34,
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
