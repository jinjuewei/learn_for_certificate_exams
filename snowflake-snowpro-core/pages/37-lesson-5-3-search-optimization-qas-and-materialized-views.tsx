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
const LESSON_52 =
  "35-lesson-5-2-caching-pruning-and-clustering.html";
const QUIZ_52 =
  "36-quiz-5-2-caching-pruning-and-clustering.html";
const QUIZ_53 =
  "38-quiz-5-3-search-optimization-qas-and-materialized-views.html";
const LESSON_54 =
  "39-lesson-5-4-performance-troubleshooting.html";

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

export default function Lesson53() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 5.3: Search Optimization, QAS, and Materialized Views"
      summary="Module 5, Lesson 3. Intermediate, about 90–120 minutes including labs. Enterprise Edition options that complement clustering: the search optimization service, the Query Acceleration Service, and materialized views."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "Choosing an official optimization", id: "what" },
          { label: "Search optimization service", id: "sos" },
          { label: "Query Acceleration Service", id: "qas" },
          { label: "Materialized views", id: "mvs" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 5 · Lesson 3 · Search optimization, QAS, and materialized views">
        Official documentation groups these features with clustering as ways to
        optimize query performance. All three features in this lesson require
        Enterprise Edition (or higher). Do not enable them on a shared lab account
        just to try the syntax; use SHOW and estimate functions first. Official
        documentation is the primary source.
      </Callout>

      <Section heading="Choosing an official optimization" id="what">
        <Text>
          Lesson 5.2 covered persisted results, the warehouse cache, pruning, and
          clustering keys. Official “Optimizing query performance” documentation adds
          three complementary options: the search optimization service, the Query
          Acceleration Service, and materialized views. Each supports different
          query patterns and has a different cost profile.
        </Text>
        <Table
          columns={["Feature", "Official query patterns", "Storage cost", "Compute cost"]}
          rows={[
            [
              "Search optimization service",
              "Selective equality, substring and regular-expression, VARIANT and structured-type element, text and IP, and selected GEOGRAPHY searches",
              "Yes",
              "Yes (serverless maintenance)",
            ],
            [
              "Query Acceleration Service",
              "Eligible queries with large scans and selective filters or aggregation, and large INSERT, COPY, UPDATE, or DELETE work; offloads portions of work to shared compute",
              "No",
              "Yes (serverless, billed separately, by the second)",
            ],
            [
              "Materialized views",
              "Repeated, expensive aggregation, projection, and selection; equality and range searches and sort patterns on the materialized subset",
              "Yes",
              "Yes (serverless maintenance)",
            ],
            [
              "Clustering a table (Lesson 5.2)",
              "Equality and range searches on one clustering key",
              "Yes, as data is reorganized",
              "Yes (automatic clustering)",
            ],
          ]}
        />
        <Text>
          Search optimization and query acceleration can work together. Official
          documentation describes the sequence this way: search optimization can
          first prune micro-partitions that are not needed; then, for eligible
          queries, query acceleration can offload portions of the remaining work to
          shared compute resources provided by the service.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Optimizing query performance",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/performance-query-options",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Search optimization service" id="sos">
        <Text>
          The search optimization service aims to improve certain lookup and
          analytical queries, especially selective point lookups that return one or
          a small number of distinct rows. Official documentation also describes
          support for text and IP searches, substring and regular-expression
          predicates, predicates on elements in VARIANT, OBJECT, and ARRAY columns,
          predicates on structured types, and selected geospatial functions on
          GEOGRAPHY values.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "add",
              label: "Add search optimization",
              detail: "Enterprise Edition or higher; builds a search access path",
              series: 0,
            },
            {
              id: "build",
              label: "Background path build",
              detail: "Queries wait until search_optimization_progress is complete",
              series: 1,
            },
            {
              id: "lookup",
              label: "Selective lookup is accelerated",
              detail: "Storage plus serverless compute cost",
              series: 2,
            },
          ]}
          edges={[
            { from: "add", to: "build" },
            { from: "build", to: "lookup" },
          ]}
        />
        <Text>
          To do that work, the service creates and maintains a persistent data
          structure called a search access path. The path tracks which values of the
          table’s columns might be found in each micro-partition, so some
          micro-partitions can be skipped. A background maintenance service builds
          and updates that path. Building it can take significant time. Maintenance
          does not block operations on the table, and you do not create a warehouse
          for it. Queries are not accelerated until the search access path has been
          fully built. If queries run while the path is still being updated, they
          still return correct results, but they might run more slowly.
        </Text>
        <Text>
          Enable the property with ALTER TABLE ... ADD SEARCH OPTIMIZATION. Check
          progress in the search_optimization_progress column of SHOW TABLES before
          you measure improvement. There is a cost for both the storage and the
          compute resources of maintenance.
        </Text>
        <SqlBlock>
          {`-- Example syntax only. Requires Enterprise Edition and privilege on the table.
-- Do not run ADD SEARCH OPTIMIZATION on a shared lab table.

ALTER TABLE my_table ADD SEARCH OPTIMIZATION;

SHOW TABLES LIKE 'MY_TABLE';
-- Inspect search_optimization and search_optimization_progress.`}
        </SqlBlock>
        <Text>
          Official examples show that equality, IN, IS NULL, and AND combinations of
          supported predicates can use the service, and that DELETE, UPDATE, and MERGE
          can use it as well. An implicit cast on a constant can still use the
          service; a CAST on the table column cannot.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Search optimization service",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/search-optimization-service",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Query Acceleration Service" id="qas">
        <Text>
          The Query Acceleration Service (QAS) can accelerate parts of the query
          workload in a warehouse. Official documentation describes it as a way to
          reduce the impact of outlier queries by offloading portions of query
          processing to shared compute resources provided by the service. At a high
          level, QAS accelerates two categories of patterns: queries with large
          scans and selective filters, and queries that insert, copy, update, or
          delete large amounts of data. Eligibility details also include large scans
          with an aggregation. Performance improvements can fluctuate because the
          service depends on server availability.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "wh",
              label: "Warehouse with QAS enabled",
              detail: "ENABLE_QUERY_ACCELERATION; default scale factor 8; 0 means no upper bound",
              series: 0,
            },
            {
              id: "qas",
              label: "Query Acceleration Service",
              detail: "Offloads eligible work to shared compute, billed separately by the second",
              series: 1,
            },
            {
              id: "result",
              label: "Faster outlier queries",
              detail: "Enterprise Edition or higher; complements clustering and search optimization",
              series: 2,
            },
          ]}
          edges={[
            { from: "wh", to: "qas" },
            { from: "qas", to: "result" },
          ]}
        />
        <Text>
          Enable it on a warehouse with ENABLE_QUERY_ACCELERATION = TRUE in CREATE
          WAREHOUSE or ALTER WAREHOUSE. Official documentation also states that QAS
          is enabled by default in Snowflake Gen2 standard warehouses and
          multi-cluster warehouses. QUERY_ACCELERATION_MAX_SCALE_FACTOR is the cost
          control. It is a multiplier based on warehouse size and cost. If you do
          not set it, the default is 8. Setting it to 0 removes the upper bound and
          allows queries to lease as many resources as necessary and as available.
          QAS is billed by the second, only when the service is in use, and those
          credits are billed separately from warehouse usage.
        </Text>
        <SqlBlock>
          {`-- Example syntax only. Confirm edition, privileges, and cost before enabling.

ALTER WAREHOUSE my_wh SET
  ENABLE_QUERY_ACCELERATION = TRUE
  QUERY_ACCELERATION_MAX_SCALE_FACTOR = 8;

SHOW WAREHOUSES LIKE 'MY_WH';`}
        </SqlBlock>
        <Text>
          To assess eligibility, use SYSTEM$ESTIMATE_QUERY_ACCELERATION with a
          completed query ID, or query SNOWFLAKE.ACCOUNT_USAGE.QUERY_ACCELERATION_ELIGIBLE
          (this view requires a role that can read Account Usage, such as ACCOUNTADMIN
          or a role granted IMPORTED PRIVILEGES on the shared SNOWFLAKE database).
          Official documentation lists common reasons a query is ineligible: not
          enough partitions in the scan, filters that are not selective enough or a
          GROUP BY with cardinality that is too high, and functions that return
          nondeterministic results, such as SEQ or RANDOM.
        </Text>
        <Callout tone="warning" lead="A QAS footnote on remote spilling">
          Official QAS documentation states that when QAS is enabled, Snowflake
          writes a small amount of data to remote storage for each eligible query,
          even if QAS is not used for that query. A nonzero
          bytes_spilled_to_remote_storage value in QUERY_HISTORY is therefore not,
          by itself, proof of a memory problem when QAS is enabled.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Using the Query Acceleration Service (QAS)",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/query-acceleration-service",
              },
              {
                title: "SYSTEM$ESTIMATE_QUERY_ACCELERATION",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/system_estimate_query_acceleration",
              },
              {
                title: "QUERY_ACCELERATION_ELIGIBLE view",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/account-usage/query_acceleration_eligible",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Materialized views" id="mvs">
        <Text>
          A materialized view is a pre-computed data set derived from the SELECT in
          the view definition and stored for later use. Official documentation says
          they can speed up expensive aggregation, projection, and selection
          operations, especially those that run frequently on large data sets.
          Snowflake maintains them automatically with a background service after
          changes to the base table. Data accessed through a materialized view is
          always current: if a query runs before the view is up to date, Snowflake
          either updates the materialized view or uses the up-to-date portions and
          retrieves any required newer data from the base table.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "base",
              label: "Base table (one table only)",
              detail: "No joins in the materialized view definition",
              series: 0,
            },
            {
              id: "mv",
              label: "Materialized view",
              detail: "Automatically maintained; always current; no DML or Time Travel",
              series: 1,
            },
            {
              id: "opt",
              label: "Optimizer may rewrite a base-table query",
              detail: "You do not have to name the view",
              series: 2,
            },
          ]}
          edges={[
            { from: "base", to: "mv" },
            { from: "mv", to: "opt" },
          ]}
        />
        <Text>
          You do not have to name the materialized view in a SQL statement for it to
          be used. The query optimizer can automatically rewrite queries against the
          base table or regular views to use the materialized view. Even when a
          materialized view could replace the base table, the optimizer might still
          scan the base table, for example if the base table is clustered and can be
          pruned just as effectively. When the optimizer uses a materialized view
          implicitly, the view appears in the EXPLAIN plan or Query Profile.
        </Text>
        <Text>
          Official limitations you should know for the exam include: a materialized
          view can query only a single table; joins, including self-joins, are not
          supported; the view cannot query another view, a hybrid table, a dynamic
          table, or a UDTF; UDFs, window functions, HAVING, ORDER BY, and LIMIT are
          not allowed in the definition; functions must be deterministic, so
          CURRENT_TIME and CURRENT_TIMESTAMP are not permitted; and you cannot use
          Time Travel to create or to query a materialized view at a point in the
          past. You cannot run standard DML or TRUNCATE on a materialized view.
          You cannot clone a materialized view with CREATE MATERIALIZED VIEW ...
          CLONE, but cloning a schema or database that contains one includes the
          view.
        </Text>
        <Text>
          Materialized views incur storage and serverless compute costs. You can
          suspend and resume maintenance with ALTER MATERIALIZED VIEW ... SUSPEND or
          RESUME. While suspended, you cannot query the view. You can also define a
          clustering key on a materialized view, including a different key from the
          base table, which official query-optimization documentation lists as a
          reason to use a materialized view. Resource monitors do not control the
          official MATERIALIZED_VIEW_MAINTENANCE compute.
        </Text>
        <SqlBlock>
          {`-- Example syntax only. Requires Enterprise Edition and
-- CREATE MATERIALIZED VIEW on the schema.

CREATE OR REPLACE MATERIALIZED VIEW mv_payment_counts AS
  SELECT PAYMENT_TYPE, COUNT(*) AS TRIPS
    FROM TAXI_SMALL
    GROUP BY PAYMENT_TYPE;

SHOW MATERIALIZED VIEWS;

-- The optimizer may rewrite a similar query against the base table.
SELECT PAYMENT_TYPE, COUNT(*) AS TRIPS
  FROM TAXI_SMALL
  GROUP BY PAYMENT_TYPE;`}
        </SqlBlock>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Working with Materialized Views",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/views-materialized",
              },
              {
                title: "CREATE MATERIALIZED VIEW",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-materialized-view",
              },
              {
                title: "ALTER MATERIALIZED VIEW",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/alter-materialized-view",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Callout tone="info" lead="What you need">
          These labs are inspect-first. Search optimization, QAS, and materialized
          views require Enterprise Edition and incur storage or serverless charges.
          Use SHOW, DESCRIBE, and estimate functions. Create a materialized view or
          enable QAS only if you own the objects and accept the cost.
        </Callout>

        <Section heading="Lab 1 — Inspect search optimization state">
          <Text>
            Look for existing search-optimized tables and the official progress
            column. If no table is optimized, treat the ALTER TABLE statement as
            syntax reference only.
          </Text>
          <SqlBlock>
            {`SHOW TABLES;

-- If your client returns these columns, note search_optimization
-- and search_optimization_progress. Queries are not accelerated
-- until the search access path is fully built.`}
          </SqlBlock>
        </Section>

        <Section heading="Lab 2 — Estimate QAS eligibility for a completed query">
          <Text>
            Run a query, capture its ID, and ask Snowflake whether that query might
            benefit from QAS. Then inspect whether QAS is already enabled on your
            warehouse.
          </Text>
          <SqlBlock>
            {`SELECT PAYMENT_TYPE, COUNT(*) AS TRIPS
  FROM TAXI_SMALL
  GROUP BY PAYMENT_TYPE;

SET QID = LAST_QUERY_ID();

SELECT PARSE_JSON(SYSTEM$ESTIMATE_QUERY_ACCELERATION($QID));

SHOW WAREHOUSES;`}
          </SqlBlock>
        </Section>

        <Section heading="Lab 3 — Inspect or create a small materialized view">
          <Text>
            First list any existing materialized views. Create one only in a schema
            you own. Then confirm it appears in SHOW MATERIALIZED VIEWS and, if you
            created it, drop it when you are done so you do not leave maintenance
            charges running.
          </Text>
          <SqlBlock>
            {`SHOW MATERIALIZED VIEWS;

-- Optional, only in a schema you own:
-- CREATE OR REPLACE MATERIALIZED VIEW mv_core_lab AS
--   SELECT PAYMENT_TYPE, COUNT(*) AS TRIPS
--     FROM TAXI_SMALL
--     GROUP BY PAYMENT_TYPE;
--
-- SHOW MATERIALIZED VIEWS LIKE 'MV_CORE_LAB';
-- DROP MATERIALIZED VIEW mv_core_lab;`}
          </SqlBlock>
        </Section>
      </Section>

      <Section heading="Exam tips and traps" id="exam-tips">
        <BulletList
          items={[
            "Search optimization, QAS, and materialized views all require Enterprise Edition (or higher).",
            "Search optimization uses a search access path maintained in the background. Queries are not accelerated until that path is fully built. Check search_optimization_progress in SHOW TABLES.",
            "Search optimization has both storage and serverless compute cost. QAS has compute cost only, billed separately from the warehouse, by the second.",
            "QAS is enabled on a warehouse (ENABLE_QUERY_ACCELERATION). The default QUERY_ACCELERATION_MAX_SCALE_FACTOR is 8; 0 means no upper bound.",
            "Search optimization and QAS are complementary: prune first with the search access path, then offload remaining eligible work to QAS.",
            "A CAST on a column can prevent search optimization from being used; an implicit cast on a constant can still use it.",
            "Materialized views are automatically maintained and always return current data. The optimizer can rewrite base-table queries to use them without you naming the view.",
            "A materialized view can query only a single table and does not support joins in its definition. You cannot DML into it, and you cannot Time Travel query it.",
            "When QAS is enabled, a small remote-spill statistic can appear even if QAS was not used for that query. Do not treat that alone as a memory-pressure diagnosis.",
          ]}
        />
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          links={[
            {
              title: "Optimizing query performance",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/performance-query-options",
            },
            {
              title: "Search optimization service",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/search-optimization-service",
            },
            {
              title: "Using the Query Acceleration Service (QAS)",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/query-acceleration-service",
            },
            {
              title: "SYSTEM$ESTIMATE_QUERY_ACCELERATION",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/system_estimate_query_acceleration",
            },
            {
              title: "QUERY_ACCELERATION_ELIGIBLE view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/query_acceleration_eligible",
            },
            {
              title: "Working with Materialized Views",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/views-materialized",
            },
            {
              title: "CREATE MATERIALIZED VIEW",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-materialized-view",
            },
            {
              title: "ALTER MATERIALIZED VIEW",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/alter-materialized-view",
            },
            {
              title: "ALTER WAREHOUSE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/alter-warehouse",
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
            "Match search optimization, QAS, materialized views, and clustering to official query patterns and to storage versus compute cost.",
            "Describe the search access path, background maintenance, search_optimization_progress, and the rule that queries are not accelerated until the path is fully built.",
            "Enable and bound QAS on a warehouse, including the default scale factor of 8 and the meaning of 0, and use SYSTEM$ESTIMATE_QUERY_ACCELERATION or QUERY_ACCELERATION_ELIGIBLE.",
            "Explain that materialized views are automatically maintained, stay current, and can be used by automatic query rewrite.",
            "Recall the Core-relevant materialized-view limits: one base table, no joins in the definition, no DML, no Time Travel queries, and SUSPEND or RESUME.",
            "State that search optimization and QAS can work together on the same query.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 5.3 quiz, then continue with Lesson
          5.4 on performance troubleshooting.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 5.3 quiz: Search Optimization, QAS, and Materialized Views",
              site: "Course page",
              href: QUIZ_53,
            },
            {
              title: "Lesson 5.4: Performance Troubleshooting",
              site: "Course page",
              href: LESSON_54,
            },
            {
              title: "Lesson 5.2 quiz: Caching, Pruning, and Clustering",
              site: "Course page",
              href: QUIZ_52,
            },
            {
              title: "Lesson 5.2: Caching, Pruning, and Clustering",
              site: "Course page",
              href: LESSON_52,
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
