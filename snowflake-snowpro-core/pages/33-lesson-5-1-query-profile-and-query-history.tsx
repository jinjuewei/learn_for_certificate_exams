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
const LESSON_44 =
  "31-lesson-4-4-external-tables-and-iceberg-tables.html";
const QUIZ_44 =
  "32-quiz-4-4-external-tables-and-iceberg-tables.html";
const QUIZ_51 =
  "34-quiz-5-1-query-profile-and-query-history.html";
const LESSON_52 =
  "35-lesson-5-2-caching-pruning-and-clustering.html";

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

export default function Lesson51() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 5.1: Query Profile and Query History"
      summary="Module 5, Lesson 1. Intermediate, about 75–100 minutes including labs. Snowsight Query History, the Query Profile, GET_QUERY_OPERATOR_STATS, pruning and spilling metrics, and the official 7-day, 14-day, and 365-day history windows."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "Why profile a query", id: "what" },
          { label: "Query History in Snowsight and in SQL", id: "history" },
          { label: "The Query Profile", id: "profile" },
          { label: "Pruning, spilling, and exploding joins", id: "metrics" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 5 · Lesson 1 · Query Profile and Query History">
        Module 5 is about monitoring and optimizing performance. This lesson is the official
        starting point: how to find a query, how to read its profile after it has run, and
        how that differs from EXPLAIN. Caching, clustering, and search optimization return
        in later Module 5 lessons. Official documentation is the primary source.
      </Callout>

      <Section heading="Why profile a query" id="what">
        <Text>
          Official documentation describes the Query Profile as a tool for understanding how
          a query actually ran: the execution plan, which operators took the most time, and
          where bottlenecks appeared. You use it after a query has executed. EXPLAIN, which
          you met in Lesson 1.4, compiles a plan without running the query. The profile is
          the post-execution view.
        </Text>
        <Text>
          In Snowsight, open Monitoring, then Query History, select a query ID, and open the
          Query Profile tab. Official documentation also provides the same operator
          statistics through GET_QUERY_OPERATOR_STATS, so you can inspect a completed query
          in SQL.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Monitor query activity with Query History",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/ui-snowsight-activity",
              },
              {
                title: "Query Profile",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/ui-query-profile",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Query History in Snowsight and in SQL" id="history">
        <Table
          columns={["Interface", "Official history window", "Exam notes"]}
          rows={[
            [
              "Snowsight Query History",
              "Last 14 days",
              "Filter by status, user, time, query ID, warehouse, statement type, duration, session, query tag, or parameterized query hash",
            ],
            [
              "INFORMATION_SCHEMA QUERY_HISTORY functions",
              "Last 7 days",
              "Updated more quickly than Account Usage. RESULT_LIMIT defaults to 100 and has a maximum of 10,000. If the time range is outside the last 7 days, the function returns an error",
            ],
            [
              "ACCOUNT_USAGE.QUERY_HISTORY",
              "Last 365 days (1 year)",
              "Official latency is up to 45 minutes. Official documentation also notes that you should not use this view to benchmark hybrid table performance",
            ],
          ]}
        />
        <Text>
          The Information Schema family includes QUERY_HISTORY, QUERY_HISTORY_BY_SESSION,
          QUERY_HISTORY_BY_USER, and QUERY_HISTORY_BY_WAREHOUSE. Official documentation
          states that the time range and RESULT_LIMIT arguments are applied first, and the
          WHERE clause is applied after that. If you filter in WHERE for a query that is not
          among the most recent RESULT_LIMIT rows, it will not appear. Increase RESULT_LIMIT
          when you need a larger set.
        </Text>
        <Text>
          Official performance documentation notes that users without access to ACCOUNT_USAGE
          can still return recent execution times with the Information Schema functions, and
          that if you want to check a query immediately after it runs, Snowsight or those
          Information Schema functions are the right official tools. Account Usage views are
          not updated immediately. As Lesson 1.4 taught, querying ACCOUNT_USAGE uses a
          warehouse.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "QUERY_HISTORY view",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/account-usage/query_history",
              },
              {
                title: "QUERY_HISTORY and QUERY_HISTORY_BY_* functions",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/query_history",
              },
              {
                title: "Exploring execution times",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/performance-query-exploring",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="The Query Profile" id="profile">
        <Text>
          The Query Profile shows the operator tree for a completed query. Common official
          operator types include TableScan, Filter, Join, Aggregate, Sort, Result, Flatten,
          ExternalScan, and Unload. A Most Expensive Nodes pane highlights operators that
          took the longest share of execution time.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "scan",
              label: "TableScan",
              detail: "Check partitions_scanned versus partitions_total for pruning",
              series: 0,
            },
            {
              id: "filter",
              label: "Filter / Join / Aggregate",
              detail: "Look for exploding joins and expensive nodes",
              series: 1,
            },
            {
              id: "result",
              label: "Result",
              detail: "GET_QUERY_OPERATOR_STATS can return the same class of statistics",
              series: 2,
            },
          ]}
          edges={[
            { from: "scan", to: "filter" },
            { from: "filter", to: "result" },
          ]}
        />
        <Text>
          GET_QUERY_OPERATOR_STATS(query_id) returns the same class of statistics in SQL.
          Official documentation states that you can run it for any completed query executed
          in the past 14 days, and that you need the OPERATE or MONITOR privilege on the
          warehouse where the query ran. Wrap the function in TABLE(), and you can pass
          LAST_QUERY_ID().
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "GET_QUERY_OPERATOR_STATS",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/get_query_operator_stats",
              },
              {
                title: "LAST_QUERY_ID",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/last_query_id",
              },
              {
                title: "EXPLAIN",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/explain",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Pruning, spilling, and exploding joins" id="metrics">
        <Text>
          Three official Profile and operator-stat details appear often on Core questions:
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "mem",
              label: "Fits in memory",
              detail: "No spill; keep going",
              series: 0,
            },
            {
              id: "local",
              label: "Local spilling",
              detail: "Intermediate results overflow to local disk",
              series: 1,
            },
            {
              id: "remote",
              label: "Remote spilling",
              detail: "Worse than local; try a larger warehouse or smaller batches",
              series: 2,
            },
          ]}
          edges={[
            { from: "mem", to: "local", label: "overflow" },
            { from: "local", to: "remote", label: "still not enough" },
          ]}
        />
        <BulletList
          items={[
            "Pruning: partitions_scanned versus partitions_total. If a TableScan reads every partition, pruning did not reduce the scan. Later Lesson 5.2 reviews clustering and pruning in more depth.",
            "Spilling: official documentation describes spilling as disk usage when intermediate results do not fit in memory. The statistics include bytes spilled to local storage and bytes spilled to remote storage. Remote spilling is the more expensive case and is a signal to simplify the query or use a larger warehouse. Official warehouse-memory documentation covers this in detail.",
            "Exploding joins: official GET_QUERY_OPERATOR_STATS documentation tells you to look for join operators that output more rows than they took as input, which can indicate an unintended Cartesian product.",
          ]}
        />
        <Text>
          Operator I/O statistics can also show bytes_scanned and
          percentage_scanned_from_cache, which relate to the warehouse local disk cache from
          Lesson 1.3. Do not confuse that cache with the result cache owned by Cloud
          Services.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Queries too large to fit in memory",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-memory",
              },
              {
                title: "GET_QUERY_OPERATOR_STATS",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/get_query_operator_stats",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Callout lead="Lab context">
          Use warehouse CORE_LEARN_WH, database CORE_LEARN_DB, and schema LAB. After you run
          a query, open its Query Profile in Snowsight as well. ACCOUNT_USAGE.QUERY_HISTORY
          may be empty or delayed, and it requires access to the SNOWFLAKE database plus a
          warehouse. GET_QUERY_OPERATOR_STATS requires OPERATE or MONITOR on the warehouse.
        </Callout>
        <Section heading="Lab 1 · Capture a query ID and inspect history">
          <SqlBlock>
            {`USE WAREHOUSE CORE_LEARN_WH;
USE DATABASE CORE_LEARN_DB;
USE SCHEMA LAB;

SELECT COUNT(*) AS row_count, AVG(FARE_AMOUNT) AS avg_fare
FROM TAXI_LARGE
WHERE FARE_AMOUNT IS NOT NULL;

SET qid = (SELECT LAST_QUERY_ID());

SELECT
  query_id,
  query_text,
  execution_status,
  warehouse_name,
  total_elapsed_time
FROM TABLE(
  INFORMATION_SCHEMA.QUERY_HISTORY_BY_WAREHOUSE(
    WAREHOUSE_NAME => 'CORE_LEARN_WH',
    RESULT_LIMIT => 20
  )
)
ORDER BY start_time DESC;`}
          </SqlBlock>
        </Section>
        <Section heading="Lab 2 · Read operator stats, then compare with EXPLAIN">
          <SqlBlock>
            {`SELECT
  operator_id,
  operator_type,
  operator_statistics:pruning:partitions_scanned AS partitions_scanned,
  operator_statistics:pruning:partitions_total AS partitions_total,
  operator_statistics:spilling:bytes_spilled_local_storage AS spill_local,
  operator_statistics:spilling:bytes_spilled_remote_storage AS spill_remote,
  operator_statistics:io:percentage_scanned_from_cache AS from_cache,
  execution_time_breakdown:overall_percentage AS time_pct
FROM TABLE(GET_QUERY_OPERATOR_STATS($qid));

-- EXPLAIN compiles a plan and does not execute the query.
EXPLAIN
SELECT COUNT(*)
FROM TAXI_LARGE
WHERE FARE_AMOUNT IS NOT NULL;`}
          </SqlBlock>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "GET_QUERY_OPERATOR_STATS",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/get_query_operator_stats",
              },
              {
                title: "EXPLAIN",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/explain",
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
              "You need history from last month",
              "Information Schema functions cover 7 days. Snowsight covers 14 days. ACCOUNT_USAGE.QUERY_HISTORY covers 365 days, with official latency up to 45 minutes",
            ],
            [
              "A WHERE clause on QUERY_HISTORY() misses a query you know ran",
              "RESULT_LIMIT and the time range are applied first. The default limit is 100, and the maximum is 10,000",
            ],
            [
              "EXPLAIN versus Query Profile",
              "EXPLAIN compiles a plan without executing. The Query Profile and GET_QUERY_OPERATOR_STATS describe a query that has already completed",
            ],
            [
              "partitions_scanned equals partitions_total",
              "The scan was not pruned. Check filters, clustering, and whether the predicate can use metadata",
            ],
            [
              "Bytes spilled to remote storage",
              "Intermediate results did not fit in memory, and spilling reached remote disk, which is the more expensive official case",
            ],
            [
              "A join outputs many more rows than it received",
              "Official documentation treats that ratio as a sign of an exploding join, such as an unintended Cartesian product",
            ],
          ]}
        />
        <Section heading="Additional traps">
          <NumberedList
            items={[
              "GET_QUERY_OPERATOR_STATS works only for completed queries from the past 14 days, and it requires OPERATE or MONITOR on the warehouse that ran the query.",
              "Do not use ACCOUNT_USAGE.QUERY_HISTORY to benchmark hybrid table performance; official documentation warns that short hybrid-table queries may be missing or sampled.",
              "percentage_scanned_from_cache is the warehouse local disk cache, not the 24-hour result cache.",
              "A QUERY_HISTORY function time range outside the last 7 days returns an error, not an empty set.",
            ]}
          />
        </Section>
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          numbered
          links={[
            {
              title: "Monitor query activity with Query History",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/ui-snowsight-activity",
            },
            {
              title: "Query Profile",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/ui-query-profile",
            },
            {
              title: "Exploring execution times",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/performance-query-exploring",
            },
            {
              title: "Queries too large to fit in memory",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-memory",
            },
            {
              title: "QUERY_HISTORY view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/query_history",
            },
            {
              title: "QUERY_HISTORY and QUERY_HISTORY_BY_* functions",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/query_history",
            },
            {
              title: "GET_QUERY_OPERATOR_STATS",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/get_query_operator_stats",
            },
            {
              title: "LAST_QUERY_ID",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/last_query_id",
            },
            {
              title: "EXPLAIN",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/explain",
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
            "Open Query History and the Query Profile in Snowsight, and contrast the profile with EXPLAIN.",
            "Recall the official windows: 14 days in Snowsight, 7 days for Information Schema functions, 365 days for ACCOUNT_USAGE.QUERY_HISTORY with up to 45 minutes of latency.",
            "Use QUERY_HISTORY and QUERY_HISTORY_BY_* , including the RESULT_LIMIT default of 100, the 10,000 maximum, and the rule that the limit is applied before WHERE.",
            "Call GET_QUERY_OPERATOR_STATS on a completed query from the past 14 days, with OPERATE or MONITOR on the warehouse.",
            "Interpret partitions_scanned versus partitions_total, local versus remote spilling, and exploding-join row multiples.",
            "Distinguish warehouse cache statistics from the Cloud Services result cache.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 5.1 quiz, then continue with Lesson
          5.2 on caching, pruning, and clustering.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 5.1 quiz: Query Profile and Query History",
              site: "Course page",
              href: QUIZ_51,
            },
            {
              title: "Lesson 5.2: Caching, Pruning, and Clustering",
              site: "Course page",
              href: LESSON_52,
            },
            {
              title: "Lesson 4.4 quiz: External Tables and Iceberg Tables",
              site: "Course page",
              href: QUIZ_44,
            },
            {
              title: "Lesson 4.4: External Tables and Iceberg Tables",
              site: "Course page",
              href: LESSON_44,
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
