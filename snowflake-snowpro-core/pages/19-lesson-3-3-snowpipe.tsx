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
const LESSON_32 =
  "17-lesson-3-2-file-formats-and-bulk-loading.html";
const QUIZ_32 =
  "18-quiz-3-2-file-formats-and-bulk-loading.html";
const QUIZ_33 =
  "20-quiz-3-3-snowpipe.html";
const LESSON_34 =
  "21-lesson-3-4-unloading-data.html";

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

export default function Lesson33() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 3.3: Snowpipe"
      summary="Module 3, Lesson 3. Intermediate, about 90–120 minutes including labs. Continuous file loading with pipes, auto-ingest versus the REST API, serverless billing, load metadata, privileges, and how Snowpipe differs from bulk COPY INTO."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "What Snowpipe is for", id: "what" },
          { label: "Pipes, auto-ingest, and the REST API", id: "pipes" },
          { label: "Compute, billing, and latency", id: "cost" },
          { label: "Copy options and load metadata", id: "metadata" },
          { label: "Privileges and management", id: "privileges" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 3 · Lesson 3 · Snowpipe">
        Lesson 3.2 used a warehouse-backed COPY INTO for batch loads. Official
        documentation describes Snowpipe as the continuous alternative: a pipe holds
        a COPY INTO statement, and Snowflake-managed serverless compute runs that
        statement as files arrive. Official documentation is the primary source.
      </Callout>

      <Section heading="What Snowpipe is for" id="what">
        <Text>
          Official documentation states that Snowpipe continuously loads data from
          files into standard tables and Apache Iceberg tables as the files arrive in a
          stage. You define the load once in a pipe, a schema object that holds a COPY
          INTO statement, and Snowpipe runs that statement for every new file. New data
          is typically available for queries within minutes.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "file",
              label: "New file arrives on a stage",
              series: 0,
            },
            {
              id: "event",
              label: "Cloud storage notification",
              detail: "Used when AUTO_INGEST = TRUE; the REST API is the other path",
              series: 1,
            },
            {
              id: "pipe",
              label: "Pipe runs its COPY INTO",
              detail: "Serverless compute, not a warehouse you sized for the pipe",
              series: 1,
            },
            {
              id: "table",
              label: "Rows appear in the target table",
              detail: "Typically within minutes",
              series: 2,
            },
          ]}
          edges={[
            { from: "file", to: "event" },
            { from: "event", to: "pipe" },
            { from: "pipe", to: "table" },
          ]}
        />
        <Text>
          Official guidance says Snowpipe is a good fit when data already arrives as
          files, you want each file loaded soon after it lands, and you do not want to
          manage compute for loading. Bulk COPY with a warehouse is a better fit for a
          large one-time or scheduled batch, and for options such as FORCE and, for
          standard tables, VALIDATION_MODE. If data arrives as rows or events and you
          need it within seconds, official documentation points to Snowpipe Streaming,
          or to the Kafka connector that is built on Snowpipe Streaming. This lesson
          stays with file-based Snowpipe.
        </Text>
        <Table
          columns={["Characteristic", "Bulk COPY INTO", "Snowpipe"]}
          rows={[
            ["Data source", "Files in a stage", "Files in a stage"],
            [
              "How loading starts",
              "When you run COPY INTO, manually or on a schedule",
              "When cloud storage sends an event notification, or when your application calls the Snowpipe REST API",
            ],
            [
              "Typical latency",
              "Depends on how often you run the load",
              "Typically within a minute after Snowpipe learns about a file. Snowflake does not guarantee load latency",
            ],
            [
              "Compute",
              "A virtual warehouse that you size and manage",
              "Serverless compute that Snowflake provides and scales",
            ],
            [
              "Billing",
              "Warehouse credits for the time the warehouse runs",
              "A fixed number of credits per GB loaded",
            ],
          ]}
        />
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Snowpipe",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-snowpipe-intro",
              },
              {
                title: "Overview of data loading",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-overview",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Pipes, auto-ingest, and the REST API" id="pipes">
        <Text>
          A pipe is a named schema object that holds one COPY INTO statement. That
          statement identifies the source stage, the target table, the file format, and
          any supported copy options or simple transformations. Official documentation
          states that you cannot edit a pipe's definition. To change it, you recreate
          the pipe, which drops its load metadata.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "recreate",
              label: "Recreate the pipe",
              detail: "Drops load metadata; files may reload or be missed",
              series: 0,
            },
            {
              id: "trunc",
              label: "TRUNCATE the target table",
              detail: "Does not clear pipe load metadata",
              series: 1,
            },
            {
              id: "stale",
              label: "Paused more than 14 days",
              detail: "The pipe can become stale",
              series: 2,
            },
          ]}
          edges={[
            {
              from: "recreate",
              to: "trunc",
              label: "different effect",
              dashed: true,
            },
            {
              from: "trunc",
              to: "stale",
              dashed: true,
            },
          ]}
        />
        <Text>
          AUTO_INGEST = TRUE turns on automated loading: Snowpipe loads each new file
          when the cloud storage service reports that the file arrived. For Amazon S3,
          that uses S3 event notifications. For Google Cloud Storage or Microsoft Azure,
          the pipe references a notification integration. The official default is
          AUTO_INGEST = FALSE. To load files from your own application, leave auto-ingest
          off and call the Snowpipe REST API insertFiles endpoint with the file paths.
        </Text>
        <Callout lead="Internal stages and auto-ingest">
          Official documentation lists the REST API for named internal stages, table
          stages, and any supported external stage. Automated loading from internal
          stages is documented as a public preview and is available only for accounts
          hosted on AWS. Snowpipe does not load files from user stages or temporary
          stages.
        </Callout>
        <Text>
          With automated loading, a new pipe loads only the files that arrive after you
          set up event notifications. To load files already in the stage, official
          documentation describes ALTER PIPE ... REFRESH and other backfill procedures.
          REFRESH queues only files that were staged within the last 7 days.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "CREATE PIPE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-pipe",
              },
              {
                title: "Automate Snowpipe with cloud event notifications",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-snowpipe-auto",
              },
              {
                title: "Load data with the Snowpipe REST API",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-snowpipe-rest-overview",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Compute, billing, and latency" id="cost">
        <Text>
          Official documentation states that, in all Snowflake editions, Snowpipe charges
          a fixed number of credits per GB of data loaded, with no charge for warehouse
          time or for the number of files. Text files, such as CSV and JSON, are billed
          on their uncompressed size. Binary files, such as Parquet, Avro, and ORC, are
          billed on their size in storage, the observed size, regardless of compression.
          Check the official Snowpipe costs page and the current rate card for the credit
          figure; do not memorize a list price.
        </Text>
        <Text>
          Snowpipe is designed to load a file typically within about a minute after it
          learns about the file. Large files, and files that need significant compute to
          decompress, decrypt, or transform, take longer. Official documentation states
          that Snowflake does not guarantee load latency, and that Snowpipe generally
          loads older files first but does not guarantee load order. A recommended file
          size is roughly 100 to 250 MB compressed.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Snowpipe costs",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-snowpipe-billing",
              },
              {
                title: "PIPE_USAGE_HISTORY view",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/account-usage/pipe_usage_history",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Copy options and load metadata" id="metadata">
        <Text>
          By default, Snowpipe does not load any file that contains an error, ON_ERROR =
          SKIP_FILE, and it continues to load the other files. Bulk COPY, by contrast,
          defaults to ON_ERROR = ABORT_STATEMENT, an option that pipes do not support.
        </Text>
        <Text>
          Official documentation states that a pipe's COPY INTO statement cannot use the
          FILES or VALIDATION_MODE parameter, or the FORCE, LOAD_UNCERTAIN_FILES, ON_ERROR
          = ABORT_STATEMENT, PURGE, RETURN_FAILED_ONLY, or SIZE_LIMIT copy options.
          Simple SELECT transformations that reorder, omit, or cast columns are supported,
          as they are for bulk COPY. WHERE, FLATTEN, joins, and GROUP BY are not.
        </Text>
        <Text>
          Each pipe keeps load metadata for the files it processed in the last 14 days,
          including the path and name of each file. Snowpipe ignores any staged file whose
          path and name match a file in this record, even if the file was modified or
          failed to load. After a file's record expires, staging the same path and name
          again can duplicate data. Truncating the target table does not clear the pipe's
          load metadata. Recreating the pipe does drop that metadata.
        </Text>
        <Callout tone="warning" lead="Snowpipe metadata and bulk COPY metadata are separate">
          Bulk loads keep separate load metadata on the target table for 64 days. Official
          documentation warns you to avoid accidentally loading the same files with both
          Snowpipe and bulk COPY, because neither method ignores files that the other one
          loaded. The exception is ALTER PIPE ... REFRESH, which checks both the pipe's
          load metadata and the target table's load metadata.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Snowpipe",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-snowpipe-intro",
              },
              {
                title: "ALTER PIPE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/alter-pipe",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Privileges and management" id="privileges">
        <Text>
          Official minimum privileges include USAGE on the database and schema, CREATE
          PIPE on the schema to create a pipe, and, for the owning role, OWNERSHIP on the
          pipe, INSERT on the target table, USAGE on a named file format if one is used,
          and either USAGE on an external stage or READ on an internal stage. OPERATE is
          required to pause, resume, or refresh a pipe. MONITOR or OWNERSHIP on the pipe,
          or MONITOR EXECUTION on the account, is required to check status with
          SYSTEM$PIPE_STATUS.
        </Text>
        <Text>
          After you create a pipe, the owning role must keep those load privileges or the
          pipe cannot load files. Snowpipe loads files with the privileges of the role
          that owns the pipe, not the role that calls the REST API. The calling role needs
          USAGE on the database and schema, OPERATE on the pipe for insertFiles, and
          MONITOR on the pipe, or MONITOR EXECUTION on the account, for insertReport and
          loadHistoryScan.
        </Text>
        <Text>
          While a pipe is paused, files stay in its queue for up to 14 days. A pipe that
          stays paused longer becomes stale. Official documentation also recommends ending
          stage URLs and pipe paths with a forward slash so a path does not accidentally
          match a similarly named folder.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "SYSTEM$PIPE_STATUS",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/system_pipe_status",
              },
              {
                title: "SHOW PIPES",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/show-pipes",
              },
              {
                title: "VALIDATE_PIPE_LOAD",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/validate_pipe_load",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Text>
          These labs stay inside your account. Creating a pipe requires CREATE PIPE, plus
          the stage and table privileges listed above. Auto-ingest also needs event
          notifications and, for some clouds, a notification integration. If you cannot
          create those objects, run the SHOW and documentation-style statements you can,
          and treat the CREATE PIPE example as reference SQL.
        </Text>
        <Callout lead="Lab context">
          Use warehouse CORE_LEARN_WH, database CORE_LEARN_DB, and schema LAB. Reuse the
          named stage core_learn_stage from earlier lessons if it still exists.
        </Callout>
        <Section heading="Lab 1 · Inspect pipes and compare with bulk COPY">
          <SqlBlock>
            {`USE WAREHOUSE CORE_LEARN_WH;
USE DATABASE CORE_LEARN_DB;
USE SCHEMA LAB;

SHOW PIPES;
SHOW PIPES LIKE '%CORE%';`}
          </SqlBlock>
        </Section>
        <Section heading="Lab 2 · Optional REST-style pipe (no auto-ingest)">
          <SqlBlock>
            {`CREATE TABLE IF NOT EXISTS taxi_pipe_target LIKE TAXI_LARGE;

-- Reference only if you have CREATE PIPE and stage/table privileges.
-- AUTO_INGEST defaults to FALSE, which is what the REST API path uses.
-- CREATE OR REPLACE PIPE core_learn_taxi_pipe
--   AS
--   COPY INTO taxi_pipe_target
--   FROM @core_learn_stage/taxi_pipe/
--   FILE_FORMAT = (TYPE = CSV SKIP_HEADER = 1 FIELD_OPTIONALLY_ENCLOSED_BY = '"');
--
-- SELECT SYSTEM$PIPE_STATUS('core_learn_taxi_pipe');
-- ALTER PIPE core_learn_taxi_pipe SET PIPE_EXECUTION_PAUSED = TRUE;
-- ALTER PIPE core_learn_taxi_pipe SET PIPE_EXECUTION_PAUSED = FALSE;
-- DROP PIPE IF EXISTS core_learn_taxi_pipe;`}
          </SqlBlock>
          <Text>
            Do not add AUTO_INGEST = TRUE unless you have also configured official event
            notifications for the stage. A pipe without notifications will not see new
            files on its own.
          </Text>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "CREATE PIPE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-pipe",
              },
              {
                title: "DROP PIPE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/drop-pipe",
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
              "Snowpipe versus bulk COPY compute",
              "Snowpipe is serverless and billed per GB loaded. Bulk COPY uses a warehouse you size",
            ],
            [
              "Default ON_ERROR",
              "Pipes default to SKIP_FILE. Bulk COPY defaults to ABORT_STATEMENT, which pipes do not support",
            ],
            [
              "A corrected file with the same name is ignored",
              "Pipe load metadata is kept for 14 days and matches on path and name, even if the file changed or previously failed",
            ],
            [
              "VALIDATION_MODE or FORCE in a pipe",
              "Those options are not supported in a pipe's COPY INTO statement",
            ],
            [
              "REFRESH does not pick up a week-old backfill",
              "ALTER PIPE ... REFRESH queues only files staged within the last 7 days",
            ],
            [
              "The REST caller has no INSERT on the table, but files still load",
              "Snowpipe loads with the pipe owner's privileges, not the caller's",
            ],
            [
              "Loading from @~",
              "Snowpipe does not load files from user stages or temporary stages",
            ],
            [
              "CSV versus Parquet billing",
              "Text files are billed on uncompressed size. Parquet, Avro, and ORC are billed on observed size in storage",
            ],
          ]}
        />
        <Section heading="Additional traps">
          <NumberedList
            items={[
              "AUTO_INGEST defaults to FALSE. Automated loading requires AUTO_INGEST = TRUE and event notifications.",
              "Recreating a pipe drops its load metadata and can reload or miss files if you are not careful.",
              "Truncating the target table does not clear pipe load metadata.",
              "A pipe paused for more than 14 days can become stale.",
              "End stage and pipe paths with a forward slash so similarly named folders are not included by accident.",
            ]}
          />
        </Section>
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          numbered
          links={[
            {
              title: "Snowpipe",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-snowpipe-intro",
            },
            {
              title: "Snowpipe costs",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-snowpipe-billing",
            },
            {
              title: "Automate Snowpipe with cloud event notifications",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-snowpipe-auto",
            },
            {
              title: "Load data with the Snowpipe REST API",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-snowpipe-rest-overview",
            },
            {
              title: "CREATE PIPE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-pipe",
            },
            {
              title: "ALTER PIPE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/alter-pipe",
            },
            {
              title: "SHOW PIPES",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/show-pipes",
            },
            {
              title: "DROP PIPE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/drop-pipe",
            },
            {
              title: "SYSTEM$PIPE_STATUS",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/system_pipe_status",
            },
            {
              title: "VALIDATE_PIPE_LOAD",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/validate_pipe_load",
            },
            {
              title: "PIPE_USAGE_HISTORY view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/pipe_usage_history",
            },
            {
              title: "COPY_HISTORY function",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/copy_history",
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
            "Contrast Snowpipe with bulk COPY and with Snowpipe Streaming at a high official level.",
            "Describe a pipe as a schema object that holds a COPY INTO statement.",
            "Distinguish AUTO_INGEST from the REST API, including the official AUTO_INGEST default.",
            "State that Snowpipe uses serverless compute and is billed per GB, with different rules for text and binary files.",
            "Recall that pipes default to ON_ERROR = SKIP_FILE and do not support ABORT_STATEMENT, VALIDATION_MODE, or FORCE.",
            "Explain 14-day pipe load metadata, the 7-day REFRESH window, and why Snowpipe and bulk metadata are separate.",
            "List the key pipe privileges, including that loads run as the pipe owner.",
            "Name SYSTEM$PIPE_STATUS, pause and resume with OPERATE, and the stale-pipe warning.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 3.3 quiz, then continue to Lesson 3.4 on
          unloading data.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 3.3 quiz: Snowpipe",
              site: "Course page",
              href: QUIZ_33,
            },
            {
              title: "Lesson 3.4: Unloading Data",
              site: "Course page",
              href: LESSON_34,
            },
            {
              title: "Lesson 3.2 quiz: File Formats and Bulk Loading",
              site: "Course page",
              href: QUIZ_32,
            },
            {
              title: "Lesson 3.2: File Formats and Bulk Loading",
              site: "Course page",
              href: LESSON_32,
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
