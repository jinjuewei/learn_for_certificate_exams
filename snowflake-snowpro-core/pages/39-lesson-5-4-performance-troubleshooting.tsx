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
const LESSON_53 =
  "37-lesson-5-3-search-optimization-qas-and-materialized-views.html";
const QUIZ_53 =
  "38-quiz-5-3-search-optimization-qas-and-materialized-views.html";
const QUIZ_54 =
  "40-quiz-5-4-performance-troubleshooting.html";
const LESSON_61 =
  "41-lesson-6-1-time-travel-fail-safe-cloning-and-undrop.html";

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

export default function Lesson54() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 5.4: Performance Troubleshooting"
      summary="Module 5, Lesson 4. Intermediate, about 75–100 minutes including labs. A diagnosis-first approach to slow queries: spilling, queuing, warehouse load, and when to scale up versus scale out."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "Diagnose before you resize", id: "what" },
          { label: "Spilling to local and remote storage", id: "spilling" },
          { label: "Queuing and warehouse load", id: "queuing" },
          { label: "Scale up versus scale out", id: "scale" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 5 · Lesson 4 · Performance troubleshooting">
        This lesson ties together Query History and the Query Profile from Lesson
        5.1 with the caches, pruning, and Enterprise optimizations from Lessons 5.2
        and 5.3. The exam habit to practice is diagnosis first: spilling, queuing,
        and poor pruning have different official remedies, and resizing a warehouse
        is only one of them. Official documentation is the primary source.
      </Callout>

      <Section heading="Diagnose before you resize" id="what">
        <Text>
          Official warehouse-performance documentation lists several warehouse
          strategies, and it reminds you that warehouse tuning is only one way to
          improve a query. Storage-side options such as clustering, search
          optimization, and materialized views belong in the same decision. Start
          with a completed query in Snowsight Query History or with
          GET_QUERY_OPERATOR_STATS, then decide whether the problem is memory
          (spilling), concurrency (queuing), a scan that is not pruned, or a cache
          miss that is expected after a resume.
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "diag",
              label: "Diagnose first",
              kind: "decision",
            },
            {
              id: "spill",
              label: "Spilling",
              detail: "Memory pressure; consider a larger warehouse or smaller batches",
              series: 0,
            },
            {
              id: "queue",
              label: "Queuing / high load",
              detail: "Scale out or move work to another warehouse",
              series: 1,
            },
            {
              id: "prune",
              label: "Poor pruning or a cache miss",
              detail: "Clustering, search optimization, or expected after a resume",
              series: 2,
            },
          ]}
          edges={[
            { from: "diag", to: "spill", label: "memory" },
            { from: "diag", to: "queue", label: "concurrency" },
            { from: "diag", to: "prune", label: "scan / cache" },
          ]}
        />
        <Table
          columns={["Official strategy", "What it addresses"]}
          rows={[
            [
              "Reduce queues",
              "Waiting time before a query starts, when the warehouse does not have enough free compute for concurrent work",
            ],
            [
              "Resolve memory spillage",
              "Queries whose intermediate results do not fit in warehouse memory and spill to local or remote storage",
            ],
            [
              "Increase warehouse size",
              "A slow query that needs more compute and memory, especially when warehouse load is not already high",
            ],
            [
              "Try query acceleration",
              "Eligible large scans or large DML, offloaded to serverless QAS compute and billed separately",
            ],
            [
              "Optimize the warehouse cache",
              "Repeated scans on a running warehouse; auto-suspend settings affect whether the cache is kept",
            ],
            [
              "Limit concurrently running queries",
              "Fewer queries competing for the same warehouse resources",
            ],
          ]}
        />
        <Text>
          Official documentation also notes that optimizing a warehouse is more
          straightforward when the warehouse runs similar workloads. If one warehouse
          mixes very different query shapes, a change that helps one query may be
          wasted on another.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Optimizing warehouses for performance",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse",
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

      <Section heading="Spilling to local and remote storage" id="spilling">
        <Text>
          Official documentation states that performance degrades drastically when a
          warehouse runs out of memory while executing a query, because memory bytes
          must spill onto local disk storage. If the query requires even more memory,
          it spills onto remote cloud-provider storage, which results in even worse
          performance. Remote spilling is the more expensive official case.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "mem",
              label: "Fits in memory",
              series: 0,
            },
            {
              id: "local",
              label: "Local disk spill",
              detail: "Performance degrades",
              series: 1,
            },
            {
              id: "remote",
              label: "Remote cloud storage spill",
              detail: "Worse than local; official remedies are a larger warehouse or smaller batches",
              series: 2,
            },
          ]}
          edges={[
            { from: "mem", to: "local", label: "overflow" },
            { from: "local", to: "remote", label: "still not enough" },
          ]}
        />
        <Text>
          Look for bytes spilled to local storage and bytes spilled to remote
          storage in the Query Profile, in GET_QUERY_OPERATOR_STATS, and, if you have
          access, in ACCOUNT_USAGE.QUERY_HISTORY
          (bytes_spilled_to_local_storage and bytes_spilled_to_remote_storage).
          Official recommendations are to use a larger warehouse, which increases
          available memory and local storage space, or to process data in smaller
          batches. The Query Profile identifies which operator nodes caused the spill.
        </Text>
        <Callout tone="warning" lead="QAS can write a small remote-spill figure">
          As Lesson 5.3 noted, official QAS documentation says that when QAS is
          enabled, Snowflake writes a small amount of data to remote storage for each
          eligible query, even if QAS is not used for that query. Do not treat a small
          nonzero bytes_spilled_to_remote_storage value by itself as a memory-pressure
          diagnosis when QAS is enabled.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Queries too large to fit in memory",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-memory",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Queuing and warehouse load" id="queuing">
        <Text>
          If too many queries are sent to a warehouse at the same time, official
          documentation says the warehouse’s compute resources become exhausted and
          subsequent queries are queued until resources become available. Queuing
          lengthens the time between submitting a query and getting results, even
          when the query itself would have been fast.
        </Text>
        <Text>
          In Snowsight, open Compute, then Warehouses, select the warehouse, and use
          the Warehouse Activity chart. Official load monitoring distinguishes several
          query-status categories:
        </Text>
        <Table
          columns={["Load category", "Official meaning"]}
          rows={[
            [
              "Running",
              "Queries that were actively running during the interval",
            ],
            [
              "Queued (Provisioning)",
              "Queries waiting while the warehouse provisioned compute resources, typically in the first few minutes after a warehouse resumes",
            ],
            [
              "Queued",
              "Queries waiting because of warehouse overload: they are waiting for other queries to finish and free compute resources",
            ],
            [
              "Blocked",
              "Queries blocked during the interval because of a transaction lock",
            ],
          ]}
        />
        <Text>
          Official options for reducing overload queues include: for a regular
          (single-cluster) warehouse, create additional warehouses and distribute
          queries among them; convert the warehouse to a multi-cluster warehouse so
          it can provision additional compute when demand spikes (Enterprise Edition);
          or, if you already use a multi-cluster warehouse, increase the maximum
          number of clusters. Official documentation also warns that the Economy
          scaling policy favors conserving credits over elasticity by keeping running
          clusters fully loaded rather than starting additional clusters, which might
          result in queries being queued and taking longer to complete.
        </Text>
        <Text>
          If you can read Account Usage, WAREHOUSE_LOAD_HISTORY includes avg_running
          and avg_queued_load. A sum of avg_queued_load greater than zero over a
          period is an official signal that the warehouse queued work.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Reducing queues",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-queue",
              },
              {
                title: "Monitoring warehouse load",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/warehouses-load-monitoring",
              },
              {
                title: "WAREHOUSE_LOAD_HISTORY view",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/account-usage/warehouse_load_history",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Scale up versus scale out" id="scale">
        <Text>
          Official load-monitoring guidance gives a clear exam contrast. When a query
          is running slowly, check whether an overloaded warehouse is causing the
          query to compete for resources or get queued:
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "slow",
              label: "A query is running slowly",
              kind: "decision",
            },
            {
              id: "out",
              label: "Scale out",
              detail: "High running load or queuing: add a warehouse or more clusters",
              series: 0,
            },
            {
              id: "up",
              label: "Scale up",
              detail: "Low load but still slow: larger size, then restart after it is provisioned",
              series: 1,
            },
          ]}
          edges={[
            { from: "slow", to: "out", label: "queuing" },
            { from: "slow", to: "up", label: "low load" },
          ]}
        />
        <BulletList
          items={[
            "If the running query load is high or there is queuing, consider starting a separate warehouse and moving queued queries to that warehouse, or, for multi-cluster warehouses, add clusters to handle higher concurrency.",
            "If the running query load is low and query performance is still slow, you could resize the warehouse to provide more compute resources. Official documentation says you would need to restart the query once the new resources were fully provisioned to take advantage of the added resources.",
          ]}
        />
        <Text>
          The same topic also covers two related patterns. If you see recurring usage
          spikes, consider moving some of the peak workload to its own warehouse, or
          add clusters. If the warehouse is running and consuming credits but total
          query load is less than 1 for substantial periods, use may be inefficient;
          official options include decreasing warehouse size, which generally
          increases execution time, or, for a multi-cluster warehouse, decreasing
          MIN_CLUSTER_COUNT.
        </Text>
        <Callout tone="info" lead="Resize is not the only lever">
          A spilling query with low concurrency often benefits from a larger
          warehouse or smaller batches. A queued workload with many modest queries
          often benefits from another warehouse or more clusters, not from making
          one cluster bigger. A poorly pruned scan may need a better filter, a
          clustering key, search optimization, or a materialized view instead of a
          larger warehouse.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Monitoring warehouse load",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/warehouses-load-monitoring",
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

      <Section heading="Hands-on SQL labs" id="labs">
        <Callout tone="info" lead="What you need">
          Use a running warehouse and a completed query you can inspect. Account
          Usage queries need a role that can read the shared SNOWFLAKE database.
          If those queries fail, use Snowsight Query History and the Query Profile
          instead. Do not resize a shared lab warehouse.
        </Callout>

        <Section heading="Lab 1 — Inspect a query for spilling and pruning">
          <Text>
            Run a realistic SELECT, then inspect operator stats. Note local versus
            remote spill columns and partitions_scanned versus partitions_total.
          </Text>
          <SqlBlock>
            {`SELECT PAYMENT_TYPE, COUNT(*) AS TRIPS, AVG(FARE_AMOUNT) AS AVG_FARE
  FROM TAXI_SMALL
  GROUP BY PAYMENT_TYPE
  ORDER BY TRIPS DESC;

SELECT *
  FROM TABLE(GET_QUERY_OPERATOR_STATS(LAST_QUERY_ID()));`}
          </SqlBlock>
        </Section>

        <Section heading="Lab 2 — Optional Account Usage spill and load queries">
          <Text>
            These official example patterns list recent spilling queries and
            warehouses that queued. They may require ACCOUNTADMIN or IMPORTED
            PRIVILEGES on SNOWFLAKE, and ACCOUNT_USAGE has official latency.
          </Text>
          <SqlBlock>
            {`-- Recent queries that spilled (Account Usage, last 45 days in this pattern)
SELECT query_id,
       SUBSTR(query_text, 1, 50) AS partial_query_text,
       user_name,
       warehouse_name,
       bytes_spilled_to_local_storage,
       bytes_spilled_to_remote_storage
  FROM SNOWFLAKE.ACCOUNT_USAGE.QUERY_HISTORY
  WHERE (bytes_spilled_to_local_storage > 0
      OR bytes_spilled_to_remote_storage > 0)
    AND start_time::DATE > DATEADD('days', -45, CURRENT_DATE)
  ORDER BY bytes_spilled_to_remote_storage, bytes_spilled_to_local_storage DESC
  LIMIT 10;

-- Warehouses that queued in the last month
SELECT TO_DATE(start_time) AS date,
       warehouse_name,
       SUM(avg_running) AS sum_running,
       SUM(avg_queued_load) AS sum_queued
  FROM SNOWFLAKE.ACCOUNT_USAGE.WAREHOUSE_LOAD_HISTORY
  WHERE TO_DATE(start_time) >= DATEADD(month, -1, CURRENT_TIMESTAMP())
  GROUP BY 1, 2
  HAVING SUM(avg_queued_load) > 0;`}
          </SqlBlock>
        </Section>

        <Section heading="Lab 3 — Read warehouse state without changing it">
          <Text>
            Confirm size, cluster counts, auto-suspend, and whether QAS is enabled.
            In Snowsight, also open the warehouse activity chart and identify running
            versus queued versus provisioning versus blocked load.
          </Text>
          <SqlBlock>
            {`SHOW WAREHOUSES;`}
          </SqlBlock>
        </Section>
      </Section>

      <Section heading="Exam tips and traps" id="exam-tips">
        <BulletList
          items={[
            "Diagnose first. Spilling, overload queuing, provisioning delays, transaction-lock blocking, and poor pruning have different official remedies.",
            "Remote spilling is worse than local spilling. Official remedies are a larger warehouse or smaller batches.",
            "When QAS is enabled, a small remote-spill figure can appear even if QAS was not used. Do not treat that alone as a memory problem.",
            "Queued (Provisioning) is not the same as Queued (overload), and neither is the same as Blocked (transaction lock).",
            "If running load is high or queries are queued, scale out: add a warehouse or increase multi-cluster maximums. If running load is low and a query is still slow, scale up, then restart the query after the new resources are provisioned.",
            "The Economy scaling policy can increase queuing because it prefers fully loaded clusters over starting additional clusters.",
            "A warehouse with load less than 1 for substantial periods may be oversized; official options include decreasing size or lowering MIN_CLUSTER_COUNT.",
            "Do not assume that every slow query needs a larger warehouse. Caching, pruning, clustering, search optimization, QAS, and materialized views remain part of the official toolkit.",
          ]}
        />
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          links={[
            {
              title: "Optimizing warehouses for performance",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse",
            },
            {
              title: "Queries too large to fit in memory",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-memory",
            },
            {
              title: "Reducing queues",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-queue",
            },
            {
              title: "Monitoring warehouse load",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/warehouses-load-monitoring",
            },
            {
              title: "WAREHOUSE_LOAD_HISTORY view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/warehouse_load_history",
            },
            {
              title: "Warehouse considerations",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/warehouses-considerations",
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
            "Start from Query History or GET_QUERY_OPERATOR_STATS and classify a problem as spilling, queuing, blocking, poor pruning, or a cache effect.",
            "Contrast local spilling with remote spilling, and recall the official remedies: a larger warehouse or smaller batches.",
            "Distinguish Queued (Provisioning), Queued (overload), Running, and Blocked load.",
            "Choose scale out for high concurrency or queuing, and scale up for a slow query when running load is low, restarting the query after the resize is provisioned.",
            "Recall that the Economy scaling policy can increase queuing, and that a warehouse with load under 1 for long periods may be oversized.",
            "Keep clustering, search optimization, QAS, and materialized views in the troubleshooting toolkit, not only warehouse size.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 5.4 quiz. Module 5 ends here.
          Module 6 begins with a deeper look at Time Travel, Fail-safe, cloning, and
          UNDROP in Lesson 6.1.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 5.4 quiz: Performance Troubleshooting",
              site: "Course page",
              href: QUIZ_54,
            },
            {
              title: "Lesson 6.1: Time Travel, Fail-safe, Cloning, and UNDROP",
              site: "Course page",
              href: LESSON_61,
            },
            {
              title: "Lesson 5.3 quiz: Search Optimization, QAS, and Materialized Views",
              site: "Course page",
              href: QUIZ_53,
            },
            {
              title: "Lesson 5.3: Search Optimization, QAS, and Materialized Views",
              site: "Course page",
              href: LESSON_53,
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
