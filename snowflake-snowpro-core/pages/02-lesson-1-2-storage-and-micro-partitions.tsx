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
  computeDAGLayout,
  useMemo,
  useGrokTheme,
} from "grok/canvas";

const HUB =
  "00-hub.html";
const LESSON_11 =
  "01-lesson-1-1-snowflake-architecture.html";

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

type RankedNode = {
  id: string;
  label: string;
  detail?: string;
  series?: number;
  kind?: string;
};

type RankedEdge = {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
};

function wrapLines(text: string, maxChars: number): string[] {
  if (text.length <= maxChars) {
    return [text];
  }
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? current + " " + word : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines.slice(0, 3);
}

function RankedDiagram({
  nodes,
  edges,
  nodeWidth = 150,
  nodeHeight = 76,
}: {
  nodes: RankedNode[];
  edges: RankedEdge[];
  nodeWidth?: number;
  nodeHeight?: number;
}) {
  const theme = useGrokTheme();
  const layout = useMemo(() => {
    return computeDAGLayout({
      nodes: nodes.map((node) => ({ id: node.id })),
      edges: edges.map((edge) => ({ from: edge.from, to: edge.to })),
      direction: "vertical",
      nodeWidth,
      nodeHeight,
      rankGap: 48,
      nodeGap: 14,
      padding: 10,
    });
  }, [nodes, edges, nodeWidth, nodeHeight]);

  const nodeById: Record<string, RankedNode> = {};
  for (const node of nodes) {
    nodeById[node.id] = node;
  }
  const edgeByEnds: Record<string, RankedEdge> = {};
  for (const edge of edges) {
    edgeByEnds[edge.from + "->" + edge.to] = edge;
  }
  const layoutNodeById: Record<
    string,
    { id: string; x: number; y: number; rank: number }
  > = {};
  for (const node of layout.nodes) {
    layoutNodeById[node.id] = node;
  }

  const parentChildren: Record<string, string[]> = {};
  for (const edge of edges) {
    const list = parentChildren[edge.from] ?? [];
    list.push(edge.to);
    parentChildren[edge.from] = list;
  }

  const drawn = new Set<string>();
  const connectors: JSX.Element[] = [];

  for (const parentId of Object.keys(parentChildren)) {
    const parent = layoutNodeById[parentId];
    if (!parent) {
      continue;
    }
    const kids = (parentChildren[parentId] ?? []).flatMap((id) => {
      const kid = layoutNodeById[id];
      return kid && kid.rank === parent.rank + 1 ? [kid] : [];
    });
    if (kids.length === 0) {
      continue;
    }
    const busY =
      (parent.y + nodeHeight + Math.min(...kids.map((kid) => kid.y))) / 2;
    const parentX = parent.x + nodeWidth / 2;
    connectors.push(
      <line
        key={parentId + "-stem"}
        x1={parentX}
        y1={parent.y + nodeHeight}
        x2={parentX}
        y2={busY}
        stroke={theme.border.strong}
        strokeWidth={1.5}
      />,
    );
    if (kids.length > 1) {
      const xs = kids.map((kid) => kid.x + nodeWidth / 2);
      connectors.push(
        <line
          key={parentId + "-bus"}
          x1={Math.min(...xs)}
          y1={busY}
          x2={Math.max(...xs)}
          y2={busY}
          stroke={theme.border.strong}
          strokeWidth={1.5}
        />,
      );
    }
    for (const kid of kids) {
      const key = parentId + "->" + kid.id;
      const meta = edgeByEnds[key];
      const kidX = kid.x + nodeWidth / 2;
      connectors.push(
        <line
          key={key + "-drop"}
          x1={kidX}
          y1={busY}
          x2={kidX}
          y2={kid.y}
          stroke={theme.border.strong}
          strokeWidth={1.5}
          strokeDasharray={meta?.dashed ? "5 4" : undefined}
        />,
      );
      if (meta?.label) {
        connectors.push(
          <text
            key={key + "-label"}
            x={kidX + 6}
            y={busY + (kid.y - busY) / 2 + 3}
            fill={theme.text.tertiary}
            fontFamily={theme.font.family}
            fontSize={10}
          >
            {meta.label}
          </text>,
        );
      }
      drawn.add(key);
    }
  }

  for (const edge of layout.edges) {
    const key = edge.from + "->" + edge.to;
    if (drawn.has(key)) {
      continue;
    }
    const meta = edgeByEnds[key];
    connectors.push(
      <g key={key}>
        <line
          x1={edge.sourceX}
          y1={edge.sourceY}
          x2={edge.targetX}
          y2={edge.targetY}
          stroke={theme.border.strong}
          strokeWidth={1.5}
          strokeDasharray={meta?.dashed ? "5 4" : undefined}
        />
        {meta?.label ? (
          <text
            x={(edge.sourceX + edge.targetX) / 2}
            y={(edge.sourceY + edge.targetY) / 2 - 4}
            textAnchor="middle"
            fill={theme.text.tertiary}
            fontFamily={theme.font.family}
            fontSize={10}
          >
            {meta.label}
          </text>
        ) : null}
      </g>,
    );
  }

  const maxChars = Math.max(12, Math.floor((nodeWidth - 16) / 7));

  return (
    <div style={{ width: "100%" }}>
      <svg
        width="100%"
        viewBox={"0 0 " + layout.width + " " + layout.height}
        role="img"
        style={{ display: "block", height: "auto" }}
      >
        {connectors}
        {layout.nodes.map((placed) => {
          const node = nodeById[placed.id];
          if (!node) {
            return null;
          }
          const accent =
            node.series !== undefined &&
            node.series < theme.dataviz.categorical.length
              ? theme.dataviz.categorical[node.series]
              : theme.dataviz.other;
          const labelLines = wrapLines(node.label, maxChars);
          const detailLines = node.detail ? wrapLines(node.detail, maxChars) : [];
          const textY = placed.y + 18;
          return (
            <g key={placed.id}>
              <title>
                {node.detail ? node.label + " — " + node.detail : node.label}
              </title>
              <rect
                x={placed.x}
                y={placed.y}
                width={nodeWidth}
                height={nodeHeight}
                rx={theme.radius.md}
                fill={theme.bg.elevated}
                stroke={theme.border.default}
                strokeWidth={1}
              />
              <rect
                x={placed.x}
                y={placed.y}
                width={5}
                height={nodeHeight}
                rx={2}
                fill={accent}
              />
              {labelLines.map((line, index) => (
                <text
                  key={"l" + index}
                  x={placed.x + 12}
                  y={textY + index * 14}
                  fill={theme.text.primary}
                  fontFamily={theme.font.family}
                  fontSize={12}
                  fontWeight={theme.weight.semibold}
                >
                  {line}
                </text>
              ))}
              {detailLines.map((line, index) => (
                <text
                  key={"d" + index}
                  x={placed.x + 12}
                  y={textY + labelLines.length * 14 + 4 + index * 13}
                  fill={theme.text.secondary}
                  fontFamily={theme.font.family}
                  fontSize={10}
                >
                  {line}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function Lesson12() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 1.2: Storage & Micro-partitions"
      summary="Module 1, Lesson 2. Intermediate, about 90–120 minutes including labs. How Snowflake stores data in micro-partitions, how pruning and clustering work, and how DML, Time Travel, Fail-safe, and cloning relate to physical storage."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "Learning objectives", id: "learning-objectives" },
          { label: "Part 1 — Physical storage", id: "part-1" },
          { label: "Part 2 — Metadata and pruning", id: "part-2" },
          { label: "Part 3 — Clustering and clustering keys", id: "part-3" },
          { label: "Revisit your weak spots", id: "weak-spots" },
          { label: "Part 4 — Immutable micro-partitions and DML", id: "part-4" },
          { label: "Part 5 — Time Travel, Fail-safe, and cloning", id: "part-5" },
          { label: "Part 6 — Hands-on labs", id: "part-6" },
          { label: "Part 7 — Exam traps", id: "part-7" },
          { label: "Part 8 — Official documentation", id: "part-8" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 1 · Lesson 2 · 90–120 minutes">
        In Lesson 1.1 you learned that Snowflake separates persistent storage
        from compute. This lesson examines how Snowflake actually stores data,
        how it finds the data a query needs, and why some queries are
        dramatically faster than others. You have already completed the Lesson
        1.2 practice exam (8/10) and the advanced exam (9/10). A short section
        later revisits the two weaker areas from the practice exam.
      </Callout>

      <Section heading="Learning objectives" id="learning-objectives">
        <Text>By the end of this lesson, you should understand:</Text>
        <NumberedList
          items={[
            "Columnar storage and micro-partition organization.",
            "Micro-partition metadata and partition pruning.",
            "Natural clustering, clustering keys, and clustering depth.",
            "Immutable micro-partitions and the impact of DML.",
            "Time Travel, Fail-safe, and zero-copy cloning at the storage level.",
            "How to inspect storage and query performance using SQL.",
          ]}
        />
        <Text>
          Official Snowflake documentation is the primary reference. Where it
          helps, the lesson also compares these ideas with Spark and Iceberg,
          which you already know.
        </Text>
      </Section>

      <Section heading="Part 1 — How Snowflake physically stores data" id="part-1">
        <Section heading="1.1 Logical tables versus physical storage">
          <Text>
            When you create a Snowflake table, you define a logical structure
            containing rows and columns.
          </Text>
          <SqlBlock>{`CREATE TABLE TAXI_TRIPS (
    TRIP_ID INTEGER,
    PICKUP_DATE DATE,
    VENDOR_ID INTEGER,
    FARE_AMOUNT NUMBER(10,2)
);`}</SqlBlock>
          <Text>
            Snowflake does not simply store the entire table as one large
            row-oriented file. Instead, it divides table data into smaller
            physical storage units called micro-partitions.
          </Text>
          <RankedDiagram
            nodes={[
              {
                id: "logical",
                label: "TAXI_TRIPS (logical table)",
                detail: "The rows and columns you query",
                series: 0,
              },
              {
                id: "mp1",
                label: "MP-1",
                detail: "Jan 1–3 · IDs 1–3",
                series: 1,
              },
              {
                id: "mp2",
                label: "MP-2",
                detail: "Feb 1–2 · IDs 4–5",
                series: 1,
              },
              {
                id: "mp3",
                label: "MP-3",
                detail: "Mar 1 · ID 6",
                series: 1,
              },
            ]}
            edges={[
              { from: "logical", to: "mp1" },
              { from: "logical", to: "mp2" },
              { from: "logical", to: "mp3" },
            ]}
          />
          <Text>
            Official documentation describes micro-partitions as contiguous
            storage units with column-oriented data inside each partition. Real
            micro-partitions are much larger than a toy example, and their
            boundaries are automatically determined.
          </Text>
        </Section>

        <Section heading="1.2 Micro-partition properties">
          <Table
            columns={["Property", "Snowflake behavior"]}
            rows={[
              ["Typical size", "50–500 MB uncompressed"],
              ["Physical representation", "Compressed, columnar"],
              ["Partition creation", "Automatic"],
              [
                "Partition boundaries",
                "Based largely on data loading and modification patterns",
              ],
              [
                "Partition metadata",
                "Column ranges, distinct values, other statistics",
              ],
              [
                "Partition pruning",
                "Automatically performed during query optimization",
              ],
              [
                "Partition updates",
                "Immutable storage units; changes create new partitions",
              ],
            ]}
          />
          <Text>
            The 50–500 MB figure refers to uncompressed logical data size, not
            necessarily the bytes physically billed after compression.
          </Text>
        </Section>

        <Section heading="1.3 Why columnar storage matters">
          <Text>
            Suppose your table contains 30 columns but your query needs only two:
          </Text>
          <SqlBlock>{`SELECT PICKUP_DATE, SUM(FARE_AMOUNT)
FROM TAXI_TRIPS
GROUP BY PICKUP_DATE;`}</SqlBlock>
          <Text>
            A columnar layout allows Snowflake to focus on the columns required
            by the query instead of reading every column value. Two separate
            optimizations are involved:
          </Text>
          <BulletList
            items={[
              "Column pruning: avoid reading unnecessary columns.",
              "Micro-partition pruning: avoid scanning partitions that cannot satisfy the query conditions.",
            ]}
          />
          <Text>
            These are different concepts, and both are important for the exam.
          </Text>
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "Micro-partitions and data clustering",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions",
                },
              ]}
            />
          </Section>
          <Callout lead="Spark and Iceberg comparison">
            Iceberg generally organizes table data into data files and tracks
            them through metadata and manifests. Snowflake's native managed
            tables use automatically maintained micro-partitions and internal
            metadata. Both can skip irrelevant data, but their storage management
            mechanisms differ.
          </Callout>
        </Section>
      </Section>

      <Section heading="Part 2 — Micro-partition metadata and pruning" id="part-2">
        <Section heading="2.1 What metadata does Snowflake maintain?">
          <Text>For each micro-partition, Snowflake records information such as:</Text>
          <BulletList
            items={[
              "Minimum and maximum column values.",
              "Number of distinct values.",
              "Other statistics useful for optimization.",
            ]}
          />
          <Text>Consider this simplified example:</Text>
          <Table
            columns={["Partition", "Min pickup date", "Max pickup date", "Rows"]}
            rows={[
              ["MP-1", "Jan 1", "Jan 10", "1 million"],
              ["MP-2", "Jan 11", "Jan 20", "1 million"],
              ["MP-3", "Jan 21", "Jan 31", "1 million"],
              ["MP-4", "Feb 1", "Feb 10", "1 million"],
              ["MP-5", "Feb 11", "Feb 20", "1 million"],
              ["MP-6", "Feb 21", "Feb 28", "1 million"],
            ]}
          />
          <Text>Now execute:</Text>
          <SqlBlock>{`SELECT SUM(FARE_AMOUNT)
FROM TAXI_TRIPS
WHERE PICKUP_DATE BETWEEN '2026-02-01'
                      AND '2026-02-28';`}</SqlBlock>
          <Text>
            In this illustration, three of the six partitions need to be scanned.
            Snowflake can eliminate the January partitions using their date-range
            metadata without scanning their stored rows.
          </Text>
          <Callout lead="Key insight">
            Snowflake can avoid reading irrelevant micro-partitions by using
            metadata, without first scanning the data inside them.
          </Callout>
          <RankedDiagram
            nodes={[
              {
                id: "q",
                label: "Filter: pickup_date in February",
                detail: "Pruning uses min/max metadata, not a full table scan",
                series: 0,
              },
              {
                id: "skip",
                label: "Skip MP-1, MP-2, MP-3",
                detail: "January ranges are outside the filter",
                series: 2,
              },
              {
                id: "scan",
                label: "Scan MP-4, MP-5, MP-6",
                detail: "February ranges overlap the predicate",
                series: 1,
              },
            ]}
            edges={[
              { from: "q", to: "skip", label: "prune" },
              { from: "q", to: "scan", label: "read" },
            ]}
          />
        </Section>

        <Section heading="2.2 Why data ordering matters">
          <Text>
            Now imagine that the same six partitions each contain a random
            mixture of January and February data.
          </Text>
          <Table
            columns={["Partition", "Min date", "Max date"]}
            rows={[
              ["MP-1", "Jan 1", "Feb 25"],
              ["MP-2", "Jan 3", "Feb 28"],
              ["MP-3", "Jan 1", "Feb 27"],
              ["MP-4", "Jan 2", "Feb 26"],
              ["MP-5", "Jan 1", "Feb 28"],
              ["MP-6", "Jan 4", "Feb 28"],
            ]}
          />
          <Text>
            Even if your query only needs February, every partition's date range
            overlaps February. Consequently, Snowflake may have to scan all six
            partitions. This illustrates the relationship between data clustering
            and partition pruning.
          </Text>
        </Section>

        <Section heading="2.3 Pruning limitations">
          <Text>
            Pruning is not guaranteed merely because a query has a WHERE clause.
            It depends on the predicate, metadata, data distribution, and query
            optimization.
          </Text>
          <Text>For example, this filter is often pruning-friendly when dates are well clustered:</Text>
          <SqlBlock>{`-- Often pruning-friendly when dates are well clustered
SELECT *
FROM TAXI_TRIPS
WHERE PICKUP_DATE >= '2026-02-01'
  AND PICKUP_DATE < '2026-03-01';`}</SqlBlock>
          <Text>Compare this with a filter involving a subquery:</Text>
          <SqlBlock>{`SELECT *
FROM TAXI_TRIPS
WHERE PICKUP_DATE = (
    SELECT MAX(PICKUP_DATE)
    FROM TAXI_TRIPS
);`}</SqlBlock>
          <Text>
            Snowflake's micro-partition documentation specifically identifies
            predicates involving subqueries as a limitation for pruning, even
            when the subquery produces a constant.
          </Text>
          <Callout lead="Exam tip">
            Do not assume that every filter produces effective partition pruning.
            Data distribution and predicate structure both matter.
          </Callout>
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "Micro-partition pruning and its limitations",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions",
                },
                {
                  title: "Exploring the query history and Query Profile",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/performance-query-exploring",
                },
              ]}
            />
          </Section>
        </Section>
      </Section>

      <Section heading="Part 3 — Natural clustering and clustering keys" id="part-3">
        <Section heading="3.1 Natural clustering">
          <Text>
            Snowflake automatically organizes rows into micro-partitions based on
            the order in which data is loaded. Suppose taxi data arrives daily:
            January 1 data is loaded first, then January 2, then January 3. The
            resulting micro-partitions may already have relatively narrow date
            ranges.
          </Text>
          <Text>
            This is called natural clustering. It does not require an explicit
            clustering key.
          </Text>
        </Section>

        <Section heading="3.2 What is clustering depth?">
          <Text>
            Clustering depth measures how much micro-partition ranges overlap for
            a specified clustering expression. Official documentation defines
            average depth as the average overlap depth of each micro-partition in
            the table for the columns you evaluate. A high number indicates the
            table is not well clustered on that expression.
          </Text>
          <Text>
            Imagine two tables. In a well-clustered table, ranges have little
            overlap, so selective date filters can prune effectively. In a poorly
            clustered table, overlapping ranges make it harder to skip partitions.
          </Text>
          <SqlBlock>
            {"Well clustered (low depth, little overlap)\nJan -------- Feb -------- Mar -------- Apr\nMP-1 [=======]\nMP-2          [=======]\nMP-3                   [=======]\nA date filter can skip most partitions.\n\nPoorly clustered (high depth, overlapping ranges)\nJan -------- Feb -------- Mar -------- Apr\nMP-1 [=======================]\nMP-2 [=======================]\nMP-3 [=======================]\nA date filter may still read every partition."}
          </SqlBlock>
          <Text>
            Generally, lower average clustering depth indicates better clustering
            for the chosen expression. However, clustering depth is not a
            universal performance score. It depends on the columns being
            evaluated, data distribution, and query patterns.
          </Text>
        </Section>

        <Section heading="3.3 Explicit clustering keys">
          <Text>You can define a clustering key:</Text>
          <SqlBlock>{`CREATE TABLE LARGE_TAXI_TRIPS (
    TRIP_ID INTEGER,
    PICKUP_DATE DATE,
    FARE_AMOUNT NUMBER(10,2)
)
CLUSTER BY (PICKUP_DATE);`}</SqlBlock>
          <Text>Or add one later:</Text>
          <SqlBlock>{`ALTER TABLE LARGE_TAXI_TRIPS
CLUSTER BY (PICKUP_DATE);`}</SqlBlock>
          <Text>
            This tells Snowflake to maintain a clustering organization based on
            PICKUP_DATE. You should not define clustering keys for every table.
            Snowflake recommends explicit clustering primarily for very large
            tables, often multiple terabytes, where selective queries benefit
            enough to justify maintenance costs.
          </Text>
        </Section>

        <Section heading="3.4 How to choose clustering keys">
          <Text>Good candidates often include:</Text>
          <BulletList
            items={[
              "Columns frequently used in selective WHERE conditions.",
              "Columns frequently used in joins.",
              "Date expressions when raw timestamps have excessively high cardinality.",
            ]}
          />
          <SqlBlock>{`CLUSTER BY (TO_DATE(PICKUP_TIMESTAMP))`}</SqlBlock>
          <Text>
            This can be preferable to clustering directly on a timestamp
            containing millions of distinct values. For multi-column clustering
            keys, Snowflake generally recommends ordering columns from lower
            cardinality to higher cardinality and keeping the number of
            expressions modest.
          </Text>
        </Section>

        <Section heading="3.5 Automatic Clustering — 2026 update">
          <Text>
            Snowflake's current documentation describes two Automatic Clustering
            implementations:
          </Text>
          <BulletList
            items={[
              "Optima Clustering: the newer autonomous clustering implementation. It bills based on uncompressed data volume ingested, not compute hours, and can use up to 1 KB total across clustering key columns.",
              "Clustering Classic: the previous implementation, still used for existing clustered tables. It uses serverless compute hours and only the first 5 bytes of each clustering key column.",
            ]}
          />
          <Text>
            Starting 1 September 2026, newly clustered tables use Optima
            Clustering. Tables that were already clustered remain on Clustering
            Classic; changing the clustering key does not migrate a table, and
            there is no migrate command. You can tell the versions apart with
            SYSTEM$CLUSTERING_INFORMATION or the VERSION column in
            AUTOMATIC_CLUSTERING_HISTORY (OPTIMA or CLASSIC). For Optima tables,
            some older clustering fields such as total_constant_partition_count
            and partition_depth_histogram are not available.
          </Text>
          <Callout lead="Exam focus">
            For COF-C03, focus on the enduring concepts: what clustering keys do,
            why pruning improves, and why clustering has a cost. Do not assume
            that the newest service implementation is necessarily tested in your
            exam version.
          </Callout>
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "Clustering keys and clustered tables",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/tables-clustering-keys",
                },
                {
                  title: "Automatic Clustering",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/tables-auto-reclustering",
                },
                {
                  title: "SYSTEM$CLUSTERING_INFORMATION",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/sql-reference/functions/system_clustering_information",
                },
              ]}
            />
          </Section>
        </Section>
      </Section>

      <Section heading="Revisit your weak spots" id="weak-spots">
        <Text>
          On the Lesson 1.2 practice exam you scored 8/10. These were the two
          weaker areas. Both are already taught above; this section restates them
          in exam terms.
        </Text>
        <Callout tone="warning" lead="Interpreting clustering depth">
          Clustering depth is the average overlap of micro-partitions for a
          specified expression, not a simple yes-or-no flag that a table is
          clustered. Lower average depth generally means less overlap and better
          clustering on that expression, which can improve pruning for matching
          filters. A depth figure is not a universal performance score: it
          depends on the columns you evaluate, the data distribution, and how
          queries actually filter the table.
        </Callout>
        <Callout tone="warning" lead="Pruning does not require an explicit clustering key">
          Partition pruning uses micro-partition metadata, such as column min and
          max values, during query optimization. Snowflake creates those
          partitions and that metadata automatically. If data is naturally well
          ordered from the way it was loaded, selective filters can already skip
          partitions. An explicit clustering key is an optional maintenance
          mechanism for very large tables, not a prerequisite for pruning.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Clustering depth",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/tables-clustering-keys",
              },
              {
                title: "SYSTEM$CLUSTERING_INFORMATION",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/system_clustering_information",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Part 4 — Immutable micro-partitions and DML" id="part-4">
        <Section heading="4.1 What does immutable mean?">
          <Text>A micro-partition is not modified in place. Suppose a micro-partition contains:</Text>
          <Table
            columns={["Trip ID", "Fare"]}
            rows={[
              ["101", "10"],
              ["102", "20"],
              ["103", "30"],
            ]}
          />
          <Text>You execute:</Text>
          <SqlBlock>{`UPDATE TAXI_TRIPS
SET FARE_AMOUNT = 25
WHERE TRIP_ID = 102;`}</SqlBlock>
          <Text>
            Conceptually, Snowflake produces new storage representing the modified
            data rather than overwriting the original micro-partition in place.
            The old version (101 → 10, 102 → 20, 103 → 30) remains as a prior
            storage version; the new version has 102 → 25. This is a simplified
            copy-on-write illustration. Actual storage rewriting can involve
            multiple partitions and optimizations. The design supports historical
            data retention and snapshot-style operations.
          </Text>
        </Section>

        <Section heading="4.2 Why frequent updates can be expensive">
          <Text>Frequent UPDATE, DELETE, and MERGE operations may cause:</Text>
          <BulletList
            items={[
              "New micro-partitions to be created.",
              "Historical partition versions to be retained.",
              "Storage growth during Time Travel and Fail-safe.",
              "Degradation in clustering quality.",
              "Additional compute work.",
            ]}
          />
          <Text>
            This does not mean Snowflake cannot handle updates. It means that
            write patterns and table design matter. In a data engineering
            pipeline, processing many small updates individually may be less
            efficient than batching changes into fewer MERGE operations.
          </Text>
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "Immutable micro-partitions and DML",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions",
                },
                {
                  title: "Understanding storage cost",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/cost-understanding-data-storage",
                },
              ]}
            />
          </Section>
        </Section>
      </Section>

      <Section heading="Part 5 — Time Travel, Fail-safe, and zero-copy cloning" id="part-5">
        <Text>
          These topics will receive deeper treatment in the data protection
          module, but their relationship to physical storage is important now.
        </Text>
        <Section heading="5.1 Time Travel">
          <Text>
            Time Travel allows you to query earlier versions of data within the
            configured retention period.
          </Text>
          <SqlBlock>{`SELECT *
FROM TAXI_TRIPS
AT (OFFSET => -300);`}</SqlBlock>
          <Text>
            This requests the table's state five minutes ago, provided that
            historical state is within its retention period.
          </Text>
        </Section>
        <Section heading="5.2 Fail-safe">
          <Text>
            Fail-safe is a separate recovery period for permanent tables,
            intended for exceptional recovery by Snowflake, not normal historical
            querying.
          </Text>
          <Table
            columns={["Table type", "Time Travel", "Fail-safe"]}
            rows={[
              ["Permanent, Standard Edition", "0 or 1 day", "7 days"],
              ["Permanent, Enterprise+", "0–90 days", "7 days"],
              ["Transient", "0 or 1 day", "None"],
              ["Temporary", "0 or 1 day, limited by session lifetime", "None"],
            ]}
          />
          <Text>
            The standard Time Travel default is one day. Fail-safe is not a
            replacement for Time Travel and is not directly queryable by users.
          </Text>
        </Section>
        <Section heading="5.3 Zero-copy cloning">
          <Text>
            Snowflake can create a clone of a table without immediately
            duplicating all its physical data.
          </Text>
          <SqlBlock>{`CREATE TABLE TAXI_TRIPS_CLONE
CLONE TAXI_TRIPS;`}</SqlBlock>
          <Text>
            Initially, the source and clone can reference the same underlying
            storage. As the source and clone change independently, new storage is
            created for the diverging data. This is useful for development
            environments, testing, and data snapshots.
          </Text>
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "Understanding and using Time Travel",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/data-time-travel",
                },
                {
                  title: "Understanding and viewing Fail-safe",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/data-failsafe",
                },
                {
                  title: "Cloning considerations",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/object-clone",
                },
              ]}
            />
          </Section>
        </Section>
      </Section>

      <Section heading="Part 6 — Hands-on Snowflake labs" id="part-6">
        <Text>
          These labs use CORE_LEARN_DB and CORE_LEARN_WH from Lesson 1.1. They
          are designed to demonstrate the concepts, not to benchmark production
          performance. The larger experiment creates one million rows, which is
          modest for Snowflake but sufficient for basic exploration.
        </Text>

        <Section heading="Lab 1 — Create a reproducible dataset" caption="About 10 minutes">
          <SqlBlock>{`USE WAREHOUSE CORE_LEARN_WH;

CREATE SCHEMA IF NOT EXISTS CORE_LEARN_DB.LAB;
USE SCHEMA CORE_LEARN_DB.LAB;

CREATE OR REPLACE TABLE TAXI_LARGE AS
SELECT
    SEQ4() AS TRIP_ID,
    DATEADD(
        DAY,
        MOD(UNIFORM(0, 365, RANDOM()), 365),
        '2025-01-01'::DATE
    ) AS PICKUP_DATE,
    UNIFORM(1, 5, RANDOM()) AS VENDOR_ID,
    UNIFORM(1, 100, RANDOM()) AS FARE_AMOUNT
FROM TABLE(GENERATOR(ROWCOUNT => 1000000));

SELECT
    COUNT(*) AS ROW_COUNT,
    MIN(PICKUP_DATE) AS MIN_DATE,
    MAX(PICKUP_DATE) AS MAX_DATE
FROM TAXI_LARGE;`}</SqlBlock>
          <Text>Expected results:</Text>
          <BulletList
            items={[
              "1,000,000 rows.",
              "Pickup dates distributed across 2025.",
              "Five possible vendor IDs.",
              "Fare amounts from 1 to 99.",
            ]}
          />
          <Text>
            SEQ4() is not guaranteed to produce a gap-free sequence; that is fine
            for this experiment.
          </Text>
        </Section>

        <Section heading="Lab 2 — Inspect clustering information">
          <SqlBlock>{`SELECT SYSTEM$CLUSTERING_INFORMATION(
    'CORE_LEARN_DB.LAB.TAXI_LARGE',
    '(PICKUP_DATE)'
);`}</SqlBlock>
          <Text>
            The function returns JSON containing clustering statistics, including
            total_partition_count, total_constant_partition_count,
            average_overlaps, average_depth, and partition_depth_histogram. For
            tables that use Optima Clustering, total_constant_partition_count and
            partition_depth_histogram are not available. This lab table has no
            clustering key, so those older fields should still appear.
          </Text>
          <Text>You can extract individual fields:</Text>
          <SqlBlock>{`SELECT
    INFO:total_partition_count::NUMBER
        AS TOTAL_PARTITIONS,
    INFO:average_overlaps::FLOAT
        AS AVG_OVERLAPS,
    INFO:average_depth::FLOAT
        AS AVG_DEPTH
FROM (
    SELECT PARSE_JSON(
        SYSTEM$CLUSTERING_INFORMATION(
            'CORE_LEARN_DB.LAB.TAXI_LARGE',
            '(PICKUP_DATE)'
        )
    ) AS INFO
);`}</SqlBlock>
          <Text>
            Interpretation: a lower average depth generally indicates less
            overlap for the evaluated expression. Do not expect specific numerical
            results. Snowflake controls partition creation, and your results
            depend on the data and execution environment.
          </Text>
        </Section>

        <Section heading="Lab 3 — Compare randomly ordered and date-ordered data">
          <Text>First, create a second table organized by pickup date.</Text>
          <SqlBlock>{`CREATE OR REPLACE TABLE TAXI_ORDERED AS
SELECT *
FROM TAXI_LARGE
ORDER BY PICKUP_DATE;`}</SqlBlock>
          <Text>Now compare clustering information:</Text>
          <SqlBlock>{`SELECT
    'RANDOM' AS TABLE_NAME,
    PARSE_JSON(
        SYSTEM$CLUSTERING_INFORMATION(
            'CORE_LEARN_DB.LAB.TAXI_LARGE',
            '(PICKUP_DATE)'
        )
    ):average_depth::FLOAT AS AVG_DEPTH

UNION ALL

SELECT
    'ORDERED',
    PARSE_JSON(
        SYSTEM$CLUSTERING_INFORMATION(
            'CORE_LEARN_DB.LAB.TAXI_ORDERED',
            '(PICKUP_DATE)'
        )
    ):average_depth::FLOAT;`}</SqlBlock>
          <Text>
            The ordered table may have lower clustering depth because nearby
            dates are more likely to be placed together. For a small dataset,
            both tables might contain very few micro-partitions, so the difference
            may be negligible.
          </Text>
          <Callout lead="Important">
            ORDER BY during table creation is not the same as defining a
            maintained clustering key. Future inserts and updates can change the
            table's physical organization.
          </Callout>
        </Section>

        <Section heading="Lab 4 — Measure partition pruning">
          <Text>Execute a query against each table.</Text>
          <SqlBlock>{`ALTER SESSION SET USE_CACHED_RESULT = FALSE;

SELECT SUM(FARE_AMOUNT)
FROM TAXI_LARGE
WHERE PICKUP_DATE >= '2025-06-01'
  AND PICKUP_DATE < '2025-07-01';

SELECT SUM(FARE_AMOUNT)
FROM TAXI_ORDERED
WHERE PICKUP_DATE >= '2025-06-01'
  AND PICKUP_DATE < '2025-07-01';`}</SqlBlock>
          <Text>
            Then inspect the two query profiles in Snowsight. Alternatively,
            inspect recent query history:
          </Text>
          <SqlBlock>{`SELECT
    QUERY_TEXT,
    PARTITIONS_SCANNED,
    PARTITIONS_TOTAL,
    BYTES_SCANNED,
    TOTAL_ELAPSED_TIME
FROM TABLE(
    INFORMATION_SCHEMA.QUERY_HISTORY(
        RESULT_LIMIT => 50
    )
)
WHERE QUERY_TEXT ILIKE '%SUM(FARE_AMOUNT)%'
  AND QUERY_TYPE = 'SELECT'
ORDER BY START_TIME DESC;`}</SqlBlock>
          <Text>
            PARTITIONS_SCANNED and PARTITIONS_TOTAL are documented query history
            fields. You can calculate a pruning ratio as 1 minus partitions
            scanned divided by partitions total. For example, if 20 of 100
            partitions were scanned, the pruning ratio is 80%.
          </Text>
          <Text>
            A higher pruning ratio is often desirable for a selective query, but
            it is not a universal performance score. Query runtime also depends
            on compute, caching, joins, and other operations.
          </Text>
          <Text>Restore the normal result-cache setting afterward:</Text>
          <SqlBlock>{`ALTER SESSION UNSET USE_CACHED_RESULT;`}</SqlBlock>
        </Section>

        <Section heading="Lab 5 — Observe Time Travel and cloning">
          <Text>
            This lab uses a separate small table to avoid affecting the larger
            dataset.
          </Text>
          <SqlBlock>{`CREATE OR REPLACE TABLE VERSION_TEST (
    ID INTEGER,
    AMOUNT INTEGER
);

INSERT INTO VERSION_TEST VALUES
    (1, 100),
    (2, 200);

SELECT * FROM VERSION_TEST;

UPDATE VERSION_TEST
SET AMOUNT = 999
WHERE ID = 1;

SET UPDATE_QID = (SELECT LAST_QUERY_ID());

-- Current data
SELECT * FROM VERSION_TEST;

-- Data immediately before the UPDATE
SELECT *
FROM VERSION_TEST
BEFORE(STATEMENT => $UPDATE_QID);`}</SqlBlock>
          <Text>
            The historical query should show AMOUNT = 100 for ID 1, while the
            current table shows 999. Now create a clone:
          </Text>
          <SqlBlock>{`CREATE OR REPLACE TABLE VERSION_TEST_CLONE
CLONE VERSION_TEST;

UPDATE VERSION_TEST_CLONE
SET AMOUNT = 555
WHERE ID = 2;

SELECT * FROM VERSION_TEST;
SELECT * FROM VERSION_TEST_CLONE;`}</SqlBlock>
          <Text>
            The source and clone now contain different values for ID 2. This
            demonstrates logical independence after cloning. Cloning does not mean
            storage remains free forever. As data changes, additional storage can
            be required, and shared historical partitions may remain billable.
          </Text>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "SYSTEM$CLUSTERING_INFORMATION",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/system_clustering_information",
              },
              {
                title: "AT | BEFORE and Time Travel queries",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/constructs/at-before",
              },
              {
                title: "CREATE ... CLONE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-clone",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Part 7 — Exam traps and important distinctions" id="part-7">
        <Table
          columns={["Common misconception", "Correct understanding"]}
          rows={[
            [
              "Micro-partitions must be defined manually.",
              "Snowflake automatically creates them.",
            ],
            [
              "Every micro-partition occupies exactly 500 MB.",
              "50–500 MB is an approximate uncompressed size range.",
            ],
            [
              "A clustering key is required for pruning.",
              "Pruning works without an explicit clustering key.",
            ],
            [
              "A clustering key is always beneficial.",
              "It introduces maintenance costs and may not help small tables.",
            ],
            [
              "UPDATE modifies the existing micro-partition in place.",
              "Micro-partitions are immutable.",
            ],
            [
              "A clone immediately duplicates all table storage.",
              "Zero-copy clones initially share underlying storage.",
            ],
            [
              "Fail-safe is a user-accessible backup query feature.",
              "Fail-safe recovery is handled by Snowflake.",
            ],
            [
              "More clustering always means lower total cost.",
              "Clustering compute charges may outweigh query savings.",
            ],
          ]}
        />
        <Text>
          One especially important distinction for the exam is micro-partitioning
          versus clustering:
        </Text>
        <BulletList
          items={[
            "Micro-partitioning is automatic and fundamental to Snowflake table storage.",
            "Clustering describes the organization of data across those partitions.",
            "Explicit clustering keys are optional optimization mechanisms.",
          ]}
        />
      </Section>

      <Section heading="Part 8 — Official documentation and reading order" id="part-8">
        <Text>
          These references are from Snowflake's official documentation, retrieved
          for this lesson.
        </Text>
        <LinkCards
          numbered
          links={[
            {
              title: "Micro-partitions and data clustering",
              site: "docs.snowflake.com",
              date: "Read first",
              href: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions",
            },
            {
              title: "Clustering keys and clustered tables",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/tables-clustering-keys",
            },
            {
              title: "Automatic Clustering",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/tables-auto-reclustering",
            },
            {
              title: "Time Travel",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-time-travel",
            },
            {
              title: "Temporary and transient tables",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/tables-temp-transient",
            },
            {
              title: "Cloning considerations",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/object-clone",
            },
            {
              title: "Understanding and viewing Fail-safe",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-failsafe",
            },
            {
              title: "SYSTEM$CLUSTERING_INFORMATION",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/system_clustering_information",
            },
            {
              title: "AT | BEFORE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/constructs/at-before",
            },
            {
              title: "CREATE ... CLONE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-clone",
            },
            {
              title: "UNDROP TABLE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/undrop-table",
            },
            {
              title: "QUERY_HISTORY table function",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/query_history",
            },
            {
              title: "ALTER TABLE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/alter-table",
            },
          ]}
        />
        <Text>
          Start with micro-partitions and data clustering, focusing on automatic
          partitioning, metadata, pruning, and clustering. Then read clustering
          keys, including clustering depth and cost tradeoffs. In Automatic
          Clustering, read the Optima Clustering section and how it differs from
          Clustering Classic. Use Time Travel for historical queries, retention,
          and restoring dropped objects, and review permanent, transient, and
          temporary storage differences.
        </Text>
      </Section>

      <Section heading="Knowledge checklist" id="checklist">
        <Text>
          These are the skills this lesson covers. They are a study list, not a
          live self-check. The most valuable experiment is comparing clustering
          depth and partitions scanned for the randomly ordered and date-ordered
          tables.
        </Text>
        <BulletList
          items={[
            "Explain how logical tables map to physical micro-partitions.",
            "Remember the approximate micro-partition size and metadata properties.",
            "Distinguish column pruning from partition pruning.",
            "Explain how overlapping ranges affect pruning.",
            "Differentiate natural clustering from explicit clustering keys.",
            "Explain clustering depth and its limitations.",
            "Understand immutable partitions and DML storage effects.",
            "Distinguish Time Travel, Fail-safe, and zero-copy cloning.",
            "Run clustering-information SQL and inspect Query Profile.",
            "Explain when explicit clustering is worth its cost.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Next is Lesson 1.3 on virtual warehouses. The practice and advanced
          exams for this lesson are already complete; use the weak-spots section
          above when you review.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 1.3: Virtual Warehouses",
              site: "Course page",
              href: "03-lesson-1-3-virtual-warehouses.html",
            },
            {
              title: "Lesson 1.1: Snowflake Architecture",
              site: "Course page",
              href: LESSON_11,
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
