import {
  Page,
  Section,
  Text,
  Callout,
  Table,
  BulletList,
  LinkCards,
  TableOfContents,
  Diagram,
  computeDAGLayout,
  useMemo,
  useGrokTheme,
} from "grok/canvas";

const HUB =
  "00-hub.html";
const LESSON_73 =
  "53-lesson-7-3-partner-connect-snowpark-and-developer-connectivity.html";
const QUIZ_73 =
  "54-quiz-7-3-partner-connect-snowpark-and-developer-connectivity.html";
const QUIZ_74 =
  "56-quiz-7-4-connectivity-review-and-cross-module-exam-traps.html";
const MOCK =
  "99-mock-exam.html";
const LESSON_75 =
  "57-lesson-7-5-cortex-ai-data-clean-rooms-and-git-integration.html";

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

export default function Lesson74() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 7.4: Connectivity Review and Cross-Module Exam Traps"
      summary="A Module 7 connectivity recap plus the official-doc exam traps that show up across architecture, accounts, loading, performance, protection, sharing, and connectivity."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "How to use this review", id: "what" },
          { label: "Module 7 connectivity map", id: "module7" },
          { label: "Cross-module exam traps", id: "traps" },
          { label: "Official exam domains and this course", id: "domains" },
          { label: "Knowledge checklist", id: "checklist" },
          { label: "Official documentation", id: "docs" },
        ]}
      />

      <Section heading="How to use this review" id="what">
        <Text>
          This lesson does not introduce a new product surface. It tightens Module 7
          and then gathers official-documentation traps from the rest of the course.
          Every item below is a fact you have already met in a lesson and that
          official docs support. If a sentence here and a lesson ever seem to
          disagree, go back to the official documentation link, not to memory.
        </Text>
        <Callout tone="info" lead="After this lesson">
          Take the Lesson 7.4 quiz, then sit the full-length Final Mock Exam. The
          mock exam uses the official COF-C03 domain weights, an optional 115-minute
          timer, and per-domain scoring. It is practice, not the live Snowflake exam.
        </Callout>
      </Section>

      <Section heading="Module 7 connectivity map" id="module7">
        <RankedDiagram
          nodes={[
            {
              id: "need",
              label: "How do you need to connect?",
              kind: "decision",
            },
            {
              id: "l71",
              label: "7.1 Client tools",
              detail: "Snowsight, Snowflake CLI (preferred), drivers, or connectors",
              series: 0,
            },
            {
              id: "l72",
              label: "7.2 How you reach the account",
              detail: "Preferred identifier and inbound PrivateLink path",
              series: 1,
            },
            {
              id: "l73",
              label: "7.3 App and developer APIs",
              detail: "Snowpark, SQL API, or an Integrated SaaS trial",
              series: 2,
            },
          ]}
          edges={[
            { from: "need", to: "l71", label: "a person or app" },
            { from: "need", to: "l72", label: "URL or private path" },
            { from: "need", to: "l73", label: "code or a trial" },
          ]}
        />
        <Table
          columns={["Lesson", "Choose this official path when"]}
          rows={[
            [
              "7.1 Snowsight, CLI, drivers, connectors",
              "A person needs the web interface (Snowsight at https://app.snowflake.com), a command line (Snowflake CLI for new work; SnowSQL is legacy through 16 April 2028), a language driver, or a connector to a third-party system.",
            ],
            [
              "7.2 Identifiers and private connectivity",
              "You must write an account URL or client account value, or keep inbound traffic off the public internet with AWS PrivateLink, Azure Private Link, or Google Cloud Private Service Connect.",
            ],
            [
              "7.3 Apps and developer APIs",
              "You start an Integrated SaaS / Partner Connect trial, write Snowpark, call the SQL API, or use Notebooks or Streamlit in Snowflake.",
            ],
          ]}
        />
        <BulletList
          items={[
            "Preferred identifier: orgname-account_name in URLs and clients, orgname.account_name in SQL and data-sharing identifiers. The locator still works but is discouraged for new work.",
            "Private URLs insert privatelink before snowflakecomputing.com. The feature requires Business Critical or higher. DNS must resolve private hostnames to private IPs. Authorizing PrivateLink does not automatically block the public URL.",
            "SYSTEM$ALLOWLIST is the public hostname list. SYSTEM$ALLOWLIST_PRIVATELINK is the private list. SYSTEM$GET_PRIVATELINK_CONFIG returns the private URLs to put in DNS.",
            "Snowpark (Java, Python, Scala) processes data in Snowflake with lazy DataFrames. The SQL API is a REST API at /api/v2/statements/, authenticated with OAuth or key-pair.",
            "Integrated SaaS trials create PC_ database, warehouse, user, and role objects. Compute credits still apply to the trial warehouse. SYSTEM$REMOVE_ETL_INTEGRATION removes the created objects but not the trial record.",
            "In Notebooks, SQL and Snowpark queries still run on a warehouse, even when the kernel uses Container Runtime.",
          ]}
        />
      </Section>

      <Section heading="Cross-module exam traps" id="traps">
        <Section heading="Architecture, storage, and warehouses">
          <BulletList
            items={[
              "Compute, storage, and cloud services scale independently. Virtual warehouses do not store table data.",
              "Warehouse billing has a 60-second minimum, then per-second billing. Auto-suspend does not avoid that first 60 seconds after the warehouse starts or resumes.",
              "Persisted query results (result cache) are a cloud services feature, reusable for 24 hours when the underlying data has not changed. They are not stored in the warehouse's local disk cache.",
              "Micro-partitions are automatic. An explicit clustering key is not required for pruning to occur; natural insertion order and metadata can still enable pruning.",
              "Clustering depth describes average overlap of micro-partitions. It is not a simple yes-or-no clustered flag.",
              "Standard Edition Time Travel defaults to 1 day. Enterprise Edition and higher can set DATA_RETENTION_TIME_IN_DAYS up to 90. Fail-safe is a fixed 7-day period after Time Travel ends, and you cannot query Fail-safe yourself.",
              "Temporary and transient tables have no Fail-safe. Temporary tables exist only for the session.",
              "Cloning is zero-copy at creation. Storage charges appear as the clone diverges. You cannot clone a table from a share the way you clone a table you own in the same way as a local object in every case; official limits still apply, and databases created from shares are not replicated.",
              "UNDROP is limited to the Time Travel retention window, not to Fail-safe.",
              "Multi-cluster warehouses are an Enterprise Edition (or higher) feature.",
            ]}
          />
        </Section>
        <Section heading="Accounts, security, and governance">
          <BulletList
            items={[
              "Privileges are granted to roles, and roles are granted to users or other roles. Do not treat a direct grant to a user as the standard RBAC pattern the lessons taught.",
              "A network policy has no effect until it is activated on the account, a user, or a security integration. Precedence is security integration, then user, then account. The blocked list always wins over the allow list.",
              "By default, SSO users are not required to enroll in Snowflake MFA unless an authentication policy requires it. Snowflake is deprecating single-factor password logins, but that is not the same statement as \"SSO always uses Snowflake MFA.\"",
              "SCIM provisions users and groups. It does not automatically enable federated SSO.",
              "Key-pair authentication uses at least a 2048-bit RSA key, with rotation through RSA_PUBLIC_KEY and RSA_PUBLIC_KEY_2.",
              "Encryption at rest and in transit is on by default. Tri-Secret Secure is Business Critical or higher and uses a customer-managed key in a composite master key. If that CMK is revoked, Snowflake cannot decrypt the data.",
              "Dynamic masking and row access policies are Enterprise Edition or higher, evaluated at query time, and do not rewrite stored data. Row access is evaluated first, then masking. The same column cannot appear in both policy signatures. A row access policy does not block INSERT, and it does not prevent UPDATE or DELETE on visible rows.",
              "Direct column masking wins over tag-based masking. Tag-based masking and tag propagation require Enterprise Edition or higher.",
            ]}
          />
        </Section>
        <Section heading="Loading, unloading, and transformation">
          <BulletList
            items={[
              "Internal named, user, and table stages, and external stages, are different objects with different privileges and limits. PUT and GET apply to internal stages, not to a local laptop unload from an external stage.",
              "COPY INTO a table is bulk loading. Snowpipe is continuous file ingestion and is billed as a serverless feature, not as a running virtual warehouse you sized for the pipe itself.",
              "A COPY transformation can reshape columns at load time, but it is not a replacement for MERGE, streams, or tasks when you need ongoing change processing.",
              "Unloading uses COPY INTO a location. Data-transfer costs can apply when data leaves the region or cloud.",
            ]}
          />
        </Section>
        <Section heading="Performance and querying">
          <BulletList
            items={[
              "Use Query Profile to see pruning, spilling, and exploding joins. Spilling to local or remote storage is a signal to consider a larger warehouse or a better query shape, not a reason to guess that the result cache failed.",
              "Scale up (larger warehouse) helps a single query that needs more resources. Scale out (multi-cluster) helps concurrent queries that are queuing.",
              "Search optimization, Query Acceleration Service, and materialized views are Enterprise Edition (or higher) options. They complement clustering; they do not replace understanding of pruning and warehouse sizing.",
              "VARIANT, OBJECT, and ARRAY hold semi-structured data. FLATTEN produces rows from nested data. Official guidance still includes flattening into relational columns when that access pattern is stable and frequent.",
            ]}
          />
        </Section>
        <Section heading="Sharing, listings, and replication">
          <BulletList
            items={[
              "Secure Data Sharing does not copy the data. The consumer pays for the compute used to query the share, not for the provider's storage of that data.",
              "A share is read-only to the consumer. One database per share. Direct shares are same-region; cross-region or cross-cloud delivery uses listings with auto-fulfillment or replication.",
              "Reader accounts are owned and paid for by the provider, consume only that provider's shares, and do not support general DML or data loading the way a full account does.",
              "Database and share replication, and replication groups, are available on all editions. Failover groups and failover of many account objects require Business Critical or higher. A secondary is read-only until it is promoted. You cannot replicate a database created from a share or an inbound share.",
            ]}
          />
        </Section>
      </Section>

      <Section heading="Official exam domains and this course" id="domains">
        <Text>
          This course is organized as seven teaching modules that follow the skill
          list on the official SnowPro Core certification page. The live COF-C03
          exam is scored against the five domains and weightings in the official
          SnowPro Core Exam Study Guide (COF-C03), last updated 19 January 2026:
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "d1",
              label: "D1 Architecture",
              detail: "31%",
              series: 0,
            },
            {
              id: "d2",
              label: "D2 Account management and governance",
              detail: "20%",
              series: 1,
            },
            {
              id: "d3",
              label: "D3 Loading, unloading, and connectivity",
              detail: "18%",
              series: 1,
            },
            {
              id: "d4",
              label: "D4 Performance, querying, and transformation",
              detail: "21%",
              series: 2,
            },
            {
              id: "d5",
              label: "D5 Data collaboration",
              detail: "10%",
              series: 2,
            },
          ]}
          edges={[
            { from: "d1", to: "d2" },
            { from: "d2", to: "d3" },
            { from: "d3", to: "d4" },
            { from: "d4", to: "d5" },
          ]}
        />
        <Table
          columns={["Official exam domain", "Weight", "About how many questions in a 100-question exam"]}
          rows={[
            ["1. Snowflake AI Data Cloud Features and Architecture", "31%", "31"],
            ["2. Account Management and Data Governance", "20%", "20"],
            ["3. Data Loading, Unloading, and Connectivity", "18%", "18"],
            ["4. Performance Optimization, Querying, and Transformation", "21%", "21"],
            ["5. Data Collaboration", "10%", "10"],
          ]}
        />
        <Text>
          Those weights are taken from the official study guide as published through
          the SnowPro Core Certification page at learn.snowflake.com. The Final Mock
          Exam uses exactly this split. Teaching modules and exam domains do not map
          one-to-one: Time Travel sits with architecture in the exam guide, private
          connectivity sits with account management and governance, and drivers sit
          with loading, unloading, and connectivity.
        </Text>
        <Text>
          Official exam logistics consistently described in that same study guide are
          100 questions, a 115-minute time limit, mixed single-select and multi-select
          items, and a scaled passing score of 750 on a 0 to 1000 scale. A scaled
          score is not a raw percentage, so a mock-exam raw score is practice only.
        </Text>
      </Section>

      <Section heading="Knowledge checklist" id="checklist">
        <BulletList
          items={[
            "I can choose Snowsight, Snowflake CLI, a driver, a connector, Snowpark, or the SQL API for a stated task.",
            "I can write preferred and private account URLs and I know the Business Critical requirement for inbound private connectivity.",
            "I can explain Integrated SaaS / Partner Connect trial objects and the fact that trial warehouses still consume credits.",
            "I can recall the highest-yield official traps for Time Travel, Fail-safe, clones, caching, pruning, RBAC, network policies, masking, sharing, and replication.",
            "I know the official COF-C03 domain weights and will use the mock exam's per-domain breakdown to target weak areas.",
          ]}
        />
      </Section>

      <Section heading="Read more in the Snowflake docs" id="docs">
        <LinkCards
          links={[
            {
              title: "SnowPro Core Certification (COF-C03)",
              site: "learn.snowflake.com",
              href: "https://learn.snowflake.com/en/certifications/snowpro-core-c03/",
            },
            {
              title: "Snowflake key concepts and architecture",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/intro-key-concepts",
            },
            {
              title: "Account identifiers",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/admin-account-identifier",
            },
            {
              title: "Private connectivity for inbound network traffic",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/private-connectivity-inbound",
            },
            {
              title: "Applications and tools for connecting to Snowflake",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/guides-overview-connecting",
            },
            {
              title: "Snowpark API",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/developer-guide/snowpark",
            },
            {
              title: "Snowflake SQL API",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/developer-guide/sql-api/index",
            },
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 7.4 quiz, then continue with Lesson
          7.5, a short official-guide add-on on Cortex AI, Data Clean Rooms, and Git
          integration, and then take the Final Mock Exam.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 7.4 quiz: Connectivity Review and Cross-Module Exam Traps",
              site: "Course page",
              href: QUIZ_74,
            },
            {
              title: "Lesson 7.5 (Add-on): Cortex AI, Data Clean Rooms, and Git Integration",
              site: "Course page",
              href: LESSON_75,
            },
            {
              title: "Final Mock Exam",
              site: "Course page",
              href: MOCK,
            },
            {
              title: "Lesson 7.3 quiz: Partner Connect, Snowpark, and Developer Connectivity",
              site: "Course page",
              href: QUIZ_73,
            },
            {
              title: "Lesson 7.3: Partner Connect, Snowpark, and Developer Connectivity",
              site: "Course page",
              href: LESSON_73,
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
