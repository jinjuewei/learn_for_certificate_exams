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
const LESSON_13 =
  "03-lesson-1-3-virtual-warehouses.html";
const QUIZ_14 =
  "06-quiz-1-4-cloud-services.html";
const LESSON_21 =
  "07-lesson-2-1-account-and-object-hierarchy.html";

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

export default function Lesson14() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 1.4: Cloud Services"
      summary="Module 1, Lesson 4. Intermediate, about 90–120 minutes including labs. How the cloud services layer authenticates users, manages metadata, compiles and optimizes queries, owns the persisted result cache, and is billed with the daily 10% adjustment."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "What the cloud services layer does", id: "what-it-does" },
          { label: "Query lifecycle", id: "lifecycle" },
          { label: "Authentication and access control", id: "auth" },
          { label: "Metadata management", id: "metadata" },
          { label: "Parsing, compilation, and optimization", id: "compile" },
          { label: "Metadata-only operations", id: "metadata-only" },
          { label: "Result cache ownership", id: "result-cache" },
          { label: "Cloud services billing", id: "billing" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 1 · Lesson 4 · Completes the architecture module">
        Lessons 1.1–1.3 covered the three-layer picture, storage, and virtual
        warehouses. This lesson goes deeper into the control layer: cloud
        services. Official documentation is the primary source. After this
        lesson, Module 1 is complete and Module 2 begins with accounts and the
        object hierarchy.
      </Callout>

      <Section heading="What the cloud services layer does" id="what-it-does">
        <Text>
          Official architecture documentation describes the cloud services layer
          as a collection of services that coordinate activities across
          Snowflake. These services tie the platform together to process user
          requests, from sign-in to query dispatch. The layer itself runs on
          compute instances that Snowflake provisions from the cloud provider.
          You do not manage those instances.
        </Text>
        <Text>
          Services managed in this layer include the following, as listed in the
          key concepts documentation:
        </Text>
        <BulletList
          items={[
            "Security, authentication, and access control.",
            "Snowflake Horizon Catalog.",
            "Infrastructure management with cloud platforms.",
            "Metadata management, including the SNOWFLAKE database and the Snowflake Information Schema.",
            "Query parsing and optimization.",
            "Regulatory compliance.",
          ]}
        />
        <Text>
          Cost documentation also states that this layer authenticates users,
          enforces security, performs query compilation and optimization, and
          handles request query caching. That last point matters later: the
          persisted result cache is a cloud services concern, not a warehouse
          cache.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Cloud services in the key concepts guide",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/intro-key-concepts",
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

      <Section heading="Query lifecycle" id="lifecycle">
        <Text>
          A useful exam model is a simplified request flow.
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "auth",
              label: "1. Authenticate and authorize",
              detail: "Cloud services, not the warehouse",
              series: 0,
            },
            {
              id: "compile",
              label: "2. Parse, compile, and optimize",
              detail: "Uses metadata such as micro-partition statistics",
              series: 0,
            },
            {
              id: "decide",
              label: "Can this skip warehouse execution?",
              kind: "decision",
            },
            {
              id: "cs",
              label: "Return from cloud services",
              detail: "Metadata command or reusable persisted result",
              series: 1,
            },
            {
              id: "wh",
              label: "3. Dispatch to a warehouse",
              detail: "The warehouse executes the plan and reads data",
              series: 2,
            },
          ]}
          edges={[
            { from: "auth", to: "compile" },
            { from: "compile", to: "decide" },
            { from: "decide", to: "cs", label: "Yes" },
            { from: "decide", to: "wh", label: "No" },
          ]}
        />
        <Text>Consider:</Text>
        <SqlBlock>{`SELECT VENDOR_ID, SUM(FARE_AMOUNT)
FROM CORE_LEARN_DB.LAB.TAXI_LARGE
WHERE PICKUP_DATE >= '2025-06-01'
GROUP BY VENDOR_ID;`}</SqlBlock>
        <NumberedList
          items={[
            "Cloud services authenticates the user and evaluates access control for the active role.",
            "Cloud services parses the SQL and compiles an optimized execution plan, using metadata such as micro-partition statistics.",
            "If the request can be satisfied without warehouse execution — for example a metadata command, or a persisted result that can be reused — cloud services can return the result without starting warehouse compute.",
            "Otherwise the warehouse executes the plan: scanning, joining, aggregating, and writing results.",
            "Results are returned to the client. Eligible query results can be persisted by cloud services for later reuse.",
          ]}
        />
        <Text>
          Query History metrics help you see where time went. COMPILATION_TIME
          is associated with planning in cloud services. EXECUTION_TIME is
          warehouse work when the statement actually runs. CREDITS_USED_CLOUD_SERVICES
          records cloud services credits consumed by the statement, before the
          daily billing adjustment.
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
                title: "Snowflake key concepts and architecture",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/intro-key-concepts",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Authentication and access control" id="auth">
        <Text>
          Cloud services is the layer that verifies identity and then enforces
          what that identity is allowed to do. Authentication answers who is
          connecting. Access control answers which SQL actions are allowed after
          the session exists.
        </Text>
        <Text>
          In Snowflake, privileges are normally granted to roles, and roles are
          assigned to users. The active primary role in the session is the main
          source of authorization. There is no super-role that bypasses privilege
          checks. Module 2 covers roles and grants in depth; the architectural
          point here is that those checks run in cloud services, not inside your
          virtual warehouse.
        </Text>
        <Callout lead="Exam distinction">
          A warehouse supplies compute. It does not authenticate users or decide
          grants. Creating a second warehouse does not change a user's privileges.
          Changing the active role can.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Overview of Access Control",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-access-control-overview",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Metadata management" id="metadata">
        <Text>
          Snowflake maintains metadata about objects and about physical storage.
          Official documentation places metadata management, including the
          SNOWFLAKE database and the Information Schema, in the cloud services
          layer.
        </Text>
        <BulletList
          items={[
            "Object metadata: names, ownership, comments, and properties of databases, schemas, tables, warehouses, and other objects.",
            "Storage metadata: micro-partition statistics such as column minimum and maximum values, used for pruning and planning.",
            "Catalog interfaces: Information Schema views in each database, and the shared SNOWFLAKE database used for account usage and related views.",
          ]}
        />
        <Text>
          Because this metadata lives in cloud services, some inspection commands
          can be answered without scanning table data and without a running
          warehouse. That is the next section.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Snowflake Information Schema",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/info-schema",
              },
              {
                title: "Metadata management in the key concepts guide",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/intro-key-concepts",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Parsing, compilation, and optimization" id="compile">
        <Text>
          Before a warehouse executes a query, cloud services must parse the SQL
          and produce an execution plan. Official cost guidance notes that very
          complex statements — for example queries with many joins, large IN
          lists, or very large SQL text — can have high compilation times and
          therefore consume significant cloud services compute even before much
          warehouse work occurs.
        </Text>
        <Text>
          EXPLAIN is the official way to inspect the logical plan without running
          the statement:
        </Text>
        <SqlBlock>{`EXPLAIN
SELECT VENDOR_ID, SUM(FARE_AMOUNT)
FROM CORE_LEARN_DB.LAB.TAXI_LARGE
WHERE PICKUP_DATE >= '2025-06-01'
GROUP BY VENDOR_ID;`}</SqlBlock>
        <Text>
          Official EXPLAIN documentation states that EXPLAIN compiles the SQL but
          does not execute it, so it does not require a running warehouse. It
          also does not consume warehouse compute credits. Compilation still
          consumes cloud services credits, just as other metadata operations do.
          If you run EXPLAIN with no current warehouse, Snowflake constructs the
          plan based on the capacity of an X-Small warehouse. The plan may differ
          depending on the size of the current warehouse when one is set.
        </Text>
        <Text>
          The EXPLAIN output includes compile-time pruning estimates such as
          partitionsTotal and partitionsAssigned. Those assigned values are upper
          bounds; runtime optimizations can reduce what is actually scanned.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "EXPLAIN",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/explain",
              },
              {
                title: "Optimizing cloud services for cost",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/cost-optimize-cloud-services",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Metadata-only operations" id="metadata-only">
        <Text>
          Not every Snowflake statement needs a running user-managed warehouse.
          Official documentation is specific about several classes of work that
          use cloud services compute and do not require warehouse execution.
        </Text>
        <Table
          columns={["Operation", "Warehouse required?", "What official docs say"]}
          rows={[
            [
              "SHOW commands",
              "No",
              "Entirely metadata operations; they consume only cloud services resources. SHOW COLUMNS and SHOW OBJECTS, among others, state that the command does not require a running warehouse.",
            ],
            [
              "EXPLAIN",
              "No",
              "Compiles but does not execute. No warehouse compute credits; compilation consumes cloud services credits.",
            ],
            [
              "DDL and cloning",
              "No warehouse compute for the metadata work",
              "DDL operations, particularly cloning, are entirely metadata operations and use only cloud services compute.",
            ],
            [
              "INFORMATION_SCHEMA queries",
              "Cloud services only, per cost guidance",
              "Queries against Information Schema views consume only cloud services resources.",
            ],
            [
              "ACCOUNT_USAGE queries",
              "Yes",
              "Querying ACCOUNT_USAGE uses a virtual warehouse rather than cloud services alone.",
            ],
            [
              "Most SELECT, DML, and COPY of table data",
              "Yes, unless a persisted result can be reused",
              "Warehouse compute executes the plan. COPY also has a cloud services component when listing files in object storage.",
            ],
          ]}
        />
        <Callout lead="Do not over-generalize">
          Official docs describe certain SHOW, EXPLAIN, DDL/cloning, and
          Information Schema patterns as cloud services or metadata operations.
          That is not a license to assume every SELECT, including COUNT(*), can
          skip the warehouse. A SELECT that must read or aggregate table data
          generally requires warehouse execution unless a reusable persisted
          result already exists.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "SHOW commands",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/show",
              },
              {
                title: "EXPLAIN",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/explain",
              },
              {
                title: "Snowflake Information Schema",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/info-schema",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Result cache ownership" id="result-cache">
        <Text>
          Lesson 1.3 introduced three caches. This lesson adds the ownership
          point: cost documentation says the cloud services layer handles request
          query caching. The persisted result cache is not stored in, and does
          not depend on, a running warehouse. Suspending a warehouse does not
          delete persisted results. The warehouse-local data cache is different
          and is dropped on suspend.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "cs",
              label: "Persisted result cache",
              detail: "Owned by cloud services; survives warehouse suspend",
              series: 0,
            },
            {
              id: "wh",
              label: "Warehouse-local data cache",
              detail: "Lives on the warehouse; dropped when it suspends",
              series: 1,
            },
          ]}
          edges={[
            {
              from: "cs",
              to: "wh",
              label: "different layer",
              dashed: true,
            },
          ]}
        />
        <Text>
          When reuse conditions are met, Snowflake can return the previous result
          and bypass query execution. Official conditions include:
        </Text>
        <BulletList
          items={[
            "The new query matches the previous query exactly. Differences in syntax, including case or table aliases, inhibit full reuse.",
            "The query does not use non-reusable functions such as RANDOM, UUID_STRING, or RANDSTR, and does not use external functions.",
            "The query does not select from hybrid tables.",
            "The contributing table data has not changed, and the table's micro-partitions have not changed, for example from reclustering.",
            "The persisted result is still available, and configuration options that affect the result have not changed.",
            "The role accessing the cached results has the required privileges.",
          ]}
        />
        <Text>
          Privilege rules are part of cache access, not warehouse ownership. For a
          SELECT, the role executing the query must have the necessary access
          privileges for all tables used in the cached query. For a SHOW command,
          the role executing the query must match the role that generated the
          cached results. Meeting all documented conditions still does not
          guarantee reuse.
        </Text>
        <Text>
          Persisted results of all sizes expire after 24 hours. Each successful
          reuse resets that 24-hour period, up to a maximum of 31 days from the
          original execution. Result reuse is controlled by the USE_CACHED_RESULT
          parameter at account, user, or session level.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Using persisted query results",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/querying-persisted-results",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Cloud services billing" id="billing">
        <Text>
          Cloud services compute consumes credits, but not all of those credits
          are billed. Official billing rules:
        </Text>
        <BulletList
          items={[
            "Usage is charged only if the daily consumption of cloud services exceeds 10% of the daily usage of virtual warehouses.",
            "The adjustment is calculated daily in the UTC time zone, using that day's credit price.",
            "The daily adjustment is the lesser of 10% of that day's warehouse compute or the actual cloud services used that day. It never exceeds actual cloud services usage.",
            "Serverless compute does not factor into the 10% adjustment.",
            "The monthly adjustment is the sum of these daily calculations, so the monthly adjustment can be significantly less than 10%.",
          ]}
        />
        <Text>
          Official documentation illustrates this with a multi-day example: on a
          day with 100 warehouse credits and 20 cloud services credits, the
          adjustment is −10 and 110 credits are billed. On a day with 80
          warehouse credits and only 5 cloud services credits, the adjustment is
          −5 (all of that day's cloud services) and 80 credits are billed.
        </Text>
        <Text>
          Most usage views show credits consumed without applying this daily
          adjustment. To see how many cloud services credits were actually billed,
          query METERING_DAILY_HISTORY. QUERY_HISTORY.CREDITS_USED_CLOUD_SERVICES
          likewise does not include the adjustment.
        </Text>
        <SqlBlock>{`SELECT
    usage_date,
    credits_used_cloud_services,
    credits_adjustment_cloud_services,
    credits_used_cloud_services + credits_adjustment_cloud_services
        AS billed_cloud_services
FROM snowflake.account_usage.metering_daily_history
WHERE usage_date >= DATEADD(month, -1, CURRENT_TIMESTAMP())
  AND credits_used_cloud_services > 0
ORDER BY 4 DESC;`}</SqlBlock>
        <Text>
          Official cost-optimization guidance highlights patterns that can drive
          cloud services usage: poorly selective COPY file listings, high-frequency
          DDL and cloning, high-frequency simple queries such as SELECT 1,
          high-frequency Information Schema queries or SHOW commands, single-row
          inserts, and very complex SQL with long compilation times.
        </Text>
        <Callout lead="Resource monitors are not the same as the invoice adjustment">
          Resource monitors can include cloud services credits that support the
          warehouses they watch, and they do not apply the daily 10% billing
          adjustment. A monitor can reach a threshold even when some of that
          cloud services usage is never billed. Resource monitors also do not cap
          serverless features.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Understanding compute cost",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/cost-understanding-compute",
              },
              {
                title: "Optimizing cloud services for cost",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/cost-optimize-cloud-services",
              },
              {
                title: "METERING_DAILY_HISTORY view",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/account-usage/metering_daily_history",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Text>
          Use CORE_LEARN_WH and CORE_LEARN_DB.LAB.TAXI_LARGE from earlier lessons.
          ACCOUNT_USAGE queries need a warehouse and appropriate privileges, and
          they can have latency of up to about 45 minutes for Query History and
          longer for some metering views.
        </Text>

        <Section heading="Lab 1 — Metadata commands without warehouse execution">
          <Text>
            Suspend the warehouse, then run SHOW and DESCRIBE commands. Official
            documentation states that SHOW commands do not require a running
            warehouse.
          </Text>
          <SqlBlock>{`USE WAREHOUSE CORE_LEARN_WH;
ALTER WAREHOUSE CORE_LEARN_WH SUSPEND;

SHOW DATABASES LIKE 'CORE_LEARN_DB';
SHOW SCHEMAS IN DATABASE CORE_LEARN_DB;
SHOW TABLES IN SCHEMA CORE_LEARN_DB.LAB;
DESC TABLE CORE_LEARN_DB.LAB.TAXI_LARGE;

SHOW WAREHOUSES LIKE 'CORE_LEARN_WH';`}</SqlBlock>
          <Text>
            The metadata commands should succeed while the warehouse is
            suspended. Check Query History: these statements should not show
            meaningful warehouse execution the way a table scan would.
          </Text>
        </Section>

        <Section heading="Lab 2 — EXPLAIN compiles but does not execute">
          <SqlBlock>{`EXPLAIN USING TABULAR
SELECT VENDOR_ID, SUM(FARE_AMOUNT)
FROM CORE_LEARN_DB.LAB.TAXI_LARGE
WHERE PICKUP_DATE >= '2025-06-01'
  AND PICKUP_DATE < '2025-07-01'
GROUP BY VENDOR_ID;`}</SqlBlock>
          <Text>
            Look at operation names and at partitionsTotal versus
            partitionsAssigned. This is compile-time pruning information. The
            statement should not scan the table. Compilation still consumes cloud
            services credits.
          </Text>
        </Section>

        <Section heading="Lab 3 — Persisted results survive warehouse suspend">
          <SqlBlock>{`ALTER WAREHOUSE CORE_LEARN_WH RESUME;
USE WAREHOUSE CORE_LEARN_WH;
ALTER SESSION SET USE_CACHED_RESULT = TRUE;

SELECT SUM(FARE_AMOUNT)
FROM CORE_LEARN_DB.LAB.TAXI_LARGE
WHERE VENDOR_ID = 1;

ALTER WAREHOUSE CORE_LEARN_WH SUSPEND;

-- Identical SQL; eligible for result reuse even while the warehouse is suspended
SELECT SUM(FARE_AMOUNT)
FROM CORE_LEARN_DB.LAB.TAXI_LARGE
WHERE VENDOR_ID = 1;

-- Different syntax: alias added, so exact-match reuse should not apply
SELECT SUM(FARE_AMOUNT)
FROM CORE_LEARN_DB.LAB.TAXI_LARGE t
WHERE VENDOR_ID = 1;`}</SqlBlock>
          <Text>
            Compare the three statements in Query History. The identical second
            statement may reuse the persisted result. The third statement changes
            the syntax, so official reuse rules say it does not get 100% result
            cache reuse. If that third statement has to execute, auto-resume may
            start the warehouse.
          </Text>
          <SqlBlock>{`ALTER SESSION UNSET USE_CACHED_RESULT;
ALTER WAREHOUSE CORE_LEARN_WH RESUME;`}</SqlBlock>
        </Section>

        <Section heading="Lab 4 — Information Schema versus ACCOUNT_USAGE">
          <Text>
            Official cost guidance: Information Schema queries consume only cloud
            services resources, while ACCOUNT_USAGE queries use a virtual
            warehouse. Resume the warehouse before the ACCOUNT_USAGE query.
          </Text>
          <SqlBlock>{`SELECT table_name, row_count
FROM core_learn_db.information_schema.tables
WHERE table_schema = 'LAB'
  AND table_name = 'TAXI_LARGE';

USE WAREHOUSE CORE_LEARN_WH;

SELECT
    query_type,
    SUM(credits_used_cloud_services) AS cs_credits,
    COUNT(*) AS num_queries
FROM snowflake.account_usage.query_history
WHERE start_time >= DATEADD('day', -1, CURRENT_TIMESTAMP())
GROUP BY 1
ORDER BY 2 DESC NULLS LAST
LIMIT 10;`}</SqlBlock>
        </Section>

        <Section heading="Lab 5 — Inspect billed cloud services, if you have access">
          <Text>
            This query is the official example for seeing billed cloud services
            after the daily adjustment. It requires privileges on ACCOUNT_USAGE
            and is subject to view latency.
          </Text>
          <SqlBlock>{`SELECT
    usage_date,
    credits_used_cloud_services,
    credits_adjustment_cloud_services,
    credits_used_cloud_services + credits_adjustment_cloud_services
        AS billed_cloud_services
FROM snowflake.account_usage.metering_daily_history
WHERE usage_date >= DATEADD(month, -1, CURRENT_TIMESTAMP())
  AND credits_used_cloud_services > 0
ORDER BY 4 DESC;`}</SqlBlock>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "SHOW commands",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/show",
              },
              {
                title: "EXPLAIN",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/explain",
              },
              {
                title: "METERING_DAILY_HISTORY view",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/account-usage/metering_daily_history",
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
              "SHOW TABLES succeeds while the warehouse is suspended",
              "SHOW is a metadata operation and does not require a running warehouse",
            ],
            [
              "EXPLAIN uses no warehouse credits",
              "It compiles only; compilation still uses cloud services credits",
            ],
            [
              "Identical query is instant after the warehouse is suspended",
              "Persisted result cache is owned by cloud services, not the warehouse",
            ],
            [
              "A SHOW result is not reused by a different role",
              "SHOW reuse requires the same role that created the cached result",
            ],
            [
              "Daily cloud services usage is 8% of warehouse compute",
              "That day's cloud services usage is fully adjusted and not billed",
            ],
            [
              "Serverless Automatic Clustering is high",
              "Serverless compute is not part of the 10% cloud services baseline",
            ],
            [
              "INFORMATION_SCHEMA is queried thousands of times a day",
              "Those queries consume cloud services; ACCOUNT_USAGE uses a warehouse",
            ],
            [
              "A resource monitor fires although the invoice looks lower",
              "Monitors do not apply the daily 10% billing adjustment",
            ],
          ]}
        />
        <Section heading="Additional traps">
          <NumberedList
            items={[
              "Cloud services compute is not free just because a warehouse is suspended. Metadata operations and compilation can still consume cloud services credits.",
              "Warehouse-local cache and the persisted result cache are different. Only the result cache survives suspend.",
              "Exact SQL text matters for result reuse. Changing case or adding an alias is enough to prevent 100% reuse.",
              "Do not claim that every COUNT(*) is metadata-only and never needs a warehouse. Official docs support metadata operations such as SHOW, EXPLAIN, DDL/cloning, and Information Schema queries more directly.",
              "Most usage views show consumed cloud services credits, not necessarily billed credits.",
            ]}
          />
        </Section>
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          numbered
          links={[
            {
              title: "Snowflake key concepts and architecture",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/intro-key-concepts",
            },
            {
              title: "Understanding compute cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-understanding-compute",
            },
            {
              title: "Exploring compute cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-exploring-compute",
            },
            {
              title: "Optimizing cloud services for cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-optimize-cloud-services",
            },
            {
              title: "Using persisted query results",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/querying-persisted-results",
            },
            {
              title: "EXPLAIN",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/explain",
            },
            {
              title: "SHOW commands",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/show",
            },
            {
              title: "QUERY_HISTORY view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/query_history",
            },
            {
              title: "METERING_DAILY_HISTORY view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/metering_daily_history",
            },
            {
              title: "Snowflake Information Schema",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/info-schema",
            },
            {
              title: "Overview of Access Control",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/security-access-control-overview",
            },
            {
              title: "Working with resource monitors",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/resource-monitors",
            },
            {
              title: "ALTER WAREHOUSE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/alter-warehouse",
            },
            {
              title: "DESCRIBE TABLE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/desc-table",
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
            "List the official responsibilities of the cloud services layer.",
            "Describe a query's path from sign-in to dispatch and execution.",
            "Explain that authentication and access control run in cloud services, not in the warehouse.",
            "Identify metadata-only operations that do not require a running warehouse.",
            "Use EXPLAIN and know that it compiles, does not execute, and still uses cloud services credits.",
            "Explain that the persisted result cache is owned by cloud services and survives warehouse suspend.",
            "State the SELECT versus SHOW privilege rules for result reuse.",
            "Calculate whether a day's cloud services usage is billed under the 10% daily adjustment.",
            "Distinguish consumed cloud services credits from billed credits in METERING_DAILY_HISTORY.",
            "Recognize high-frequency SHOW, Information Schema, DDL, and compilation patterns as cloud services cost drivers.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          This lesson completes Module 1. Take the Lesson 1.4 quiz, then continue
          to Module 2 with Lesson 2.1 on accounts and the Snowflake object
          hierarchy.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 1.4 quiz: Cloud Services",
              site: "Course page",
              href: QUIZ_14,
            },
            {
              title: "Lesson 2.1: Account and Object Hierarchy",
              site: "Course page",
              href: LESSON_21,
            },
            {
              title: "Lesson 1.3: Virtual Warehouses",
              site: "Course page",
              href: LESSON_13,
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
