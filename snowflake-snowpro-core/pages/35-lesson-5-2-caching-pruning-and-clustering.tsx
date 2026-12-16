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
const LESSON_51 =
  "33-lesson-5-1-query-profile-and-query-history.html";
const QUIZ_51 =
  "34-quiz-5-1-query-profile-and-query-history.html";
const QUIZ_52 =
  "36-quiz-5-2-caching-pruning-and-clustering.html";
const LESSON_53 =
  "37-lesson-5-3-search-optimization-qas-and-materialized-views.html";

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

export default function Lesson52() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 5.2: Caching, Pruning, and Clustering"
      summary="Module 5, Lesson 2. Intermediate review, about 75–100 minutes including labs. Persisted query results, the warehouse table-data cache, micro-partition pruning, clustering keys, and how to read clustering depth."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "Why this review matters", id: "what" },
          { label: "Persisted query results", id: "result-cache" },
          { label: "The warehouse table-data cache", id: "warehouse-cache" },
          { label: "Pruning without a clustering key", id: "pruning" },
          { label: "Clustering keys and clustering depth", id: "clustering" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 5 · Lesson 2 · Caching, pruning, and clustering">
        This lesson reviews performance topics you first met in Lessons 1.2, 1.3,
        and 1.4, now from the Module 5 angle: how official caches, pruning, and
        clustering change what a query actually scans. Search optimization, the
        Query Acceleration Service, and materialized views are Lesson 5.3. Official
        documentation is the primary source.
      </Callout>

      <Section heading="Why this review matters" id="what">
        <Text>
          Lesson 5.1 showed you how to read a completed query: partitions scanned
          versus partitions total, local versus remote spilling, and the I/O
          statistic percentage_scanned_from_cache. This lesson explains the storage
          and compute behavior behind those numbers. Official documentation
          separates persisted query results, which live in Cloud Services, from the
          table-data cache on a running warehouse, and from micro-partition metadata
          used at compile and execution time to prune scans.
        </Text>
        <Text>
          Two facts that trip up exam answers are worth stating up front. First,
          pruning uses clustering metadata that Snowflake records as data is loaded.
          An explicit clustering key is not required for pruning to occur. Second,
          clustering depth is not a yes-or-no flag. Official documentation defines
          it as the average depth of overlapping micro-partitions for specified
          columns. A smaller average depth means the table is better clustered on
          those columns.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Using Persisted Query Results",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/querying-persisted-results",
              },
              {
                title: "Optimizing the warehouse cache",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-cache",
              },
              {
                title: "Micro-partitions and Data Clustering",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Persisted query results" id="result-cache">
        <Text>
          When a query executes, official documentation says the result is persisted
          for a period of time. Snowflake can return that persisted result instead of
          re-executing the query when nothing relevant has changed. For persisted
          results of all sizes, the cache expires after 24 hours. Each time the
          persisted result is reused, Snowflake resets that 24-hour retention period,
          up to a maximum of 31 days from the date and time the query was first
          executed. After 31 days, the result is purged.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "run",
              label: "Query first executes",
              series: 0,
            },
            {
              id: "cache",
              label: "Persisted result cache",
              detail: "24 hours, reset on reuse, maximum 31 days",
              series: 1,
            },
            {
              id: "reuse",
              label: "Reuse if the syntax matches exactly",
              detail: "Blocked by RANDOM, changed data, hybrid tables, and similar cases",
              series: 2,
            },
          ]}
          edges={[
            { from: "run", to: "cache" },
            { from: "cache", to: "reuse" },
          ]}
        />
        <Text>
          Official documentation also notes that the security token used to access
          large persisted results (greater than 100 KB) expires after 6 hours. A new
          token can be retrieved while the result is still in cache. Smaller persisted
          results do not use an access token.
        </Text>
        <Text>
          Typically, query results are reused if all of the following official
          conditions are met:
        </Text>
        <BulletList
          items={[
            "The new query matches the previously executed query exactly. Any difference in syntax, including lowercase versus uppercase or the use of table aliases, inhibits 100 percent cache reuse.",
            "The query does not include non-reusable functions that return different results on successive runs, such as UUID_STRING, RANDOM, and RANDSTR.",
            "The query does not include external functions.",
            "The query does not select from hybrid tables.",
            "The table data contributing to the query result has not changed.",
            "The persisted result for the previous query is still available.",
            "The role accessing the cached results has the required privileges.",
          ]}
        />
        <Text>
          Result reuse is enabled by default and can be overridden at the account,
          user, and session level with the USE_CACHED_RESULT parameter. Set it to
          FALSE when you are benchmarking warehouse performance and do not want a
          Cloud Services result hit to hide execution time.
        </Text>
        <SqlBlock>
          {`ALTER SESSION SET USE_CACHED_RESULT = FALSE;

SELECT COUNT(*) FROM TAXI_SMALL;

ALTER SESSION SET USE_CACHED_RESULT = TRUE;`}
        </SqlBlock>
        <Callout tone="warning" lead="Do not treat every COUNT(*) as metadata-only">
          Official documentation describes persisted results and micro-partition
          metadata used for pruning. It does not say that every COUNT(*) is answered
          from metadata alone and never uses a warehouse. Do not generalize that way
          on the exam or in labs.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Using Persisted Query Results",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/querying-persisted-results",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="The warehouse table-data cache" id="warehouse-cache">
        <Text>
          A running warehouse maintains a cache of table data accessed as queries
          are processed. Subsequent queries on the same warehouse can read from that
          cache instead of from the table files. Official warehouse documentation
          states that the size of the cache is determined by the compute resources in
          the warehouse: a larger warehouse has a larger cache.
        </Text>
        <Text>
          This cache is dropped when the warehouse is suspended. After you resume the
          warehouse, initial queries may be slower until the cache is rebuilt. That is
          a different behavior from persisted query results, which are not tied to a
          warehouse remaining started. The Query Profile I/O statistic
          percentage_scanned_from_cache refers to this local disk cache, not to the
          24-hour result cache.
        </Text>
        <Table
          columns={["Official layer", "Where it lives", "What official docs emphasize"]}
          rows={[
            [
              "Persisted query results",
              "Cloud Services",
              "Exact query reuse for 24 hours, extendable to a maximum of 31 days; bypasses warehouse execution when conditions are met",
            ],
            [
              "Warehouse table-data cache",
              "Local disk on a running warehouse",
              "Helps subsequent scans on the same warehouse; dropped when the warehouse is suspended; larger warehouses have a larger cache",
            ],
            [
              "Micro-partition metadata",
              "Used by the service layer at compile and run time",
              "Enables pruning of micro-partitions, including columns with semi-structured data; not a substitute for naming a third official “cache product”",
            ],
          ]}
        />
        <Text>
          Official cache-optimization guidance ties auto-suspend to this trade-off.
          For tasks, Snowflake recommends immediate suspension. For DevOps, DataOps,
          and Data Science use cases, the recommendation is approximately 5 minutes,
          because the cache is less important for ad-hoc and unique queries. For query
          warehouses such as BI and SELECT workloads, official documentation recommends
          setting auto-suspend to at least 10 minutes to keep the cache for users.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Optimizing the warehouse cache",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-cache",
              },
              {
                title: "Warehouse considerations",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/warehouses-considerations",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Pruning without a clustering key" id="pruning">
        <Text>
          Snowflake stores table data in micro-partitions and maintains metadata for
          each one, including the range of values in each column. At query run time,
          that metadata enables precise pruning of micro-partitions, including columns
          containing semi-structured data. Official documentation states that a query
          whose filter predicate accesses 10 percent of the values in a range should
          ideally scan only 10 percent of the micro-partitions. Snowflake also uses
          columnar scanning, so an entire partition is not scanned if a query filters
          by only one column.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "meta",
              label: "Micro-partition min/max metadata",
              detail: "Recorded as data is loaded; no clustering key required",
              series: 0,
            },
            {
              id: "prune",
              label: "Prune partitions outside the filter",
              series: 1,
            },
            {
              id: "scan",
              label: "Scan only the remaining partitions",
              detail: "A subquery predicate does not prune",
              series: 2,
            },
          ]}
          edges={[
            { from: "meta", to: "prune" },
            { from: "prune", to: "scan" },
          ]}
        />
        <Text>
          As data is inserted or loaded, clustering metadata is collected and recorded
          for each micro-partition. Snowflake uses that information to skip unnecessary
          scans even when you have never defined a clustering key. Natural load order,
          such as time-series data arriving by date, often produces useful clustering
          on its own. An explicit clustering key is an additional, costed choice for
          very large tables whose query performance has degraded or needs tighter
          pruning than natural clustering provides.
        </Text>
        <Callout tone="warning" lead="Not every predicate prunes">
          Official micro-partition documentation states that not all predicate
          expressions can be used to prune. Snowflake does not prune micro-partitions
          based on a predicate with a subquery, even if the subquery results in a
          constant.
        </Callout>
        <Text>
          In the Query Profile or in GET_QUERY_OPERATOR_STATS, compare
          partitions_scanned with partitions_total. When those values are equal, the
          operator scanned every partition and pruning did not reduce the scan. When
          partitions_scanned is much smaller, pruning is working as intended.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Micro-partitions and Data Clustering",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Clustering keys and clustering depth" id="clustering">
        <Text>
          A clustering key co-locates similar rows in the same micro-partitions. Official
          documentation lists these benefits for very large tables: improved scan
          efficiency by skipping data that does not match filtering predicates, and
          better column compression, especially when other columns are strongly
          correlated with the clustering key. After a key is defined, future
          maintenance to keep the rows well clustered is performed automatically by
          Snowflake. You can drop or modify the key if your access patterns change.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "low",
              label: "Low clustering depth",
              detail: "Little range overlap; selective filters prune well",
              series: 0,
            },
            {
              id: "high",
              label: "High clustering depth",
              detail: "Overlapping ranges; a filter may still read most partitions",
              series: 2,
            },
          ]}
          edges={[
            {
              from: "low",
              to: "high",
              label: "average overlap",
              dashed: true,
            },
          ]}
        />
        <Text>
          Clustering keys are not intended for all tables. Initially clustering the
          data and maintaining that clustering consumes credits. Official documentation
          describes clustering as optimal when you require the fastest possible
          response times regardless of cost, or when the improved query performance
          offsets the credits required to cluster and maintain the table.
        </Text>
        <Text>
          Cardinality of the key is a critical design choice. Official documentation
          asks you to choose a column or expression that has a large enough number of
          distinct values to enable effective pruning, and a small enough number of
          distinct values to allow Snowflake to group rows in the same micro-partitions.
          A table can be clustered on a single key, which can contain one or more
          columns or expressions.
        </Text>
        <Text>
          Clustering depth measures the average depth (1 or greater) of the overlapping
          micro-partitions for specified columns. The smaller the average depth, the
          better clustered the table is on those columns. Depth of 1 means the
          micro-partitions do not overlap for the specified columns. Official
          documentation also says that query performance is ultimately the best
          indicator of how well-clustered a table is: if queries perform as needed, the
          table is likely well-clustered; if performance degrades over time, the table
          may benefit from clustering.
        </Text>
        <Text>
          Use SYSTEM$CLUSTERING_INFORMATION and SYSTEM$CLUSTERING_DEPTH to inspect a
          table. Pass the table name and, when you want to evaluate specific columns,
          a column list. These functions describe overlap and depth; they do not, by
          themselves, tell you to add a clustering key.
        </Text>
        <SqlBlock>
          {`SELECT SYSTEM$CLUSTERING_INFORMATION('TAXI_SMALL');

SELECT SYSTEM$CLUSTERING_DEPTH('TAXI_SMALL');

-- Optional: evaluate depth for a column you often filter on
SELECT SYSTEM$CLUSTERING_INFORMATION('TAXI_SMALL', '(PICKUP_DATETIME)');`}
        </SqlBlock>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Clustering Keys and Clustered Tables",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/tables-clustering-keys",
              },
              {
                title: "SYSTEM$CLUSTERING_INFORMATION",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/system_clustering_information",
              },
              {
                title: "SYSTEM$CLUSTERING_DEPTH",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/system_clustering_depth",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Callout tone="info" lead="What you need">
          Use a running warehouse and a table you can query, such as TAXI_SMALL.
          These labs are read-mostly. Do not define a clustering key on a shared
          lab table unless you own it and accept the credit cost of automatic
          clustering.
        </Callout>

        <Section heading="Lab 1 — Compare a result-cache hit with a forced re-execution">
          <Text>
            Run an identical SELECT twice, then disable result reuse and run it
            again. In Snowsight Query History, compare execution time and whether
            the later runs used persisted results.
          </Text>
          <SqlBlock>
            {`ALTER SESSION SET USE_CACHED_RESULT = TRUE;

SELECT PAYMENT_TYPE, COUNT(*) AS TRIPS
  FROM TAXI_SMALL
  GROUP BY PAYMENT_TYPE
  ORDER BY TRIPS DESC;

-- Run the exact same statement again, including case and spacing.
SELECT PAYMENT_TYPE, COUNT(*) AS TRIPS
  FROM TAXI_SMALL
  GROUP BY PAYMENT_TYPE
  ORDER BY TRIPS DESC;

-- This third form is not an exact match, so it should not get 100% result reuse.
select payment_type, count(*) as trips
  from taxi_small
  group by payment_type
  order by trips desc;

ALTER SESSION SET USE_CACHED_RESULT = FALSE;

SELECT PAYMENT_TYPE, COUNT(*) AS TRIPS
  FROM TAXI_SMALL
  GROUP BY PAYMENT_TYPE
  ORDER BY TRIPS DESC;

ALTER SESSION SET USE_CACHED_RESULT = TRUE;`}
          </SqlBlock>
        </Section>

        <Section heading="Lab 2 — Inspect pruning and the warehouse cache statistic">
          <Text>
            Run a selective filter and a less selective query, then inspect operator
            stats for the latest query. Compare partitions_scanned with
            partitions_total, and note percentage_scanned_from_cache as the local
            disk cache, not the result cache.
          </Text>
          <SqlBlock>
            {`SELECT *
  FROM TAXI_SMALL
  WHERE PICKUP_DATETIME >= '2017-01-01'
    AND PICKUP_DATETIME <  '2017-01-02';

SELECT *
  FROM TABLE(GET_QUERY_OPERATOR_STATS(LAST_QUERY_ID()));`}
          </SqlBlock>
        </Section>

        <Section heading="Lab 3 — Read clustering depth, without adding a key">
          <Text>
            Inspect current clustering metadata. Interpret average depth as overlap,
            not as a clustered-or-not switch. If a function errors because the table
            is small or the column list is invalid, switch to a larger table you can
            read, or omit the column-list argument.
          </Text>
          <SqlBlock>
            {`SHOW TABLES LIKE 'TAXI_SMALL';

SELECT SYSTEM$CLUSTERING_INFORMATION('TAXI_SMALL');

SELECT SYSTEM$CLUSTERING_DEPTH('TAXI_SMALL');`}
          </SqlBlock>
        </Section>
      </Section>

      <Section heading="Exam tips and traps" id="exam-tips">
        <BulletList
          items={[
            "Pruning can occur without an explicit clustering key. Snowflake records clustering metadata as data is loaded.",
            "Clustering depth is the average overlap of micro-partitions for specified columns. Smaller is better. It is not a Boolean clustered flag.",
            "Persisted query results and the warehouse table-data cache are different. Suspending a warehouse drops the warehouse cache; it does not, by itself, purge the 24-hour result cache.",
            "Result reuse requires an exact syntax match, including case and aliases, and is blocked by functions such as RANDOM, UUID_STRING, and RANDSTR, by external functions, by hybrid tables, and by changed table data.",
            "USE_CACHED_RESULT is the official parameter for disabling result reuse during tests.",
            "percentage_scanned_from_cache in the Query Profile is the warehouse local disk cache, not Cloud Services persisted results.",
            "A predicate that includes a subquery does not prune, even if the subquery is constant.",
            "Do not claim that every COUNT(*) is a metadata-only operation that never uses a warehouse.",
            "Clustering keys have credit costs. They are not the default recommendation for every table.",
          ]}
        />
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          links={[
            {
              title: "Using Persisted Query Results",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/querying-persisted-results",
            },
            {
              title: "Optimizing the warehouse cache",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-cache",
            },
            {
              title: "Warehouse considerations",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/warehouses-considerations",
            },
            {
              title: "Micro-partitions and Data Clustering",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions",
            },
            {
              title: "Clustering Keys and Clustered Tables",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/tables-clustering-keys",
            },
            {
              title: "SYSTEM$CLUSTERING_INFORMATION",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/system_clustering_information",
            },
            {
              title: "SYSTEM$CLUSTERING_DEPTH",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/system_clustering_depth",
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
            "State the official 24-hour persisted-result period, the reset on reuse, and the 31-day maximum.",
            "List the official conditions for result reuse, including exact syntax match and the functions that block reuse.",
            "Contrast persisted query results with the warehouse table-data cache, including what happens when a warehouse is suspended.",
            "Recall official auto-suspend guidance: immediate for tasks, about 5 minutes for ad-hoc work, at least 10 minutes for BI and SELECT warehouses.",
            "Explain that pruning uses micro-partition metadata and does not require an explicit clustering key, and that subquery predicates do not prune.",
            "Define clustering depth as average micro-partition overlap, and use SYSTEM$CLUSTERING_INFORMATION or SYSTEM$CLUSTERING_DEPTH to inspect a table.",
            "Know that clustering keys have credit costs and are intended for very large tables whose workload benefits from the key.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 5.2 quiz, then continue with Lesson
          5.3 on search optimization, the Query Acceleration Service, and materialized
          views.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 5.2 quiz: Caching, Pruning, and Clustering",
              site: "Course page",
              href: QUIZ_52,
            },
            {
              title: "Lesson 5.3: Search Optimization, QAS, and Materialized Views",
              site: "Course page",
              href: LESSON_53,
            },
            {
              title: "Lesson 5.1 quiz: Query Profile and Query History",
              site: "Course page",
              href: QUIZ_51,
            },
            {
              title: "Lesson 5.1: Query Profile and Query History",
              site: "Course page",
              href: LESSON_51,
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
