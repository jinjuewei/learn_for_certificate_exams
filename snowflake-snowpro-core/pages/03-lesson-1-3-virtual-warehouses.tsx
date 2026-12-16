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
  Select,
  Input,
  Metrics,
  useMemo,
  useState,
  useGrokTheme,
  Diagram,
  computeDAGLayout,
} from "grok/canvas";

const HUB =
  "00-hub.html";
const LESSON_12 =
  "02-lesson-1-2-storage-and-micro-partitions.html";
const QUIZ =
  "04-quiz-1-3-virtual-warehouses.html";
const LESSON_14 =
  "05-lesson-1-4-cloud-services.html";

const GEN1_RATES: Record<string, number> = {
  "X-Small": 1,
  Small: 2,
  Medium: 4,
  Large: 8,
  "X-Large": 16,
  "2X-Large": 32,
  "3X-Large": 64,
  "4X-Large": 128,
};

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

function CreditCalculator() {
  const [size, setSize] = useState("Medium");
  const [secondsText, setSecondsText] = useState("90");
  const [clustersText, setClustersText] = useState("1");

  const result = useMemo(() => {
    const seconds = Number(secondsText);
    const clusters = Number(clustersText);
    const rate = GEN1_RATES[size] ?? 4;
    if (!Number.isFinite(seconds) || seconds < 0 || !Number.isFinite(clusters) || clusters < 1) {
      return null;
    }
    const billable = Math.max(seconds, 60);
    const credits = rate * (billable / 3600) * clusters;
    return {
      billable,
      credits: credits.toFixed(3),
      rate,
    };
  }, [size, secondsText, clustersText]);

  return (
    <>
      <Select
        label="Warehouse size"
        options={Object.keys(GEN1_RATES)}
        value={size}
        onChange={setSize}
      />
      <Input
        label="Running time per cluster (seconds)"
        type="number"
        value={secondsText}
        onChange={setSecondsText}
      />
      <Input
        label="Clusters with identical runtime"
        type="number"
        value={clustersText}
        onChange={setClustersText}
      />
      {result ? (
        <Metrics
          metrics={[
            {
              value: String(result.billable),
              label: "Billable seconds per cluster",
              detail: result.billable === 60 && Number(secondsText) < 60
                ? "60-second minimum applied"
                : "Continuous run after start",
            },
            {
              value: result.credits,
              label: "Estimated credits",
              detail: `${size} Gen1 at ${result.rate} credits/hour`,
            },
          ]}
        />
      ) : (
        <Text>Enter a non-negative runtime and at least one cluster.</Text>
      )}
      <Text>
        Assumes a fresh start for each cluster and a single uninterrupted run.
        Real multi-cluster billing depends on each cluster's actual start and
        stop times. This estimate uses Gen1 standard warehouse rates and excludes
        serverless services, cloud services charges, storage, and the monetary
        price of a credit.
      </Text>
    </>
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

export default function Lesson13() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 1.3: Virtual Warehouses"
      summary="Module 1, Lesson 3. Intermediate, about 2–3 hours including labs. How Snowflake allocates compute, bills Gen1 warehouse credits, handles concurrency, uses caching, and charges for processing."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "1. Understanding virtual warehouses", id: "understanding" },
          { label: "2. Sizes and credit consumption", id: "credits" },
          { label: "3. Scaling up versus scaling out", id: "scaling" },
          { label: "4. Multi-cluster warehouses", id: "multicluster" },
          { label: "5. Auto-suspend and auto-resume", id: "autosuspend" },
          { label: "6. Three caching mechanisms", id: "caching" },
          { label: "7. Concurrency, queuing, and monitoring", id: "queuing" },
          { label: "8. Costs and resource monitors", id: "costs" },
          { label: "Part 9 — Hands-on SQL labs", id: "labs" },
          { label: "Part 10 — Exam tips", id: "exam-tips" },
          { label: "Part 11 — Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 1 · Lesson 3 · 2–3 hours including labs">
        Lessons 1.1 and 1.2 established that Snowflake separates storage from
        compute and organizes table data into micro-partitions. This lesson
        answers the next question: how Snowflake allocates compute, handles
        concurrent workloads, uses caching, and charges for processing. The
        lecture and labs are complete; take the Lesson 1.3 quiz when you are
        ready, then continue to Lesson 1.4 Cloud Services.
      </Callout>

      <Section heading="1. Understanding virtual warehouses" id="understanding">
        <Text>
          A virtual warehouse is a Snowflake-managed compute cluster that executes
          SQL queries and data processing operations. Think of it as the execution
          engine rather than the place where data is permanently stored.
        </Text>
        <Text>
          Two warehouses can access the same persisted tables, micro-partitions,
          and metadata, but they have independent compute resources. That
          separation gives you three important capabilities:
        </Text>
        <BulletList
          items={[
            "Independent scaling: increase ETL compute without resizing the BI warehouse.",
            "Workload isolation: heavy ETL processing does not directly consume the BI warehouse's compute capacity.",
            "Independent lifecycle: suspend one warehouse while another continues running.",
          ]}
        />
        <RankedDiagram
          nodes={[
            {
              id: "etl",
              label: "ETL warehouse",
              detail: "INSERT, MERGE, CTAS — sized independently",
              series: 0,
            },
            {
              id: "bi",
              label: "BI warehouse",
              detail: "SELECT and aggregation — isolated from ETL compute",
              series: 0,
            },
            {
              id: "st",
              label: "Shared Snowflake storage",
              detail: "Tables, micro-partitions, and metadata",
              series: 1,
            },
          ]}
          edges={[
            { from: "etl", to: "st" },
            { from: "bi", to: "st" },
          ]}
        />
        <Text>
          Warehouse isolation does not eliminate every possible source of
          contention. Workloads can still interact through shared table changes,
          transaction locks, and platform-level limits.
        </Text>
        <Section heading="Warehouse versus database versus role">
          <Table
            columns={["Object", "Responsibility"]}
            rows={[
              ["Database", "Organizes persisted data objects"],
              ["Schema", "Groups tables, views, and other objects"],
              ["Virtual warehouse", "Supplies compute for query execution"],
              ["Role", "Controls privileges"],
              [
                "Resource monitor",
                "Monitors credit usage and can trigger actions at thresholds",
              ],
            ]}
          />
          <Callout lead="Exam tip">
            Creating a separate schema or role does not isolate compute workloads.
            Separate virtual warehouses do.
          </Callout>
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "Overview of warehouses",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/warehouses-overview",
                },
                {
                  title: "Virtual warehouses",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/warehouses",
                },
              ]}
            />
          </Section>
        </Section>
      </Section>

      <Section heading="2. Warehouse sizes and credit consumption" id="credits">
        <Text>
          Snowflake warehouses are available in several sizes. Increasing the size
          generally increases the available CPU, memory, and execution resources.
          For standard Generation 1 warehouses, each size increment doubles the
          hourly credit rate.
        </Text>
        <Table
          columns={["Warehouse size", "Gen1 credits/hour", "Relative compute"]}
          rows={[
            ["X-Small", "1", "1×"],
            ["Small", "2", "2×"],
            ["Medium", "4", "4×"],
            ["Large", "8", "8×"],
            ["X-Large", "16", "16×"],
            ["2X-Large", "32", "32×"],
            ["3X-Large", "64", "64×"],
            ["4X-Large", "128", "128×"],
          ]}
        />
        <Text>
          These are the Gen1 rates for one continuously running cluster. Snowflake
          also documents 5X-Large and 6X-Large sizes, plus newer warehouse
          generations, so the table should not be treated as universal pricing for
          every warehouse.
        </Text>

        <Section heading="2.1 Does a warehouse twice as large execute queries twice as fast?">
          <Text>
            Not necessarily. Suppose a query takes 120 seconds on a Small
            warehouse. A Medium warehouse has twice the nominal compute capacity,
            but execution might take 75 seconds rather than 60. Performance
            depends on parallelizable work, data volume and micro-partition
            pruning, memory requirements and spilling, network communication and
            data shuffling, and query plan overhead. A larger warehouse can even
            cost more for the same query if the speedup is insufficient.
          </Text>
        </Section>

        <Section heading="2.2 Interactive credit calculator">
          <Text>
            Estimate Gen1 standard warehouse compute credits for a fresh start and
            a single uninterrupted run.
          </Text>
          <CreditCalculator />
        </Section>

        <Section heading="2.3 The 60-second minimum billing rule">
          <Text>
            Snowflake bills warehouse compute per second, with a minimum of 60
            seconds whenever compute resources start or resume. After that initial
            period, billing follows actual running time.
          </Text>
          <Text>
            For example, a Medium Gen1 warehouse costs 4 credits per hour. If it
            runs for 20 seconds, it is still billed for 60 seconds: 4 × 60 / 3600
            = 0.067 credits, rounded to three decimal places as in Snowflake's
            warehouse billing tables. If it runs for 90 seconds, billing is 4 × 90
            / 3600 = 0.100 credits.
          </Text>
          <Text>
            This is why repeatedly suspending and resuming a warehouse for very
            short bursts can be inefficient. Official documentation also notes
            that suspending and then resuming within the first minute starts the
            60-second minimum over again.
          </Text>
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "Warehouse considerations and credit billing",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/warehouses-considerations",
                },
                {
                  title: "Understanding compute cost",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/cost-understanding-compute",
                },
              ]}
            />
          </Section>
        </Section>
      </Section>

      <Section heading="3. Scaling up versus scaling out" id="scaling">
        <Text>
          This distinction is one of the most important SnowPro Core exam topics.
        </Text>
        <Table
          columns={["Approach", "What changes", "Primary benefit"]}
          rows={[
            [
              "Scaling up (vertical)",
              "A larger warehouse size, so more compute per cluster",
              "Individual query performance",
            ],
            [
              "Scaling out (horizontal)",
              "More clusters of the same size",
              "Concurrent query throughput",
            ],
          ]}
        />
        <RankedDiagram
          nodes={[
            {
              id: "need",
              label: "Workload is too slow",
              kind: "decision",
            },
            {
              id: "up",
              label: "Scale up",
              detail: "Larger size: Small → Large. Helps one heavy query.",
              series: 0,
            },
            {
              id: "out",
              label: "Scale out",
              detail: "More clusters of the same size. Helps queued concurrency.",
              series: 1,
            },
          ]}
          edges={[
            { from: "need", to: "up", label: "One query" },
            { from: "need", to: "out", label: "Many queries" },
          ]}
        />
        <Section heading="3.1 When should you scale up?">
          <Text>
            Suppose one large analytical query runs for eight minutes and performs
            extensive joins and aggregations. Increasing the warehouse from Medium
            to Large may provide more parallel compute resources and memory.
          </Text>
          <SqlBlock>{`ALTER WAREHOUSE CORE_LEARN_WH
SET WAREHOUSE_SIZE = 'LARGE';`}</SqlBlock>
          <Text>
            This is vertical scaling. It is most useful when the problem is
            individual query execution time rather than the number of simultaneous
            queries.
          </Text>
        </Section>
        <Section heading="3.2 When should you scale out?">
          <Text>
            Suppose 100 analysts execute dashboard queries simultaneously. Each
            query is relatively fast, but users experience long waiting times
            because queries are queued. Increasing warehouse size might help
            somewhat, but the more directly targeted solution is to add clusters
            using a multi-cluster warehouse. This is horizontal scaling.
          </Text>
          <Table
            columns={["Symptom", "First optimization to investigate"]}
            rows={[
              ["One complex query is slow", "Scale up, inspect Query Profile"],
              ["Many queries wait in a queue", "Scale out"],
              ["ETL affects dashboard response time", "Separate warehouses"],
              ["Queries are fast but credits are high", "Auto-suspend, right-sizing"],
              [
                "A query spills heavily to remote storage",
                "More memory, query optimization",
              ],
              ["A selective query scans most partitions", "Pruning and clustering"],
            ]}
          />
          <Text>
            Snowflake explicitly distinguishes resizing for query performance from
            multi-cluster scaling for concurrency.
          </Text>
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "Scaling up versus scaling out",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/warehouses-considerations",
                },
                {
                  title: "ALTER WAREHOUSE",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/sql-reference/sql/alter-warehouse",
                },
              ]}
            />
          </Section>
        </Section>
      </Section>

      <Section heading="4. Multi-cluster warehouses" id="multicluster">
        <Text>
          Multi-cluster warehouses are available in Snowflake Enterprise Edition
          and higher. A multi-cluster warehouse can operate in two modes.
        </Text>
        <Section heading="4.1 Auto-scale mode">
          <Text>
            Snowflake automatically adds or removes clusters according to workload
            demand, within configured limits. Auto-scale is enabled by specifying
            different values for minimum and maximum cluster count.
          </Text>
          <SqlBlock>{`CREATE WAREHOUSE IF NOT EXISTS BI_MULTI_WH
  WAREHOUSE_SIZE = 'SMALL'
  MIN_CLUSTER_COUNT = 1
  MAX_CLUSTER_COUNT = 3
  SCALING_POLICY = 'STANDARD'
  AUTO_SUSPEND = 300
  AUTO_RESUME = TRUE
  INITIALLY_SUSPENDED = TRUE;`}</SqlBlock>
          <Text>
            This allows one to three Small clusters. Real cluster start and stop
            decisions depend on queuing, workload estimates, and scaling policy,
            not a fixed low/medium/high mapping.
          </Text>
        </Section>
        <Section heading="4.2 Maximized mode">
          <Text>
            If you set the same minimum and maximum, and that value is greater
            than 1, the warehouse operates in Maximized mode. For example:
          </Text>
          <SqlBlock>{`MIN_CLUSTER_COUNT = 3
MAX_CLUSTER_COUNT = 3`}</SqlBlock>
          <Text>
            When the warehouse is started, Snowflake starts all three clusters so
            that maximum resources are available while the warehouse is running.
            The cluster count does not scale dynamically.
          </Text>
        </Section>
        <Section heading="4.3 Standard versus Economy scaling policies">
          <Table
            columns={["Policy", "Priority", "Typical use"]}
            rows={[
              [
                "Standard (default)",
                "Minimize query queuing",
                "Interactive dashboards, latency-sensitive workloads",
              ],
              [
                "Economy",
                "Conserve credits, tolerate more queuing",
                "Cost-sensitive batch workloads",
              ],
            ]}
          />
          <Text>
            Official documentation explains that Economy starts another cluster
            only if Snowflake estimates there is enough work to keep it busy for
            at least six minutes. Standard responds more readily when queries
            queue or when running clusters are estimated to lack capacity.
            Scaling policy applies only in Auto-scale mode, not in Maximized mode.
          </Text>
          <Callout lead="Exam traps">
            Multi-cluster warehouses are primarily a concurrency solution. A
            single query does not normally become faster simply because another
            cluster is started. MAX_CLUSTER_COUNT = 3 does not mean three clusters
            are always running. Scaling policy matters in Auto-scale mode, not
            Maximized mode.
          </Callout>
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "Multi-cluster warehouses",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/warehouses-multicluster",
                },
                {
                  title: "CREATE WAREHOUSE",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/sql-reference/sql/create-warehouse",
                },
              ]}
            />
          </Section>
        </Section>
      </Section>

      <Section heading="5. Auto-suspend and auto-resume" id="autosuspend">
        <Text>These features control the warehouse lifecycle.</Text>
        <Section heading="5.1 Auto-suspend">
          <Text>
            A warehouse can automatically suspend after a specified period of
            inactivity. The value is in seconds.
          </Text>
          <SqlBlock>{`ALTER WAREHOUSE CORE_LEARN_WH
SET AUTO_SUSPEND = 60;`}</SqlBlock>
          <Text>
            In this example, Snowflake suspends the warehouse after approximately
            60 seconds of inactivity. Auto-suspend applies to the entire
            warehouse, not to individual clusters in a multi-cluster warehouse. It
            occurs only when the minimum number of clusters is running and there
            is no activity for the specified period.
          </Text>
        </Section>
        <Section heading="5.2 Auto-resume">
          <SqlBlock>{`ALTER WAREHOUSE CORE_LEARN_WH
SET AUTO_RESUME = TRUE;`}</SqlBlock>
          <Text>
            When a query needs warehouse compute, Snowflake can resume the
            warehouse automatically. If auto-resume is disabled, a suspended
            warehouse must be resumed explicitly before it can execute queries
            that require compute. Auto-resume applies only when the entire
            warehouse is suspended.
          </Text>
        </Section>
        <Section heading="5.3 Why isn't a 10-second auto-suspend always optimal?">
          <Text>
            Imagine a dashboard sends one query every 45 seconds. If the warehouse
            suspends after 10 seconds of inactivity, it may repeatedly restart,
            potentially causing repeated minimum billing periods, additional query
            startup latency, and loss of warehouse-local cache. A longer
            auto-suspend interval may be more efficient for this pattern.
          </Text>
          <Text>
            Practical guidance: use short auto-suspend intervals for intermittent
            development work, but measure actual query arrival patterns for
            production services. Snowflake recommends tuning the interval to the
            workload rather than blindly minimizing it.
          </Text>
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "Auto-suspend and auto-resume",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/warehouses-considerations",
                },
                {
                  title: "ALTER WAREHOUSE",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/sql-reference/sql/alter-warehouse",
                },
              ]}
            />
          </Section>
        </Section>
      </Section>

      <Section heading="6. Snowflake caching — three important mechanisms" id="caching">
        <Text>
          Snowflake has several forms of caching. For SnowPro Core, three are
          especially important.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "q",
              label: "Incoming query",
              kind: "terminal",
            },
            {
              id: "result",
              label: "1. Persisted result cache",
              detail: "Cloud services, about 24 hours, survives warehouse suspend",
              series: 0,
            },
            {
              id: "local",
              label: "2. Warehouse local disk cache",
              detail: "Table data on the warehouse; dropped when it suspends",
              series: 1,
            },
            {
              id: "remote",
              label: "3. Remote micro-partitions",
              detail: "Read from shared storage if the other caches miss",
              series: 2,
            },
          ]}
          edges={[
            { from: "q", to: "result", label: "exact match?" },
            { from: "result", to: "local", label: "miss" },
            { from: "local", to: "remote", label: "miss" },
          ]}
        />
        <Section heading="6.1 Persisted query result cache">
          <Text>
            When Snowflake executes a query, it can store the result for later
            reuse.
          </Text>
          <SqlBlock>{`SELECT COUNT(*)
FROM CORE_LEARN_DB.LAB.TAXI_LARGE;`}</SqlBlock>
          <Text>
            If you run the identical query again, Snowflake may reuse the previous
            result rather than execute the query again. Important conditions
            include: the query text must match exactly (syntax differences,
            including case or aliases, inhibit full reuse); relevant underlying
            data must not have changed; the prior result must still be available;
            the query must be eligible for result reuse (non-reusable functions
            such as RANDOM, and external functions, prevent reuse); and the
            executing role must have the necessary privileges.
          </Text>
          <Text>
            Snowflake normally retains persisted results for 24 hours. Successful
            reuse can refresh the retention period, up to a maximum of 31 days
            from the original execution. Crucially, this cache is not tied to the
            lifecycle of an individual virtual warehouse.
          </Text>
        </Section>
        <Section heading="6.2 Warehouse-local data cache">
          <Text>
            While executing queries, a warehouse may cache data read from
            Snowflake storage on its local resources. A later query on the same
            running warehouse may benefit from that cached data.
          </Text>
          <SqlBlock>{`SELECT SUM(FARE_AMOUNT)
FROM CORE_LEARN_DB.LAB.TAXI_LARGE
WHERE VENDOR_ID = 1;`}</SqlBlock>
          <Text>
            A subsequent query filtering on a different vendor might reuse some
            cached table data even though it cannot reuse the exact query result.
            Suspending a warehouse drops its local cache. Resuming it does not
            restore that cache. Resizing downward can also remove compute
            resources and their associated cache.
          </Text>
        </Section>
        <Section heading="6.3 Metadata caching and optimization">
          <Text>
            Snowflake maintains metadata such as row counts and micro-partition
            statistics. Some operations can be answered or optimized using
            metadata without scanning all table data. For example, certain simple
            count operations can be resolved using metadata under appropriate
            conditions. This is different from retrieving an earlier SQL query
            result.
          </Text>
        </Section>
        <Section heading="6.4 Compare the caching mechanisms">
          <Table
            columns={["Feature", "Persisted result cache", "Warehouse-local cache", "Metadata"]}
            rows={[
              [
                "Stores",
                "Query results",
                "Previously read data",
                "Statistics and object metadata",
              ],
              ["Warehouse-specific", "No", "Yes", "No"],
              ["Survives warehouse suspension", "Yes", "No", "Yes"],
              [
                "Requires identical SQL",
                "Generally yes for full result reuse",
                "No",
                "No",
              ],
              [
                "Main benefit",
                "Avoid query execution",
                "Reduce remote data reads",
                "Improve planning and avoid unnecessary scans",
              ],
            ]}
          />
          <Callout lead="Exam scenario">
            A query runs quickly the second time, but becomes slower after
            suspending and resuming the warehouse. One possible explanation is
            that the query benefited from the warehouse-local data cache, not the
            persisted result cache. If the SQL had matched exactly and other reuse
            conditions still held, the persisted result cache would have survived
            the suspend.
          </Callout>
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "Using persisted query results",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/querying-persisted-results",
                },
                {
                  title: "Optimizing the warehouse cache",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-cache",
                },
              ]}
            />
          </Section>
        </Section>
      </Section>

      <Section heading="7. Query concurrency, queuing, and monitoring" id="queuing">
        <Text>
          A virtual warehouse does not have a fixed universal limit such as 10 or
          20 concurrent queries. The number of queries it can execute
          simultaneously depends on the resources required by each query. When
          available compute is insufficient, Snowflake queues incoming queries.
        </Text>
        <Section heading="7.1 Important Query History metrics">
          <Table
            columns={["Metric", "Meaning"]}
            rows={[
              ["EXECUTION_TIME", "Actual execution time"],
              ["COMPILATION_TIME", "Query compilation time"],
              [
                "QUEUED_PROVISIONING_TIME",
                "Waiting for compute provisioning because of warehouse creation, resume, or resize",
              ],
              [
                "QUEUED_OVERLOAD_TIME",
                "Waiting because the warehouse is overloaded by the current query workload",
              ],
              [
                "TRANSACTION_BLOCKED_TIME",
                "Waiting due to concurrent transaction blocking",
              ],
              ["BYTES_SPILLED_TO_LOCAL_STORAGE", "Data spilled to local disk"],
              ["BYTES_SPILLED_TO_REMOTE_STORAGE", "Data spilled to remote storage"],
              [
                "PERCENTAGE_SCANNED_FROM_CACHE",
                "Share of scanned data read from warehouse-local cache",
              ],
            ]}
          />
          <Text>These fields are available in Snowflake Query History.</Text>
        </Section>
        <Section heading="7.2 Diagnosing slow queries">
          <Text>Suppose a query takes 40 seconds.</Text>
          <Text>
            Scenario A: execution 38 seconds, queued overload 0 seconds.
            Investigate query optimization, warehouse sizing, pruning, joins, and
            spilling.
          </Text>
          <Text>
            Scenario B: execution 3 seconds, queued overload 35 seconds. The query
            itself is fast. Concurrency is the main issue, so investigate
            multi-cluster scaling or workload isolation.
          </Text>
          <Text>
            Scenario C: execution 3 seconds, queued provisioning 30 seconds.
            Investigate warehouse startup or provisioning behavior rather than
            assuming the SQL execution is slow.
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
                  title: "Monitoring warehouse load",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/warehouses-load-monitoring",
                },
                {
                  title: "Exploring queries and Query Profile",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/performance-query-exploring",
                },
              ]}
            />
          </Section>
        </Section>
      </Section>

      <Section heading="8. Compute costs beyond virtual warehouses" id="costs">
        <Text>Snowflake costs are not limited to virtual warehouse credits.</Text>
        <Table
          columns={["Cost category", "Examples"]}
          rows={[
            ["Warehouse compute", "SELECT, INSERT, MERGE, COPY"],
            [
              "Serverless compute",
              "Snowpipe, Automatic Clustering, some managed services",
            ],
            ["Cloud services compute", "Authentication, metadata, coordination"],
            ["Storage", "Active table data, historical data"],
            ["Data transfer", "Applicable cross-region or cross-cloud transfers"],
          ]}
        />
        <Text>
          Snowflake's cloud services billing includes a daily adjustment: cloud
          services usage is charged only to the extent it exceeds 10% of daily
          warehouse compute usage, under the documented billing rules. Serverless
          compute does not factor into that 10% adjustment.
        </Text>
        <Section heading="8.1 Resource monitors">
          <Text>
            Resource monitors can track credit consumption and trigger
            notifications or warehouse suspension actions. For example, an
            administrator might configure a monthly quota of 100 credits with
            notifications at 75% and suspension at 100%.
          </Text>
          <Text>
            A resource monitor is useful for controlling warehouse spending, but
            it is not a universal spending cap for all Snowflake services.
            Official documentation states that you cannot use a resource monitor
            to track spending associated with serverless features and AI services.
            Storage also requires separate monitoring.
          </Text>
          <Text>
            There is also a distinction between actions: SUSPEND (notify and
            suspend) waits for running statements to finish, while
            SUSPEND_IMMEDIATE cancels statements that are already running.
          </Text>
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "Working with resource monitors",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/resource-monitors",
                },
                {
                  title: "CREATE RESOURCE MONITOR",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/sql-reference/sql/create-resource-monitor",
                },
                {
                  title: "Understanding compute cost",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/cost-understanding-compute",
                },
              ]}
            />
          </Section>
        </Section>
      </Section>

      <Section heading="Part 9 — Hands-on SQL labs" id="labs">
        <Text>
          These exercises use CORE_LEARN_WH and the TAXI_LARGE table from earlier
          lessons. Prerequisites: privileges to create and alter warehouses and
          access the lab database. Run the optional multi-cluster lab only on an
          eligible Snowflake edition.
        </Text>

        <Section heading="Lab 1 — Create and inspect a warehouse">
          <SqlBlock>{`CREATE WAREHOUSE IF NOT EXISTS CORE_COMPUTE_WH
  WAREHOUSE_SIZE = 'XSMALL'
  AUTO_SUSPEND = 60
  AUTO_RESUME = TRUE
  INITIALLY_SUSPENDED = TRUE;

SHOW WAREHOUSES LIKE 'CORE_COMPUTE_WH';

USE WAREHOUSE CORE_COMPUTE_WH;

SELECT CURRENT_WAREHOUSE();`}</SqlBlock>
          <Text>
            Observe the configured size, state, auto-suspend, and auto-resume
            properties. CURRENT_WAREHOUSE() is a context function; it is not a
            reliable way to force warehouse compute to start.
          </Text>
        </Section>

        <Section heading="Lab 2 — Compare X-Small and Small query performance">
          <Text>Use a table scan rather than a metadata-only operation.</Text>
          <SqlBlock>{`USE WAREHOUSE CORE_COMPUTE_WH;

ALTER SESSION SET USE_CACHED_RESULT = FALSE;

ALTER WAREHOUSE CORE_COMPUTE_WH
SET WAREHOUSE_SIZE = 'XSMALL';

SELECT
    VENDOR_ID,
    SUM(FARE_AMOUNT) AS TOTAL_FARE,
    AVG(FARE_AMOUNT) AS AVG_FARE
FROM CORE_LEARN_DB.LAB.TAXI_LARGE
GROUP BY VENDOR_ID;

ALTER WAREHOUSE CORE_COMPUTE_WH
SET WAREHOUSE_SIZE = 'SMALL';

SELECT
    VENDOR_ID,
    SUM(FARE_AMOUNT) AS TOTAL_FARE,
    AVG(FARE_AMOUNT) AS AVG_FARE
FROM CORE_LEARN_DB.LAB.TAXI_LARGE
GROUP BY VENDOR_ID;`}</SqlBlock>
          <Text>Now inspect the execution history:</Text>
          <SqlBlock>{`SELECT
    QUERY_ID,
    WAREHOUSE_SIZE,
    EXECUTION_TIME,
    TOTAL_ELAPSED_TIME,
    BYTES_SCANNED,
    PERCENTAGE_SCANNED_FROM_CACHE
FROM TABLE(
    INFORMATION_SCHEMA.QUERY_HISTORY(
        RESULT_LIMIT => 50
    )
)
WHERE QUERY_TEXT ILIKE '%AVG(FARE_AMOUNT)%'
  AND QUERY_TYPE = 'SELECT'
ORDER BY START_TIME DESC;`}</SqlBlock>
          <Text>
            What to analyze: did Small meaningfully reduce execution time? Did
            cache usage differ? Was the query too small to demonstrate scaling?
            For a reliable benchmark, use a larger dataset, multiple repetitions,
            and comparable cache conditions. A single one-million-row aggregation
            is not sufficient to establish warehouse performance characteristics.
          </Text>
        </Section>

        <Section heading="Lab 3 — Test persisted result caching">
          <SqlBlock>{`ALTER SESSION SET USE_CACHED_RESULT = TRUE;

SELECT SUM(FARE_AMOUNT)
FROM CORE_LEARN_DB.LAB.TAXI_LARGE
WHERE VENDOR_ID = 2;

SELECT SUM(FARE_AMOUNT)
FROM CORE_LEARN_DB.LAB.TAXI_LARGE
WHERE VENDOR_ID = 2;`}</SqlBlock>
          <Text>Compare the two executions in Snowsight Query History. Then disable persisted result reuse:</Text>
          <SqlBlock>{`ALTER SESSION SET USE_CACHED_RESULT = FALSE;

SELECT SUM(FARE_AMOUNT)
FROM CORE_LEARN_DB.LAB.TAXI_LARGE
WHERE VENDOR_ID = 2;`}</SqlBlock>
          <Text>
            The third query must execute rather than reuse the previous persisted
            result, but it may still benefit from warehouse-local data caching.
            Restore the default:
          </Text>
          <SqlBlock>{`ALTER SESSION UNSET USE_CACHED_RESULT;`}</SqlBlock>
        </Section>

        <Section heading="Lab 4 — Investigate query queuing and spilling">
          <SqlBlock>{`SELECT
    QUERY_ID,
    WAREHOUSE_NAME,
    WAREHOUSE_SIZE,
    EXECUTION_TIME,
    QUEUED_OVERLOAD_TIME,
    QUEUED_PROVISIONING_TIME,
    TRANSACTION_BLOCKED_TIME,
    BYTES_SPILLED_TO_LOCAL_STORAGE,
    BYTES_SPILLED_TO_REMOTE_STORAGE
FROM SNOWFLAKE.ACCOUNT_USAGE.QUERY_HISTORY
WHERE START_TIME >= DATEADD('DAY', -7, CURRENT_TIMESTAMP())
  AND WAREHOUSE_NAME = 'CORE_COMPUTE_WH'
ORDER BY START_TIME DESC
LIMIT 100;`}</SqlBlock>
          <Text>
            The ACCOUNT_USAGE views require appropriate privileges and may have
            data latency. Look for high QUEUED_OVERLOAD_TIME (possible concurrency
            pressure), high QUEUED_PROVISIONING_TIME (warehouse startup or
            provisioning delays), and high remote spill (possible memory pressure
            or inefficient query execution). Do not treat every spill as proof that
            the warehouse must be resized; inspect the query plan first.
          </Text>
        </Section>

        <Section heading="Lab 5 — Monitor actual warehouse credit usage">
          <SqlBlock>{`SELECT
    WAREHOUSE_NAME,
    SUM(CREDITS_USED_COMPUTE) AS COMPUTE_CREDITS,
    SUM(CREDITS_USED_CLOUD_SERVICES) AS CLOUD_SERVICES_CREDITS
FROM SNOWFLAKE.ACCOUNT_USAGE.WAREHOUSE_METERING_HISTORY
WHERE START_TIME >= DATEADD('DAY', -7, CURRENT_TIMESTAMP())
  AND WAREHOUSE_NAME = 'CORE_COMPUTE_WH'
GROUP BY WAREHOUSE_NAME;`}</SqlBlock>
          <Text>
            This reports warehouse-related metering, not necessarily the final
            amount billed after cloud services adjustments. The view also has
            reporting latency.
          </Text>
        </Section>

        <Section heading="Lab 6 — Optional multi-cluster warehouse">
          <SqlBlock>{`CREATE WAREHOUSE IF NOT EXISTS CORE_MULTI_WH
  WAREHOUSE_SIZE = 'XSMALL'
  MIN_CLUSTER_COUNT = 1
  MAX_CLUSTER_COUNT = 3
  SCALING_POLICY = 'STANDARD'
  AUTO_SUSPEND = 60
  AUTO_RESUME = TRUE
  INITIALLY_SUSPENDED = TRUE;

SHOW WAREHOUSES LIKE 'CORE_MULTI_WH';

ALTER WAREHOUSE CORE_MULTI_WH
SET SCALING_POLICY = 'ECONOMY';`}</SqlBlock>
          <Text>
            Creating a multi-cluster warehouse requires an eligible edition and
            appropriate privileges. Merely creating the warehouse does not
            demonstrate scaling out; you need sufficient concurrent query demand
            to observe additional clusters.
          </Text>
        </Section>

        <Section heading="Cleanup">
          <Text>
            When you are finished, suspend or drop the experimental warehouses to
            avoid unnecessary compute charges. If you did not create CORE_MULTI_WH,
            skip its suspension command.
          </Text>
          <SqlBlock>{`ALTER WAREHOUSE CORE_COMPUTE_WH SUSPEND;

ALTER WAREHOUSE CORE_MULTI_WH SUSPEND;

-- Optional: remove warehouses entirely
-- DROP WAREHOUSE CORE_COMPUTE_WH;
-- DROP WAREHOUSE CORE_MULTI_WH;`}</SqlBlock>
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "CREATE WAREHOUSE",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/sql-reference/sql/create-warehouse",
                },
                {
                  title: "ALTER WAREHOUSE",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/sql-reference/sql/alter-warehouse",
                },
                {
                  title: "WAREHOUSE_METERING_HISTORY view",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/sql-reference/account-usage/warehouse_metering_history",
                },
              ]}
            />
          </Section>
        </Section>
      </Section>

      <Section heading="Part 10 — SnowPro Core exam tips" id="exam-tips">
        <Text>
          These are the distinctions you should be able to apply in
          scenario-based questions.
        </Text>
        <Table
          columns={["Exam scenario", "Key concept"]}
          rows={[
            ["A single complex query is slow", "Consider scaling up"],
            ["Many short queries are queued", "Consider scaling out"],
            ["ETL and BI interfere with each other", "Separate warehouses"],
            ["Warehouse runs while idle", "Auto-suspend"],
            ["A query arrives at a suspended warehouse", "Auto-resume"],
            ["Same query returns instantly", "Possibly persisted result cache"],
            [
              "Query slows after warehouse suspension",
              "Warehouse-local cache may have been lost",
            ],
            ["Warehouse runs for 15 seconds", "60-second minimum billing"],
            [
              "Multi-cluster maximum is 4",
              "Up to four clusters, not necessarily four active",
            ],
            ["Economy scaling policy", "Prioritizes credit conservation"],
            ["Query has high queued overload time", "Investigate concurrency"],
            [
              "Query spills heavily to remote storage",
              "Investigate memory pressure and query plan",
            ],
          ]}
        />
        <Section heading="Additional exam traps">
          <NumberedList
            items={[
              "Warehouse size does not determine storage capacity. You can use an X-Small warehouse to query a very large table, although performance may be insufficient.",
              "Bigger warehouses do not always produce proportionally faster queries. Compute rates generally double with size for Gen1, but query speedups depend on the workload.",
              "Suspending a warehouse does not delete persisted query results. It does discard warehouse-local cache.",
              "Multi-cluster scaling does not mean splitting one SQL query across several warehouse clusters. It is primarily for serving multiple concurrent queries.",
              "Auto-suspend does not make warehouse compute free while queries are running. Credits accrue while compute is provisioned, including idle time before suspension.",
              "Warehouse credit usage is not identical to total Snowflake spending. Storage, serverless compute, and other billable services may contribute.",
            ]}
          />
        </Section>
      </Section>

      <Section heading="Part 11 — Official Snowflake documentation" id="docs">
        <Text>These are the primary references retrieved for this lesson.</Text>
        <LinkCards
          numbered
          links={[
            {
              title: "Overview of warehouses",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/warehouses-overview",
            },
            {
              title: "Warehouse considerations",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/warehouses-considerations",
            },
            {
              title: "Multi-cluster warehouses",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/warehouses-multicluster",
            },
            {
              title: "Using persisted query results",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/querying-persisted-results",
            },
            {
              title: "QUERY_HISTORY view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/query_history",
            },
            {
              title: "WAREHOUSE_METERING_HISTORY view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/warehouse_metering_history",
            },
            {
              title: "Working with resource monitors",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/resource-monitors",
            },
            {
              title: "Understanding compute cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-understanding-compute",
            },
            {
              title: "Optimizing the warehouse cache",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-cache",
            },
            {
              title: "Monitoring warehouse load",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/warehouses-load-monitoring",
            },
            {
              title: "CREATE WAREHOUSE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-warehouse",
            },
            {
              title: "ALTER WAREHOUSE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/alter-warehouse",
            },
            {
              title: "CREATE RESOURCE MONITOR",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-resource-monitor",
            },
            {
              title: "ALTER SESSION",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/alter-session",
            },
            {
              title: "QUERY_HISTORY table function",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/query_history",
            },
          ]}
        />
      </Section>

      <Section heading="Knowledge checklist" id="checklist">
        <Text>
          These are the skills this lesson covers. They are a study list, not a
          live self-check. Take the Lesson 1.3 quiz before moving on to Lesson
          1.4 Cloud Services.
        </Text>
        <BulletList
          items={[
            "Explain what a virtual warehouse provides and what it does not store.",
            "Calculate Gen1 warehouse credits using the 60-second minimum.",
            "Distinguish scaling up from scaling out.",
            "Explain multi-cluster Auto-scale versus Maximized mode.",
            "Compare Standard and Economy scaling policies.",
            "Configure auto-suspend and auto-resume.",
            "Distinguish persisted results, warehouse-local cache, and metadata.",
            "Interpret queued overload versus queued provisioning time.",
            "Recognize compute, serverless, and storage cost categories.",
            "Complete the warehouse monitoring SQL labs.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 1.3 certification quiz, then
          continue to Lesson 1.4 on the Cloud Services layer.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 1.3 quiz: Virtual Warehouses",
              site: "Course page",
              href: QUIZ,
            },
            {
              title: "Lesson 1.4: Cloud Services",
              site: "Course page",
              href: LESSON_14,
            },
            {
              title: "Lesson 1.2: Storage and Micro-partitions",
              site: "Course page",
              href: LESSON_12,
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
