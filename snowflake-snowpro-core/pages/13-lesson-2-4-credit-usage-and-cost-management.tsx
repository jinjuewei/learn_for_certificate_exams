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
const LESSON_23 =
  "11-lesson-2-3-warehouse-configuration.html";
const QUIZ_23 =
  "12-quiz-2-3-warehouse-configuration.html";
const QUIZ_24 =
  "14-quiz-2-4-credit-usage-and-cost-management.html";
const LESSON_31 =
  "15-lesson-3-1-stages.html";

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

export default function Lesson24() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 2.4: Credit Usage and Cost Management"
      summary="Module 2, Lesson 4. Intermediate, about 90–120 minutes including labs. Official total cost is compute plus storage plus data transfer. This lesson ties warehouse billing, the cloud-services adjustment, storage categories, egress rules, cost views, and cost controls into one exam-ready picture and completes Module 2."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "The official total-cost model", id: "overall" },
          { label: "Compute cost, revisited briefly", id: "compute" },
          { label: "Storage cost", id: "storage" },
          { label: "Temporary and transient tables", id: "temp-transient" },
          { label: "Clones and historical storage", id: "clones" },
          { label: "Data transfer cost", id: "transfer" },
          { label: "Exploring cost in Snowsight and SQL", id: "explore" },
          { label: "Cost controls", id: "controls" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 2 · Lesson 4 · Cost management">
        Lesson 1.3 covered warehouse credit rates and the 60-second minimum. Lesson
        1.4 covered cloud-services billing and the daily 10% adjustment. Lesson 2.3
        covered resource monitors. This lesson puts those pieces into the official
        overall cost model and adds storage, data transfer, and the views you use
        to inspect usage. Official documentation is the primary source. Do not treat
        list prices in any example as current; always check the Snowflake Pricing
        Guide.
      </Callout>

      <Section heading="The official total-cost model" id="overall">
        <Text>
          Official overall-cost documentation states that the total cost of using
          Snowflake is the aggregate of the cost of using data transfer, storage, and
          compute resources. Architecture separates the cost of a task into one of
          those three usage types.
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "total",
              label: "Official total cost",
              detail: "The aggregate of three usage types",
              series: 0,
            },
            {
              id: "compute",
              label: "Compute",
              detail: "Warehouse, serverless, and cloud services credits",
              series: 1,
            },
            {
              id: "storage",
              label: "Storage",
              detail: "Tables, staged files, Time Travel, Fail-safe, and clone divergence",
              series: 1,
            },
            {
              id: "xfer",
              label: "Data transfer",
              detail: "When data leaves the region or cloud",
              series: 2,
            },
          ]}
          edges={[
            { from: "compute", to: "total" },
            { from: "storage", to: "total" },
            { from: "xfer", to: "total" },
          ]}
        />
        <Table
          columns={["Usage type", "How official documentation describes it"]}
          rows={[
            [
              "Compute",
              "Consumes Snowflake credits. Billed cost is consumed credits multiplied by the price of a credit",
            ],
            [
              "Storage",
              "A monthly cost based on a flat rate per terabyte (TB). The rate depends on account type, Capacity or On Demand, and region, US or EU",
            ],
            [
              "Data transfer",
              "Snowflake does not charge data ingress fees, but does charge for data egress when data leaves a region or cloud platform",
            ],
          ]}
        />
        <Text>
          Specific features such as Snowflake Cortex and Snowpark Container Services
          can incur costs in unique ways and are called out on their own official
          pages. This lesson stays with the three foundational cost categories that
          the SnowPro Core exam expects you to explain.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Understanding overall cost",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/cost-understanding-overall",
              },
              {
                title: "Exploring overall cost",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/cost-exploring-overall",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Compute cost, revisited briefly" id="compute">
        <Text>
          Official documentation lists three types of compute that consume credits:
        </Text>
        <BulletList
          items={[
            "Virtual warehouse compute: user-managed warehouses consume credits when loading data, executing queries, and performing other DML. Billing is per second, with a 60-second minimum each time the warehouse starts.",
            "Serverless compute: features such as Search Optimization and Snowpipe use Snowflake-managed compute that Snowflake resizes and scales automatically.",
            "Cloud services compute: the cloud services layer consumes credits for behind-the-scenes tasks such as authentication, metadata management, and access control. Usage of cloud services is charged only if the daily consumption of cloud services resources exceeds 10% of the daily warehouse usage.",
          ]}
        />
        <Text>
          The 10% figure is a daily comparison in UTC, and it is an adjustment, not a
          free cloud-services allotment that you can bank. Lesson 1.4 worked a full
          example. Remember also, from Lesson 2.3, that resource monitor quotas count
          all cloud-services credits that support assigned warehouses, including
          consumption that is never billed after the adjustment.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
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
            ]}
          />
        </Section>
      </Section>

      <Section heading="Storage cost" id="storage">
        <Text>
          Official storage-cost documentation states that storage cost represents the
          cost of:
        </Text>
        <BulletList
          items={[
            "Files staged for bulk data loading or unloading, stored compressed or uncompressed.",
            "Database tables, including historical data for Time Travel.",
            "Fail-safe for database tables.",
            "Clones of database tables that reference data deleted in the table that owns the clones.",
          ]}
        />
        <RankedDiagram
          nodes={[
            {
              id: "store",
              label: "Storage bill",
              detail: "Average on-disk usage, billed monthly",
              series: 0,
            },
            {
              id: "stage",
              label: "Staged files",
              series: 1,
            },
            {
              id: "tt",
              label: "Time Travel history",
              series: 1,
            },
            {
              id: "fs",
              label: "Fail-safe",
              series: 1,
            },
            {
              id: "clone",
              label: "Diverged clone data",
              series: 2,
            },
          ]}
          edges={[
            { from: "stage", to: "store" },
            { from: "tt", to: "store" },
            { from: "fs", to: "store" },
            { from: "clone", to: "store" },
          ]}
        />
        <Text>
          Storage is calculated monthly based on the average number of on-disk bytes
          stored each day in the account, at a flat rate per TB. Snowflake automatically
          compresses all data stored in tables and uses the compressed file size to
          calculate the total storage used for an account.
        </Text>
        <Text>
          Time Travel and Fail-safe fees are calculated for each 24-hour period, that
          is, one day, from the time the data changed. Official documentation notes
          that Snowflake minimizes historical storage by maintaining only the
          information required to restore the individual table rows that were updated
          or deleted. Storage usage is calculated as a percentage of the table that
          changed. Full copies of tables are maintained only when tables are dropped or
          truncated.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Understanding storage cost",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/cost-understanding-data-storage",
              },
              {
                title: "Storage costs for Time Travel and Fail-safe",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-cdp-storage-costs",
              },
              {
                title: "Exploring storage cost",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/cost-exploring-data-storage",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Temporary and transient tables" id="temp-transient">
        <Text>
          Temporary and transient tables help manage Time Travel and Fail-safe storage
          cost. Official documentation compares table types as follows.
        </Text>
        <Table
          columns={[
            "Table type",
            "Time Travel (days)",
            "Fail-safe (days)",
            "Min, max historical data (days)",
          ]}
          rows={[
            [
              "Permanent, Standard Edition",
              "0 or 1",
              "7",
              "7, 8",
            ],
            [
              "Permanent, Enterprise Edition",
              "0 to 90",
              "7",
              "7, 97",
            ],
            ["Transient", "0 or 1", "0", "0, 1"],
            ["Temporary", "0 or 1", "0", "0, 1"],
          ]}
        />
        <BulletList
          items={[
            "Temporary and transient tables still contribute to storage charges while they exist.",
            "Temporary tables exist only for the lifetime of the session that created them. When the session ends, their data is purged and unrecoverable, and they are not accessible from other sessions.",
            "Transient tables exist until they are explicitly dropped and are available to users with appropriate privileges.",
            "Transient and temporary tables have no Fail-safe period, and official documentation states they can, at most, incur one day's worth of storage cost for historical data.",
          ]}
        />
        <Text>
          Official guidance is to keep long-lived tables such as fact tables permanent
          so they are fully protected by Fail-safe, and to consider transient tables
          for short-lived work tables, for example ETL tables that live less than a
          day, to avoid Fail-safe cost. Use transient tables only for data you can
          replicate or reproduce independently from Snowflake. The default table type
          is permanent; you must specify temporary or transient at creation time.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Temporary and transient tables",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/tables-temp-transient",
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

      <Section heading="Clones and historical storage" id="clones">
        <Text>
          Zero-copy cloning creates a snapshot of a table, except hybrid tables, or of
          a schema or database, that initially shares the underlying storage. Official
          documentation describes this as useful for instant backups that do not incur
          additional costs until changes are made to the cloned object.
        </Text>
        <Text>
          After a clone is created, rows can be added, deleted, or updated in the clone
          independently from the original. Each change to the clone results in new
          micro-partitions owned exclusively by the clone and protected through
          Continuous Data Protection. Clones can themselves be cloned, which creates a
          hierarchy of objects with a mix of shared and independent storage. That is why
          storage accounting for clones is more complex than for a single table.
        </Text>
        <Text>
          Lesson 1.2 introduced Time Travel, Fail-safe, and cloning. This lesson adds
          the cost consequences: cloned storage is free only while it remains shared,
          and dropped or truncated tables can retain a full historical copy for the
          remaining Time Travel and Fail-safe window.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Understanding storage cost",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/cost-understanding-data-storage",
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

      <Section heading="Data transfer cost" id="transfer">
        <Text>
          Data transfer is the process of moving data into, ingress, and out of, egress,
          Snowflake. Official documentation is unambiguous on Snowflake's own fees:
        </Text>
        <BulletList
          items={[
            "Snowflake does not charge data ingress fees to bring data into your account.",
            "Snowflake charges a per-byte fee for data egress when users transfer data from a Snowflake account into a different region on the same cloud platform, or into a completely different cloud platform.",
            "Data transfers within the same region are free.",
            "The per-byte rate depends on where the Snowflake account is hosted. See the Snowflake Pricing Guide for current rates.",
          ]}
        />
        <Callout tone="warning" lead="A cloud provider may still charge you to leave its network">
          Official documentation also notes that a cloud storage provider might charge
          a data egress fee for transferring data from the provider to your Snowflake
          account. Snowflake's own ingress is still free, but the source bucket can have
          its own bill. Check with the provider.
        </Callout>
        <Text>
          Features that transfer data to a different region or cloud incur Snowflake
          data transfer costs. Official examples include unloading data with COPY INTO
          to cloud storage in another region or cloud, replicating data to a Snowflake
          account in another region or cloud, external network access, copying files to
          an external stage in another region or cloud, external functions, and
          Cross-Cloud Auto-Fulfillment.
        </Text>
        <Text>
          Official documentation also states that Snowflake does not apply data egress
          charges when a Snowflake client or driver retrieves query results across
          regions within the same cloud platform or across different cloud platforms.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Understanding data transfer cost",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/cost-understanding-data-transfer",
              },
              {
                title: "Exploring data transfer cost",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/cost-exploring-data-transfer",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Exploring cost in Snowsight and SQL" id="explore">
        <Text>
          Snowsight includes cost-management views under Admin, Cost Management. You
          can also query official usage views. ACCOUNT_USAGE covers one account.
          ORGANIZATION_USAGE covers accounts in the organization and is the home of
          USAGE_IN_CURRENCY_DAILY, which reports daily usage cost in currency. That
          view is not an ACCOUNT_USAGE view.
        </Text>
        <Table
          columns={["View", "Typical use"]}
          rows={[
            [
              "SNOWFLAKE.ACCOUNT_USAGE.METERING_DAILY_HISTORY",
              "Daily credit usage, including cloud-services usage and the cloud-services rebate, or adjustment, for the account",
            ],
            [
              "SNOWFLAKE.ACCOUNT_USAGE.WAREHOUSE_METERING_HISTORY",
              "Credit usage by warehouse over time",
            ],
            [
              "SNOWFLAKE.ACCOUNT_USAGE.DATABASE_STORAGE_USAGE_HISTORY",
              "Average daily database storage, including Time Travel and Fail-safe bytes",
            ],
            [
              "SNOWFLAKE.ACCOUNT_USAGE.STAGE_STORAGE_USAGE_HISTORY",
              "Stage storage over time",
            ],
            [
              "SNOWFLAKE.ACCOUNT_USAGE.TABLE_STORAGE_METRICS",
              "Table-level active, Time Travel, and Fail-safe storage",
            ],
            [
              "SNOWFLAKE.ACCOUNT_USAGE.DATA_TRANSFER_HISTORY",
              "Data transferred out of the account, including source and target cloud and region",
            ],
            [
              "SNOWFLAKE.ORGANIZATION_USAGE.USAGE_IN_CURRENCY_DAILY",
              "Organization-level daily usage converted to currency",
            ],
          ]}
        />
        <Text>
          ACCOUNT_USAGE views are not instant. Each official view page documents its
          own latency. Access typically requires a role that has been granted IMPORTED
          PRIVILEGES on the SNOWFLAKE database, often starting from ACCOUNTADMIN. If a
          query in the labs fails, you may need that grant.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Account Usage",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/account-usage",
              },
              {
                title: "Organization Usage",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/organization-usage",
              },
              {
                title: "USAGE_IN_CURRENCY_DAILY view",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/organization-usage/usage_in_currency_daily",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Cost controls" id="controls">
        <Text>
          Official cost-control documentation and the earlier lessons in this module
          give you a practical toolkit. Use the right control for the right spend.
        </Text>
        <BulletList
          items={[
            "Warehouse settings from Lesson 1.3: right-size the warehouse, set Auto-suspend, and prefer Auto-resume so idle warehouses do not keep billing.",
            "Statement timeouts from Lesson 2.3: STATEMENT_TIMEOUT_IN_SECONDS and STATEMENT_QUEUED_TIMEOUT_IN_SECONDS limit runaway or queued work. The lowest non-zero statement timeout is enforced.",
            "Resource monitors from Lesson 2.3: set credit quotas and suspend or notify when warehouse and supporting cloud-services usage reaches a threshold. They do not control serverless or AI-service spend, and they ignore the 10% cloud-services billing adjustment.",
            "Budgets: official resource-monitor documentation directs you to budgets to monitor credit consumption by serverless features and AI services.",
            "Table types: use temporary or transient tables for short-lived data you can reproduce, so you do not pay Fail-safe storage on ETL work tables.",
            "Data placement: unloading or replicating to another region or cloud incurs Snowflake egress. Same-region transfers are free.",
          ]}
        />
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Managing cost in Snowflake",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/cost-controlling",
              },
              {
                title: "Controlling cost",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/cost-controlling-controls",
              },
              {
                title: "Budgets overview",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/budgets",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Text>
          These queries read account-usage metadata. They require a role with access to
          the SNOWFLAKE database, typically a role that has been granted IMPORTED
          PRIVILEGES on that database. If a statement fails, switch to a role that has
          that access, or skip that lab and rely on the Snowsight Cost Management pages
          if you can open them.
        </Text>
        <Callout lead="Lab context">
          Use warehouse CORE_LEARN_WH. Table-level storage queries assume
          CORE_LEARN_DB.LAB.TAXI_LARGE exists from earlier lessons.
        </Callout>
        <Section heading="Lab 1 · Daily credit usage">
          <SqlBlock>
            {`USE WAREHOUSE CORE_LEARN_WH;

SELECT
  usage_date,
  service_type,
  credits_used_compute,
  credits_used_cloud_services,
  credits_adjustment_cloud_services,
  credits_used
FROM SNOWFLAKE.ACCOUNT_USAGE.METERING_DAILY_HISTORY
WHERE usage_date >= DATEADD('day', -14, CURRENT_DATE())
ORDER BY usage_date DESC, service_type;}`}
          </SqlBlock>
          <Text>
            credits_adjustment_cloud_services is the official daily cloud-services
            adjustment. Compare it with credits_used_cloud_services, as you did in
            Lesson 1.4. Remember that a resource monitor would still count the
            unadjusted cloud-services credits.
          </Text>
        </Section>
        <Section heading="Lab 2 · Warehouse and table storage">
          <SqlBlock>
            {`SELECT
  start_time,
  warehouse_name,
  credits_used,
  credits_used_compute,
  credits_used_cloud_services
FROM SNOWFLAKE.ACCOUNT_USAGE.WAREHOUSE_METERING_HISTORY
WHERE start_time >= DATEADD('day', -7, CURRENT_TIMESTAMP())
  AND warehouse_name = 'CORE_LEARN_WH'
ORDER BY start_time DESC;

SELECT
  table_catalog,
  table_schema,
  table_name,
  active_bytes,
  time_travel_bytes,
  failsafe_bytes,
  retained_for_clone_bytes
FROM SNOWFLAKE.ACCOUNT_USAGE.TABLE_STORAGE_METRICS
WHERE table_catalog = 'CORE_LEARN_DB'
  AND table_schema = 'LAB'
  AND table_name = 'TAXI_LARGE';}`}
          </SqlBlock>
        </Section>
        <Section heading="Lab 3 · Database, stage, and transfer history">
          <SqlBlock>
            {`SELECT
  usage_date,
  database_name,
  average_database_bytes,
  average_failsafe_bytes
FROM SNOWFLAKE.ACCOUNT_USAGE.DATABASE_STORAGE_USAGE_HISTORY
WHERE usage_date >= DATEADD('day', -14, CURRENT_DATE())
  AND database_name = 'CORE_LEARN_DB'
ORDER BY usage_date DESC;

SELECT *
FROM SNOWFLAKE.ACCOUNT_USAGE.STAGE_STORAGE_USAGE_HISTORY
WHERE usage_date >= DATEADD('day', -14, CURRENT_DATE())
ORDER BY usage_date DESC;

SELECT
  start_time,
  source_cloud,
  source_region,
  target_cloud,
  target_region,
  bytes_transferred,
  transfer_type
FROM SNOWFLAKE.ACCOUNT_USAGE.DATA_TRANSFER_HISTORY
WHERE start_time >= DATEADD('day', -30, CURRENT_TIMESTAMP())
ORDER BY start_time DESC;}`}
          </SqlBlock>
          <Text>
            Organization-level currency figures, if you have access to the organization
            account or ORGANIZATION_USAGE, come from
            SNOWFLAKE.ORGANIZATION_USAGE.USAGE_IN_CURRENCY_DAILY, not from ACCOUNT_USAGE.
          </Text>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "METERING_DAILY_HISTORY view",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/account-usage/metering_daily_history",
              },
              {
                title: "TABLE_STORAGE_METRICS view",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/account-usage/table_storage_metrics",
              },
              {
                title: "DATA_TRANSFER_HISTORY view",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/account-usage/data_transfer_history",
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
              "What makes up Snowflake cost?",
              "Compute plus storage plus data transfer",
            ],
            [
              "How is storage billed?",
              "Average daily on-disk bytes, billed monthly at a flat rate per TB, using compressed table size",
            ],
            [
              "Loading data into Snowflake",
              "Snowflake does not charge ingress. The cloud provider that hosts the source files might still charge egress",
            ],
            [
              "Unloading or replicating to another region or cloud",
              "Snowflake charges data egress. Transfers within the same region are free",
            ],
            [
              "A client fetches query results from another region",
              "Official documentation states that Snowflake does not apply data egress charges for clients or drivers retrieving query results",
            ],
            [
              "Temporary or transient versus permanent",
              "No Fail-safe, Time Travel of 0 or 1 day, and at most one day of historical storage cost",
            ],
            [
              "A clone looks free, then storage grows",
              "Clones share micro-partitions until data changes; new micro-partitions belong to the clone",
            ],
            [
              "USAGE_IN_CURRENCY_DAILY is missing in ACCOUNT_USAGE",
              "That view lives in ORGANIZATION_USAGE",
            ],
          ]}
        />
        <Section heading="Additional traps">
          <NumberedList
            items={[
              "Cloud-services billing uses the daily 10% adjustment. Resource monitors do not.",
              "Resource monitors do not control serverless or AI-service spend; official documentation points to budgets for that.",
              "Staged files, Time Travel, and Fail-safe are all part of storage cost, not compute.",
              "Do not quote credit or storage list prices from memory. Official pages send you to the current Snowflake Pricing Guide.",
              "ACCOUNT_USAGE queries need a warehouse and appropriate privileges, and the views have documented latency.",
            ]}
          />
        </Section>
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          numbered
          links={[
            {
              title: "Understanding overall cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-understanding-overall",
            },
            {
              title: "Understanding compute cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-understanding-compute",
            },
            {
              title: "Understanding storage cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-understanding-data-storage",
            },
            {
              title: "Understanding data transfer cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-understanding-data-transfer",
            },
            {
              title: "Exploring overall cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-exploring-overall",
            },
            {
              title: "Exploring compute cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-exploring-compute",
            },
            {
              title: "Exploring storage cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-exploring-data-storage",
            },
            {
              title: "Exploring data transfer cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-exploring-data-transfer",
            },
            {
              title: "Managing cost in Snowflake",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-controlling",
            },
            {
              title: "Controlling cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-controlling-controls",
            },
            {
              title: "Budgets overview",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/budgets",
            },
            {
              title: "Temporary and transient tables",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/tables-temp-transient",
            },
            {
              title: "Storage costs for Time Travel and Fail-safe",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-cdp-storage-costs",
            },
            {
              title: "Cloning considerations",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/object-clone",
            },
            {
              title: "Account Usage",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage",
            },
            {
              title: "Organization Usage",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/organization-usage",
            },
            {
              title: "METERING_DAILY_HISTORY view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/metering_daily_history",
            },
            {
              title: "WAREHOUSE_METERING_HISTORY view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/warehouse_metering_history",
            },
            {
              title: "DATABASE_STORAGE_USAGE_HISTORY view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/database_storage_usage_history",
            },
            {
              title: "STAGE_STORAGE_USAGE_HISTORY view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/stage_storage_usage_history",
            },
            {
              title: "TABLE_STORAGE_METRICS view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/table_storage_metrics",
            },
            {
              title: "DATA_TRANSFER_HISTORY view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/data_transfer_history",
            },
            {
              title: "USAGE_IN_CURRENCY_DAILY view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/organization-usage/usage_in_currency_daily",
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
            "State that official total cost is compute plus storage plus data transfer.",
            "Name the three compute types and recall the daily 10% cloud-services billing adjustment from Lesson 1.4.",
            "Describe storage billing as average daily on-disk bytes at a monthly flat rate per TB, using compressed table size.",
            "List what storage includes: staged files, tables, Time Travel, Fail-safe, and clone-related retained bytes.",
            "Compare permanent, temporary, and transient tables for Time Travel, Fail-safe, and historical storage cost.",
            "Explain when clones incur additional storage.",
            "State that Snowflake does not charge ingress, charges egress to another region or cloud, and that same-region transfers are free.",
            "Distinguish ACCOUNT_USAGE from ORGANIZATION_USAGE, including USAGE_IN_CURRENCY_DAILY.",
            "Choose the right control: warehouse settings, timeouts, resource monitors, or budgets.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          This lesson completes Module 2. Recommended next step: take the Lesson 2.4
          quiz, then continue to Module 3, starting with Lesson 3.1 on stages.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 2.4 quiz: Credit Usage and Cost Management",
              site: "Course page",
              href: QUIZ_24,
            },
            {
              title: "Lesson 3.1: Stages",
              site: "Course page",
              href: LESSON_31,
            },
            {
              title: "Lesson 2.3 quiz: Warehouse Configuration",
              site: "Course page",
              href: QUIZ_23,
            },
            {
              title: "Lesson 2.3: Warehouse Configuration",
              site: "Course page",
              href: LESSON_23,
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
