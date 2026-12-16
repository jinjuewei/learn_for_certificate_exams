import {
  Page,
  Section,
  Text,
  Callout,
  Table,
  BulletList,
  NumberedList,
  Steps,
  LinkCards,
  TableOfContents,
  Diagram,
  computeDAGLayout,
  useMemo,
  useGrokTheme,
} from "grok/canvas";

const HUB =
  "00-hub.html";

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

export default function Lesson11() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 1.1: Snowflake Architecture"
      summary="Module 1, Lesson 1. Beginner, about 30–45 minutes. How Snowflake separates storage, compute, and cloud services, and why that design matters for the exam."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "What Snowflake is", id: "what-snowflake-is" },
          { label: "Three architectural layers", id: "three-layers" },
          { label: "Hybrid architecture", id: "hybrid-architecture" },
          { label: "Knowledge to retain", id: "knowledge-to-retain" },
          { label: "Hands-on lab", id: "hands-on-lab" },
          { label: "Lesson checkpoint", id: "lesson-checkpoint" },
          { label: "Official references", id: "official-references" },
        ]}
      />

      <Callout tone="info" lead="Module 1 · Beginner · 30–45 minutes">
        This lesson is the foundation for the rest of the course. A 5-question
        quiz on it has already been taken; the score was not recorded. Reply in
        chat if you want that score added to the course hub.
      </Callout>

      <Section heading="What Snowflake is" id="what-snowflake-is">
        <Text>
          Snowflake is a cloud-native data platform that combines data storage,
          compute, SQL processing, governance, and other data services.
        </Text>
        <Text>
          Unlike a traditional database installed on a server, Snowflake is
          delivered as a managed service. Snowflake handles the underlying
          infrastructure, upgrades, and much of the storage management.
        </Text>
        <Text>
          It runs on public cloud infrastructure, including AWS, Azure, and
          Google Cloud, but you do not directly administer the virtual machines
          behind its managed query engine.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Snowflake key concepts and architecture",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/intro-key-concepts",
              },
            ]}
          />
        </Section>
      </Section>

      <Section
        heading="Three architectural layers"
        id="three-layers"
        caption="Conceptual architecture: separate compute warehouses access shared persisted data."
      >
        <Text>
          Snowflake's architecture has three layers. The diagram below is a
          conceptual view, not a networking diagram.
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "cs",
              label: "Cloud Services",
              detail: "Authentication, metadata, query optimization, coordination",
              series: 0,
            },
            {
              id: "wa",
              label: "Warehouse A",
              detail: "Data engineering",
              series: 1,
            },
            {
              id: "wb",
              label: "Warehouse B",
              detail: "Analytics",
              series: 1,
            },
            {
              id: "st",
              label: "Database Storage",
              detail: "Shared, compressed, columnar data in cloud storage",
              series: 2,
            },
          ]}
          edges={[
            { from: "cs", to: "wa" },
            { from: "cs", to: "wb" },
            { from: "wa", to: "st" },
            { from: "wb", to: "st" },
          ]}
        />

        <Section heading="Layer A — Database Storage">
          <Text>
            When you load data into a standard Snowflake table, Snowflake
            reorganizes it into an optimized, compressed, columnar representation
            and stores it in cloud object storage.
          </Text>
          <Text>
            The storage layer is responsible for persisted table data. Snowflake
            manages the internal layout, compression, metadata, and
            micro-partition organization.
          </Text>
          <Callout lead="Key point">
            The database is not physically stored inside your virtual warehouse.
            If you create a table with 100 million rows and then suspend your
            warehouse, the data remains available in Snowflake storage. You can
            resume a warehouse or use another authorized warehouse to query it.
          </Callout>
          <Diagram
            direction="vertical"
            nodes={[
              {
                id: "load",
                label: "1. Load with Warehouse A",
                detail: "Table data is written to shared storage",
                series: 0,
              },
              {
                id: "suspend",
                label: "2. Suspend Warehouse A",
                detail: "Compute stops; persisted data is not deleted",
                series: 1,
              },
              {
                id: "query",
                label: "3. Query with Warehouse B",
                detail: "Another authorized warehouse can read the same table",
                series: 2,
              },
            ]}
            edges={[
              { from: "load", to: "suspend" },
              { from: "suspend", to: "query" },
            ]}
          />
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "Database storage in the key concepts guide",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/intro-key-concepts",
                },
                {
                  title: "Micro-partitions and data clustering",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions",
                },
              ]}
            />
          </Section>
        </Section>

        <Section heading="Layer B — Compute">
          <Text>
            A virtual warehouse is a cluster of compute resources used to execute
            SQL queries and process data.
          </Text>
          <Text>Consider two workloads:</Text>
          <BulletList
            items={[
              "An ETL pipeline transforms taxi trip data using Warehouse A.",
              "A BI dashboard queries the same taxi trip data using Warehouse B.",
            ]}
          />
          <Text>
            Both access the same underlying persisted table, but their warehouse
            compute resources are independent.
          </Text>
          <Text>
            This is one of Snowflake's defining architectural advantages: compute
            can scale independently from storage, and workloads can be isolated
            using separate warehouses. Official documentation describes warehouses
            as independent compute clusters.
          </Text>
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "Virtual warehouses",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/warehouses",
                },
                {
                  title: "Overview of warehouses",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/warehouses-overview",
                },
              ]}
            />
          </Section>
        </Section>

        <Section heading="Layer C — Cloud Services">
          <Text>
            This is Snowflake's coordination and control layer. It handles
            activities such as authentication, access control, metadata
            management, SQL parsing, and query optimization.
          </Text>
          <Text>Consider the query:</Text>
          <SqlBlock>{`SELECT COUNT(*)
FROM TAXI_TRIPS
WHERE TRIP_DISTANCE > 10;`}</SqlBlock>
          <Text>A simplified execution sequence is:</Text>
          <NumberedList
            items={[
              "Snowflake authenticates the user and checks permissions.",
              "Cloud services parse and optimize the query.",
              "Snowflake determines the execution strategy using metadata.",
              "The warehouse executes the necessary processing.",
              "Results are returned to the client.",
            ]}
          />
          <Text>
            There are optimizations and exceptions to this simplified flow,
            including result reuse and metadata-based operations. Those are
            covered in later lessons.
          </Text>
          <Section heading="Read more in the Snowflake docs">
            <LinkCards
              links={[
                {
                  title: "Cloud services in the key concepts guide",
                  site: "docs.snowflake.com",
                  href: "https://docs.snowflake.com/en/user-guide/intro-key-concepts",
                },
              ]}
            />
          </Section>
        </Section>
      </Section>

      <Section heading="Hybrid architecture" id="hybrid-architecture">
        <Text>
          This is an important certification concept. Snowflake combines
          characteristics of two traditional database architectures.
        </Text>
        <Table
          columns={["Architecture", "Characteristic"]}
          rows={[
            [
              "Shared-disk",
              "Compute nodes can access centrally persisted data",
            ],
            [
              "Shared-nothing",
              "Query processing is distributed across independent compute nodes",
            ],
            [
              "Snowflake hybrid",
              "Shared persisted data with massively parallel processing compute clusters",
            ],
          ]}
        />
        <RankedDiagram
          nodes={[
            {
              id: "wa",
              label: "Warehouse A",
              detail: "Independent MPP cluster — shared-nothing compute",
              series: 0,
            },
            {
              id: "wb",
              label: "Warehouse B",
              detail: "Independent MPP cluster — shared-nothing compute",
              series: 0,
            },
            {
              id: "st",
              label: "Shared persisted storage",
              detail: "Shared-disk characteristic: both clusters can access the same data",
              series: 1,
            },
          ]}
          edges={[
            { from: "wa", to: "st" },
            { from: "wb", to: "st" },
          ]}
        />
        <Text>
          Snowflake's official architecture documentation describes this hybrid
          approach. For someone familiar with Spark, a useful comparison is that
          Snowflake's warehouses perform distributed query execution, while
          Snowflake manages the underlying cluster infrastructure and storage
          organization.
        </Text>
        <Text>
          A Snowflake warehouse is not simply a user-managed Spark cluster.
          Snowflake's SQL execution engine, optimization, and infrastructure
          management are different.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Hybrid architecture in the key concepts guide",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/intro-key-concepts",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Knowledge to retain" id="knowledge-to-retain">
        <Text>
          These distinctions are more important than memorizing a diagram.
        </Text>
        <Table
          columns={["Statement", "Correct?"]}
          rows={[
            ["A virtual warehouse stores the database permanently.", "No"],
            ["Two warehouses can query the same Snowflake table.", "Yes"],
            ["Suspending a warehouse deletes the table data.", "No"],
            ["Snowflake separates storage and compute.", "Yes"],
            [
              "Cloud services manage authentication and query optimization.",
              "Yes",
            ],
            ["All Snowflake queries must scan every micro-partition.", "No"],
          ]}
        />
      </Section>

      <Section
        heading="Hands-on lab — Verify storage and compute separation"
        id="hands-on-lab"
      >
        <Text>
          Run these commands in a Snowsight SQL worksheet. Your active role needs
          permission to create the objects.
        </Text>
        <Steps
          steps={[
            {
              title: "Create a warehouse and database",
              detail: (
                <SqlBlock>{`CREATE WAREHOUSE IF NOT EXISTS CORE_LEARN_WH
  WAREHOUSE_SIZE = 'XSMALL'
  AUTO_SUSPEND = 60
  AUTO_RESUME = TRUE
  INITIALLY_SUSPENDED = TRUE;

CREATE DATABASE IF NOT EXISTS CORE_LEARN_DB;

CREATE SCHEMA IF NOT EXISTS CORE_LEARN_DB.LAB;

USE WAREHOUSE CORE_LEARN_WH;
USE SCHEMA CORE_LEARN_DB.LAB;`}</SqlBlock>
              ),
            },
            {
              title: "Create and populate a table",
              detail: (
                <SqlBlock>{`CREATE OR REPLACE TABLE ARCH_TEST (
    ID INTEGER,
    DESCRIPTION VARCHAR
);

INSERT INTO ARCH_TEST VALUES
    (1, 'Snowflake Storage'),
    (2, 'Snowflake Compute'),
    (3, 'Cloud Services');

SELECT * FROM ARCH_TEST;`}</SqlBlock>
              ),
            },
            {
              title: "Suspend compute",
              detail: (
                <>
                  <SqlBlock>{`ALTER WAREHOUSE CORE_LEARN_WH SUSPEND;

SHOW WAREHOUSES LIKE 'CORE_LEARN_WH';`}</SqlBlock>
                  <Text>
                    Notice that suspending the warehouse does not drop the
                    database or table.
                  </Text>
                </>
              ),
            },
            {
              title: "Query the data again",
              detail: (
                <>
                  <SqlBlock>{`SELECT *
FROM CORE_LEARN_DB.LAB.ARCH_TEST;`}</SqlBlock>
                  <Text>
                    Because AUTO_RESUME = TRUE, Snowflake can automatically resume
                    the suspended warehouse when compute is required. The data is
                    still present because it is persisted independently of the
                    warehouse.
                  </Text>
                </>
              ),
            },
          ]}
        />
        <Callout lead="How to read the result">
          Identical queries can sometimes reuse persisted results, so a
          successful query alone does not prove that a warehouse resumed. Check
          the warehouse state or query history to verify what happened.
        </Callout>
        <Text>
          What you should have learned: a warehouse provides compute; a database
          contains logical data objects backed by persistent storage; and cloud
          services coordinate operations.
        </Text>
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
                title: "CREATE DATABASE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-database",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Lesson checkpoint" id="lesson-checkpoint">
        <Text>
          Before proceeding, make sure you can explain the following without
          consulting your notes:
        </Text>
        <BulletList
          items={[
            "Why does Snowflake separate storage and compute?",
            "What does a virtual warehouse actually contain?",
            "Why can two warehouses process the same table independently?",
            "Which architectural layer handles query optimization?",
            "What happens to stored data when a warehouse is suspended?",
          ]}
        />
      </Section>

      <Section heading="Official references" id="official-references">
        <Text>These are the primary references used for Lesson 1.1.</Text>
        <LinkCards
          numbered
          links={[
            {
              title: "Snowflake key concepts and architecture",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/intro-key-concepts",
            },
            {
              title: "Virtual warehouses",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/warehouses",
            },
            {
              title: "Micro-partitions and data clustering",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions",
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
              title: "CREATE DATABASE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-database",
            },
            {
              title: "CREATE SCHEMA",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-schema",
            },
            {
              title: "CREATE TABLE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-table",
            },
            {
              title: "SHOW WAREHOUSES",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/show-warehouses",
            },
            {
              title: "SnowPro Core Certification (COF-C03)",
              site: "learn.snowflake.com",
              href: "https://learn.snowflake.com/en/certifications/snowpro-core-c03/",
            },
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Next is Lesson 1.2, on columnar storage, partition metadata, pruning,
          clustering depth, and how Snowflake stores and modifies data, including
          SQL labs.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 1.2: Storage and Micro-partitions",
              site: "Course page",
              href: "02-lesson-1-2-storage-and-micro-partitions.html",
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
