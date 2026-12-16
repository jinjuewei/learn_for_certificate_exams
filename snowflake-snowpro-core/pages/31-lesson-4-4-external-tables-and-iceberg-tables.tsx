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
const LESSON_43 =
  "29-lesson-4-3-unstructured-data-and-directory-tables.html";
const QUIZ_43 =
  "30-quiz-4-3-unstructured-data-and-directory-tables.html";
const QUIZ_44 =
  "32-quiz-4-4-external-tables-and-iceberg-tables.html";
const LESSON_51 =
  "33-lesson-5-1-query-profile-and-query-history.html";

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

export default function Lesson44() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 4.4: External Tables and Iceberg Tables"
      summary="Module 4, Lesson 4. Intermediate, about 90–120 minutes including labs. Querying files in place with external tables, partitions and refresh, and a Core-relevant introduction to Apache Iceberg tables, catalogs, and storage."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "When to query files in place", id: "what" },
          { label: "External tables", id: "external" },
          { label: "Partitions and metadata refresh", id: "refresh" },
          { label: "Apache Iceberg tables, Core view", id: "iceberg" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 4 · Lesson 4 · External and Iceberg tables">
        Lessons 3.1 through 3.4 loaded or unloaded files. External tables and Iceberg
        tables let you query data that stays in cloud storage. This lesson stays with
        official Core-relevant facts and does not attempt a full Iceberg administration
        guide. Official documentation is the primary source.
      </Callout>

      <Section heading="When to query files in place" id="what">
        <Text>
          An external table lets you query data in an external stage as if it were a table
          in Snowflake. Official documentation states that the external stage is not part of
          Snowflake, and that Snowflake stores only certain file-level metadata, such as
          filenames, version identifiers, and related properties.
        </Text>
        <Text>
          Querying an external table can be slower than querying a native Snowflake table.
          Official documentation says you can improve performance with a materialized view
          over the external table, and that for optimal query performance on Parquet files
          you should consider Apache Iceberg tables instead.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Introduction to external tables",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/tables-external-intro",
              },
              {
                title: "Apache Iceberg tables",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/tables-iceberg",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="External tables" id="external">
        <Text>
          Official documentation states that external tables are read-only. You cannot run
          DML against them. You can query them, join them, and create views, including
          materialized views, on top of them.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "files",
              label: "Files in your cloud storage",
              detail: "Formats COPY INTO supports, except XML",
              series: 0,
            },
            {
              id: "ext",
              label: "External table (read-only)",
              detail: "VALUE is VARIANT; no DML; partition method is fixed at CREATE",
              series: 1,
            },
            {
              id: "query",
              label: "Query, join, or create a view",
              series: 2,
            },
          ]}
          edges={[
            { from: "files", to: "ext" },
            { from: "ext", to: "query" },
          ]}
        />
        <Text>
          External tables can access data in any format that COPY INTO supports, except XML.
          Every external table includes a VALUE column of type VARIANT, which represents a
          single row in the external file, plus the pseudocolumns METADATA$FILENAME and
          METADATA$FILE_ROW_NUMBER. SELECT * always returns the VALUE column. If you know
          the file schema, you can add virtual columns as expressions on VALUE and those
          metadata columns.
        </Text>
        <Text>
          Creating an external table requires, at minimum, USAGE on the database, USAGE and
          CREATE EXTERNAL TABLE on the schema, plus CREATE STAGE if you are also creating
          the stage, or USAGE on an existing external stage.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "CREATE EXTERNAL TABLE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-external-table",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Partitions and metadata refresh" id="refresh">
        <Text>
          Official documentation strongly recommends partitioning external tables, which
          requires that the underlying files are organized with logical path dimensions such
          as date or region. Partition columns are defined at CREATE time with PARTITION BY.
          After the table is created, the method for adding partitions cannot be changed.
        </Text>
        <Text>
          Partitions can be added automatically from expressions that parse METADATA$FILENAME,
          or added manually when PARTITION_TYPE = USER_SPECIFIED. Official documentation
          states that automatically refreshing a user-specified partition table is not
          supported, and that a manual refresh of that type produces a user error.
        </Text>
        <Text>
          ALTER EXTERNAL TABLE ... REFRESH synchronizes metadata with the current files in
          the stage path: new files are added, changed files are updated, and removed files
          are dropped from the metadata. You can also configure automatic refresh with the
          cloud event notification service. As with directory tables, that automatic-refresh
          overhead appears as Snowpipe charges. Manual refresh of a standard external table
          is a cloud services operation. Official documentation notes that a manual refresh
          of a Delta Lake external table uses a virtual warehouse.
        </Text>
        <Callout lead="Delta Lake external tables">
          Official documentation still supports creating an external table with TABLE_FORMAT
          = DELTA, but states that this feature will be deprecated in a future release and
          recommends considering an Iceberg table instead.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "ALTER EXTERNAL TABLE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/alter-external-table",
              },
              {
                title: "Introduction to external tables",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/tables-external-intro",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Apache Iceberg tables, Core view" id="iceberg">
        <Text>
          Official documentation describes Iceberg tables as combining the performance and
          query semantics of typical Snowflake tables with storage that may live outside
          Snowflake. They use the Apache Iceberg table format, which supports features such
          as ACID transactions, schema evolution, hidden partitioning, and snapshots.
          Snowflake supports Iceberg tables that use the Apache Parquet file format.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "vol",
              label: "External volume",
              detail: "Account-level object; not a storage integration",
              series: 0,
            },
            {
              id: "ice",
              label: "Iceberg table",
              detail: "Parquet files; catalog plus snapshot storage",
              series: 1,
            },
            {
              id: "ext",
              label: "External table",
              detail: "Read-only metadata over files; not the same as Iceberg",
              series: 2,
            },
          ]}
          edges={[
            { from: "vol", to: "ice" },
            {
              from: "ice",
              to: "ext",
              label: "do not confuse",
              dashed: true,
            },
          ]}
        />
        <Table
          columns={["Choice", "Official Core-relevant contrast"]}
          rows={[
            [
              "Catalog: Snowflake as the catalog",
              "A Snowflake-managed Iceberg table provides full Snowflake platform support, with read and write access. Snowflake can also handle lifecycle maintenance such as compaction",
            ],
            [
              "Catalog: external catalog",
              "Snowflake uses a catalog integration to read the Iceberg metadata and schema. Platform support is limited. Refresh keeps the Snowflake table in sync with the external catalog",
            ],
            [
              "Storage: Snowflake-managed",
              "EXTERNAL_VOLUME = SNOWFLAKE_MANAGED. Snowflake stores and manages the files and bills you for storage. Official documentation states that permanent tables on this storage are protected by Fail-safe",
            ],
            [
              "Storage: external volume that you manage",
              "An external volume is an account-level object that connects Snowflake to your cloud storage. You are responsible for protection and recovery. Official documentation states that Snowflake does not provide Fail-safe for these tables, and that your cloud provider bills you for storage",
            ],
          ]}
        />
        <Text>
          You can also convert an externally cataloged Iceberg table to use Snowflake as the
          catalog when you want full platform support. Do not treat every Iceberg creation
          option, preview feature, or limitation as Core memorization. For the exam, contrast
          Iceberg with a read-only external table, name Parquet as the supported file format,
          and distinguish catalog and storage options at the level above.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Apache Iceberg tables",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/tables-iceberg",
              },
              {
                title: "Create an Apache Iceberg table",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/tables-iceberg-create",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Callout tone="warning" lead="Lab context">
          Use warehouse CORE_LEARN_WH, database CORE_LEARN_DB, and schema LAB. Creating an
          external table or an Iceberg table requires an external stage or volume, cloud
          credentials, and privileges you may not have in a learning account. Run the SHOW
          statements you can, and treat the CREATE examples as official reference SQL.
        </Callout>
        <Section heading="Lab 1 · Inspect external and Iceberg tables">
          <SqlBlock>
            {`USE WAREHOUSE CORE_LEARN_WH;
USE DATABASE CORE_LEARN_DB;
USE SCHEMA LAB;

SHOW EXTERNAL TABLES;
SHOW ICEBERG TABLES;`}
          </SqlBlock>
        </Section>
        <Section heading="Lab 2 · Official CREATE syntax, for reference only">
          <SqlBlock>
            {`-- External table (requires an external stage and CREATE EXTERNAL TABLE).
-- CREATE OR REPLACE EXTERNAL TABLE ext_taxi (
--   vendorid VARCHAR AS (value:c1::VARCHAR),
--   fare_amount NUMBER(10, 2) AS (value:c2::NUMBER)
-- )
-- LOCATION = @my_external_stage/taxi/
-- FILE_FORMAT = (TYPE = PARQUET)
-- AUTO_REFRESH = FALSE;
-- ALTER EXTERNAL TABLE ext_taxi REFRESH;
-- SELECT METADATA$FILENAME, METADATA$FILE_ROW_NUMBER, value
-- FROM ext_taxi
-- LIMIT 10;
--
-- Snowflake-managed Iceberg table (requires the corresponding privileges).
-- CREATE ICEBERG TABLE taxi_iceberg (vendorid INT, fare_amount NUMBER(10, 2))
--   CATALOG = 'SNOWFLAKE'
--   EXTERNAL_VOLUME = 'SNOWFLAKE_MANAGED';`}
          </SqlBlock>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "CREATE EXTERNAL TABLE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-external-table",
              },
              {
                title: "CREATE ICEBERG TABLE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-iceberg-table",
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
              "INSERT into an external table",
              "External tables are read-only. You can query, join, and create views, but you cannot run DML",
            ],
            [
              "XML files in an external table",
              "Official documentation allows COPY INTO formats except XML",
            ],
            [
              "SELECT * from an external table",
              "You always get the VALUE VARIANT column, plus you can project virtual columns and metadata pseudocolumns",
            ],
            [
              "Parquet performance on an external table",
              "Official guidance is to consider Iceberg tables, or a materialized view over the external table",
            ],
            [
              "Fail-safe on an Iceberg table",
              "Official documentation provides Fail-safe for permanent Iceberg tables on Snowflake-managed storage, not for tables on a customer-managed external volume",
            ],
            [
              "Snowflake as the Iceberg catalog versus an external catalog",
              "Snowflake as the catalog gives full platform support with read and write. An external catalog uses a catalog integration and has limited platform support",
            ],
          ]}
        />
        <Section heading="Additional traps">
          <NumberedList
            items={[
              "Partition add method is fixed at CREATE time. USER_SPECIFIED partitions cannot be auto-refreshed.",
              "Automatic external-table refresh overhead appears as Snowpipe charges, like directory tables.",
              "TABLE_FORMAT = DELTA external tables are still supported but officially slated for deprecation; prefer Iceberg.",
              "Snowflake supports Iceberg tables that use Parquet files. Do not claim Avro or CSV as official Iceberg file formats.",
              "An external volume is an account-level object. It is not the same thing as a storage integration, and official documentation states that you cannot access external-volume locations through a storage integration.",
            ]}
          />
        </Section>
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          numbered
          links={[
            {
              title: "Introduction to external tables",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/tables-external-intro",
            },
            {
              title: "CREATE EXTERNAL TABLE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-external-table",
            },
            {
              title: "ALTER EXTERNAL TABLE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/alter-external-table",
            },
            {
              title: "Apache Iceberg tables",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/tables-iceberg",
            },
            {
              title: "Create an Apache Iceberg table",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/tables-iceberg-create",
            },
            {
              title: "CREATE ICEBERG TABLE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-iceberg-table",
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
            "Describe an external table as a read-only query surface over files in an external stage.",
            "Name the VALUE column and the METADATA$FILENAME and METADATA$FILE_ROW_NUMBER pseudocolumns.",
            "List supported formats as COPY INTO formats except XML, and recall that DML is not allowed.",
            "Explain partitioning, ALTER EXTERNAL TABLE ... REFRESH, and auto-refresh billing as Snowpipe charges.",
            "Contrast Iceberg with external tables, including official Parquet guidance.",
            "Distinguish Snowflake as the Iceberg catalog from an external catalog integration.",
            "Distinguish Snowflake-managed storage (Fail-safe for permanent tables) from a customer-managed external volume (no Snowflake Fail-safe).",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 4.4 quiz, then continue to Lesson 5.1 on
          Query Profile and Query History.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 4.4 quiz: External Tables and Iceberg Tables",
              site: "Course page",
              href: QUIZ_44,
            },
            {
              title: "Lesson 5.1: Query Profile and Query History",
              site: "Course page",
              href: LESSON_51,
            },
            {
              title: "Lesson 4.3 quiz: Unstructured Data and Directory Tables",
              site: "Course page",
              href: QUIZ_43,
            },
            {
              title: "Lesson 4.3: Unstructured Data and Directory Tables",
              site: "Course page",
              href: LESSON_43,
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
