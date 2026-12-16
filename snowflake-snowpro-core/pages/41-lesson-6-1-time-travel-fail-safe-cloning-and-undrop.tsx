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
const LESSON_54 =
  "39-lesson-5-4-performance-troubleshooting.html";
const QUIZ_54 =
  "40-quiz-5-4-performance-troubleshooting.html";
const QUIZ_61 =
  "42-quiz-6-1-time-travel-fail-safe-cloning-and-undrop.html";
const LESSON_62 =
  "43-lesson-6-2-network-policies-and-authentication.html";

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

export default function Lesson61() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 6.1: Time Travel, Fail-safe, Cloning, and UNDROP"
      summary="Module 6, Lesson 1. Intermediate, about 90–120 minutes including labs. A deeper look at retention periods, AT and BEFORE queries, zero-copy clones, restoring dropped objects, and the 7-day Fail-safe window."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "What Time Travel can do", id: "what" },
          { label: "Retention periods and editions", id: "retention" },
          { label: "Querying and cloning historical data", id: "query-clone" },
          { label: "Dropping, SHOW HISTORY, and UNDROP", id: "undrop" },
          { label: "Fail-safe and storage costs", id: "failsafe" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 6 · Lesson 1 · Time Travel, Fail-safe, cloning, and UNDROP">
        You first met Time Travel and Fail-safe in Lesson 1.2. This lesson goes
        deeper: retention by edition and table type, AT and BEFORE syntax, zero-copy
        clones, restoring dropped objects, and what Fail-safe is not. Roles,
        network policies, masking, and data sharing come later in Module 6. Official
        documentation is the primary source.
      </Callout>

      <Section heading="What Time Travel can do" id="what">
        <Text>
          Snowflake Time Travel lets you access historical data that has been changed
          or deleted, within a defined retention period. Official documentation lists
          three actions you can perform in that window: query data in the past that
          has since been updated or deleted; create clones of entire tables, schemas,
          and databases at or before specific points in the past; and restore tables,
          schemas, databases, and some other kinds of objects that have been dropped.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "now",
              label: "Current table",
              series: 0,
            },
            {
              id: "tt",
              label: "Time Travel window",
              detail: "SELECT, CREATE ... CLONE, and UNDROP only in this period",
              series: 1,
            },
            {
              id: "fs",
              label: "Fail-safe (7 days)",
              detail: "Snowflake Support only; not queryable and not UNDROP",
              series: 2,
            },
          ]}
          edges={[
            { from: "now", to: "tt", label: "AT or BEFORE" },
            { from: "tt", to: "fs", label: "retention ends" },
          ]}
        />
        <Text>
          After the retention period elapses, the data is moved into Snowflake
          Fail-safe and those Time Travel actions can no longer be performed. Official
          documentation also notes that a long-running Time Travel query delays moving
          any data and objects (tables, schemas, and databases) in the account into
          Fail-safe until the query completes.
        </Text>
        <Text>
          The official SQL extensions are the AT | BEFORE clause, used in SELECT and
          in CREATE ... CLONE immediately after the object name, and UNDROP for tables,
          schemas, databases, and some other object types. AT | BEFORE accepts
          TIMESTAMP, OFFSET (a time difference in seconds from the present), or
          STATEMENT (a query ID).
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
                title: "AT | BEFORE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/constructs/at-before",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Retention periods and editions" id="retention">
        <Text>
          The standard retention period is 1 day (24 hours) and is automatically
          enabled for all Snowflake accounts. A retention period of 0 days effectively
          deactivates Time Travel for that object. Official documentation states that
          Time Travel cannot be deactivated for an account as a whole, but an
          ACCOUNTADMIN can set the account default to 0, and that default can be
          overridden on a database, schema, or table.
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "std",
              label: "Standard Edition",
              detail: "Time Travel 0 or 1 day",
              series: 0,
            },
            {
              id: "ent",
              label: "Enterprise permanent objects",
              detail: "Time Travel 0 to 90 days",
              series: 1,
            },
            {
              id: "tmp",
              label: "Temporary and transient",
              detail: "Time Travel 0 or 1 day; no Fail-safe",
              series: 2,
            },
            {
              id: "fs",
              label: "Fail-safe 7 days",
              detail: "Permanent tables only, after Time Travel ends",
              series: 2,
            },
          ]}
          edges={[
            { from: "std", to: "fs" },
            { from: "ent", to: "fs" },
            {
              from: "tmp",
              to: "fs",
              label: "none",
              dashed: true,
            },
          ]}
        />
        <Table
          columns={["Edition and object type", "Allowed DATA_RETENTION_TIME_IN_DAYS"]}
          rows={[
            [
              "Standard Edition, any table, schema, or database",
              "0 or 1 (unset returns to the default of 1 day)",
            ],
            [
              "Enterprise Edition or higher, permanent databases, schemas, and tables",
              "0 up to 90 days",
            ],
            [
              "Enterprise Edition or higher, transient databases, schemas, and tables, and temporary tables",
              "0 or 1",
            ],
          ]}
        />
        <Text>
          ACCOUNTADMIN can also set MIN_DATA_RETENTION_TIME_IN_DAYS at the account
          level. That parameter does not replace DATA_RETENTION_TIME_IN_DAYS, but the
          effective retention for an object is MAX(DATA_RETENTION_TIME_IN_DAYS,
          MIN_DATA_RETENTION_TIME_IN_DAYS). If you set an object to 0 while the account
          minimum is greater than 0, the higher value takes precedence.
        </Text>
        <Text>
          Retention starts when a piece of data is changed or dropped, not when the
          object was created. Official documentation writes this as: end of Time Travel
          equals the time of the change plus the data retention period. Check
          retention_time in SHOW TABLES, SHOW SCHEMAS, or SHOW DATABASES. Use the
          HISTORY clause to include dropped objects.
        </Text>
        <Text>
          Changing retention has official side effects. Increasing the period causes
          data currently in Time Travel to be kept longer; it does not pull back data
          that has already moved into Fail-safe. Decreasing the period can move data
          that is now outside the new window into Fail-safe. That move is performed by
          a background process, so the data can still be accessible through Time Travel
          until the process completes. Changing retention on a database or schema
          affects only active objects. Already-dropped children keep the retention they
          had when they were dropped, unless you undrop them and then alter them.
        </Text>
        <Callout tone="warning" lead="Dropped containers and child retention">
          Official documentation currently states that when a database or schema is
          dropped, explicitly different retention periods on child objects are not
          honored. The children are retained for the same period as the container. To
          honor a child’s own period, drop the child objects explicitly before you drop
          the database or schema.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Understanding and using Time Travel",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-time-travel",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Querying and cloning historical data" id="query-clone">
        <Text>
          Use AT or BEFORE on a SELECT to read a table as of a timestamp, an offset in
          seconds, or immediately before a completed statement. If the specified point
          falls outside the data retention period, official documentation says the query
          fails and returns an error. When you query historical data in a table or
          non-materialized view, the current table or view schema is used.
        </Text>
        <SqlBlock>
          {`SELECT * FROM my_table AT (OFFSET => -60 * 5);

SELECT * FROM my_table AT (TIMESTAMP => '2026-11-12 12:00:00 -0800'::TIMESTAMP_TZ);

SELECT * FROM my_table BEFORE (STATEMENT => '8e5d0ca9-005e-44e6-b858-a8f5b37c5726');`}
        </SqlBlock>
        <Text>
          The same AT | BEFORE clause can be used with CREATE ... CLONE to create a
          logical duplicate of a table, schema, or database at a point in its history.
          If you omit a point in time, official documentation says the clone defaults to
          the state of the object as of now (CURRENT_TIMESTAMP). CREATE TABLE ... CLONE
          creates a new table with the same column definitions and the existing data
          from the source table, without actually copying the data. Storage is shared
          until data is modified. That is the official zero-copy clone.
        </Text>
        <SqlBlock>
          {`CREATE TABLE restored_table CLONE my_table
  AT (OFFSET => -3600);

CREATE SCHEMA restored_schema CLONE my_schema
  AT (OFFSET => -3600);

CREATE DATABASE restored_db CLONE my_db
  AT (TIMESTAMP => DATEADD(days, -4, CURRENT_TIMESTAMP)::TIMESTAMP_TZ)
  IGNORE TABLES WITH INSUFFICIENT DATA RETENTION;`}
        </SqlBlock>
        <Text>
          A database or schema clone fails if the specified Time Travel time is beyond
          the retention time of any current child, or if the specified time is at or
          before the point when the object was created. Official documentation provides
          IGNORE TABLES WITH INSUFFICIENT DATA RETENTION as a workaround for child
          tables that have already been purged from Time Travel. Official Time Travel
          limitations also include: external tables and internal (Snowflake) stages are
          not cloned; hybrid tables can be cloned for databases but not for schemas.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Cloning considerations",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/object-clone",
              },
              {
                title: "CREATE TABLE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-table",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Dropping, SHOW HISTORY, and UNDROP" id="undrop">
        <Text>
          When a table, schema, or database is dropped, it is not immediately removed.
          Official documentation states that it is retained for the object’s data
          retention period and can be restored during that window. Once the object has
          moved to Fail-safe, you cannot restore it yourself. Creating a new object with
          the same name does not restore the dropped one; it creates a new version. The
          original dropped version remains available until retention ends. UNDROP
          restores the object in place, to its most recent state before DROP, in the
          database and schema that contained it at the time of deletion.
        </Text>
        <Text>
          List dropped objects with SHOW TABLES HISTORY, SHOW SCHEMAS HISTORY, or SHOW
          DATABASES HISTORY. The output includes a DROPPED_ON column. After the object
          is purged, it no longer appears in that output. If an object with the same
          name already exists, UNDROP returns an error; rename the current object first.
          If several dropped tables share a name, official UNDROP TABLE documentation
          lets you specify a system-generated identifier with IDENTIFIER(). You cannot
          undrop a hybrid table.
        </Text>
        <SqlBlock>
          {`DROP TABLE my_table;

SHOW TABLES HISTORY LIKE 'MY_TABLE';

-- If a new table now uses the same name, rename it first:
-- ALTER TABLE my_table RENAME TO my_table_current;

UNDROP TABLE my_table;`}
        </SqlBlock>
        <Text>
          To restore an object you need OWNERSHIP on it, plus CREATE privileges on the
          object type in the database or schema where it will be restored. Official
          documentation also lists UNDROP for related objects such as schemas, databases,
          notebooks, Iceberg tables, dynamic tables, external volumes, tags, and
          accounts.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "UNDROP TABLE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/undrop-table",
              },
              {
                title: "UNDROP SCHEMA",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/undrop-schema",
              },
              {
                title: "UNDROP DATABASE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/undrop-database",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Fail-safe and storage costs" id="failsafe">
        <Text>
          Fail-safe is separate and distinct from Time Travel. Official documentation
          describes a non-configurable 7-day period during which historical data may be
          recoverable by Snowflake. That period starts immediately after the Time Travel
          retention period ends. Fail-safe is a data recovery service provided on a best-
          effort basis and is intended only for use when all other recovery options have
          been attempted. It is not provided as a means for accessing historical data
          after Time Travel has ended. It is for use only by Snowflake to recover data
          that may have been lost or damaged due to extreme operational failures.
          Recovery through Fail-safe may take from several hours to several days. To
          request it, open a case with Snowflake Support.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "src",
              label: "Source table data",
              series: 0,
            },
            {
              id: "clone",
              label: "Zero-copy clone",
              detail: "Shares storage until the data is modified",
              series: 1,
            },
            {
              id: "div",
              label: "Storage diverges after DML",
              detail: "New micro-partitions are written only for changed data",
              series: 2,
            },
          ]}
          edges={[
            { from: "src", to: "clone" },
            { from: "clone", to: "div" },
          ]}
        />
        <Text>
          Official storage-cost documentation explains how historical storage is billed.
          Fees are calculated for each 24-hour period from the time the data changed.
          Snowflake minimizes historical storage by maintaining only the information
          required to restore individual rows that were updated or deleted. Full copies
          of tables are maintained when tables are dropped or truncated. Transient tables
          can have a Time Travel retention period of 0 or 1 day, and official table-type
          documentation states that temporary and transient tables have no Fail-safe
          period. Permanent tables have Time Travel plus the 7-day Fail-safe window.
        </Text>
        <Table
          columns={["Table type", "Time Travel", "Fail-safe"]}
          rows={[
            [
              "Permanent",
              "Default 1 day; Standard Edition 0 or 1; Enterprise Edition 0 to 90",
              "7 days, non-configurable, after Time Travel ends",
            ],
            [
              "Transient",
              "0 or 1 day",
              "None",
            ],
            [
              "Temporary",
              "0 or 1 day, and the table is session-scoped",
              "None",
            ],
          ]}
        />
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Understanding and viewing Fail-safe",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-failsafe",
              },
              {
                title: "Storage costs for Time Travel and Fail-safe",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-cdp-storage-costs",
              },
              {
                title: "Working with Temporary and Transient Tables",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/tables-temp-transient",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Callout tone="info" lead="What you need">
          Use a schema you can write to. These labs create, drop, clone, and undrop a
          small table. Clean up when you finish. Do not set DATA_RETENTION_TIME_IN_DAYS
          to 0 on a shared or production object, and do not expect to practice Fail-safe;
          that path is only through Snowflake Support.
        </Callout>

        <Section heading="Lab 1 — Update a table and query it with AT OFFSET">
          <Text>
            Create a small table, change a row, then read the pre-change version with
            an offset. If you wait too long, use a fresh update and a smaller offset.
          </Text>
          <SqlBlock>
            {`CREATE OR REPLACE TABLE tt_lab (id INT, label STRING);

INSERT INTO tt_lab VALUES (1, 'before');

UPDATE tt_lab SET label = 'after' WHERE id = 1;

SELECT * FROM tt_lab;

SELECT * FROM tt_lab AT (OFFSET => -30);

SHOW TABLES LIKE 'TT_LAB';`}
          </SqlBlock>
        </Section>

        <Section heading="Lab 2 — Zero-copy clone, then UNDROP">
          <Text>
            Clone the table, drop the original, list it with HISTORY, restore it, and
            drop the clone when you are done. If UNDROP fails because the name is in
            use, you skipped a step; rename or drop the conflicting object first.
          </Text>
          <SqlBlock>
            {`CREATE TABLE tt_lab_clone CLONE tt_lab;

DROP TABLE tt_lab;

SHOW TABLES HISTORY LIKE 'TT_LAB';

UNDROP TABLE tt_lab;

SHOW TABLES LIKE 'TT_LAB%';

DROP TABLE IF EXISTS tt_lab_clone;
DROP TABLE IF EXISTS tt_lab;`}
          </SqlBlock>
        </Section>

        <Section heading="Lab 3 — Optional Time Travel clone syntax">
          <Text>
            Practice the official CREATE ... CLONE AT syntax. If the offset is beyond
            this object’s history, the statement fails, which is itself the official
            behavior to remember.
          </Text>
          <SqlBlock>
            {`-- Recreate a short history if you already dropped the lab table
CREATE OR REPLACE TABLE tt_lab (id INT, label STRING);
INSERT INTO tt_lab VALUES (1, 'v1');
UPDATE tt_lab SET label = 'v2' WHERE id = 1;

CREATE TABLE tt_lab_past CLONE tt_lab AT (OFFSET => -15);

SELECT * FROM tt_lab_past;

DROP TABLE IF EXISTS tt_lab_past;
DROP TABLE IF EXISTS tt_lab;`}
          </SqlBlock>
        </Section>
      </Section>

      <Section heading="Exam tips and traps" id="exam-tips">
        <BulletList
          items={[
            "Time Travel actions are SELECT, CREATE ... CLONE, and UNDROP. After retention ends, those actions are no longer available.",
            "Standard Edition is 0 or 1 day. Enterprise Edition can set permanent objects from 0 to 90 days. Temporary and transient tables remain 0 or 1 day and have no Fail-safe.",
            "A retention of 0 deactivates Time Travel for that object. The effective period is MAX(DATA_RETENTION_TIME_IN_DAYS, MIN_DATA_RETENTION_TIME_IN_DAYS).",
            "AT | BEFORE takes TIMESTAMP, OFFSET in seconds, or STATEMENT. A point outside retention returns an error, not an empty result.",
            "CREATE TABLE ... CLONE copies metadata and references existing data without copying it. Storage is shared until data is modified.",
            "UNDROP restores in place, in the original database and schema. A name conflict is an error; rename the current object first. Creating a new object with the same name is not an undrop.",
            "Fail-safe is a non-configurable 7-day window after Time Travel, for Snowflake Support only, on a best-effort basis. It is not a user query or UNDROP feature.",
            "You cannot undrop a hybrid table. External tables and internal stages are not cloned. Hybrid tables can be cloned for databases but not for schemas.",
            "When a database or schema is dropped, child objects follow the container’s retention, even if a child had a different explicit period.",
          ]}
        />
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          links={[
            {
              title: "Understanding and using Time Travel",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-time-travel",
            },
            {
              title: "AT | BEFORE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/constructs/at-before",
            },
            {
              title: "Understanding and viewing Fail-safe",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-failsafe",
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
              title: "UNDROP TABLE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/undrop-table",
            },
            {
              title: "UNDROP SCHEMA",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/undrop-schema",
            },
            {
              title: "UNDROP DATABASE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/undrop-database",
            },
            {
              title: "Working with Temporary and Transient Tables",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/tables-temp-transient",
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
            "List the official Time Travel actions and the AT | BEFORE parameters TIMESTAMP, OFFSET, and STATEMENT.",
            "Recall default 1-day retention, Standard Edition 0 or 1, Enterprise permanent 0 to 90, and temporary or transient 0 or 1.",
            "Explain MIN_DATA_RETENTION_TIME_IN_DAYS, what a retention of 0 does, and how increasing or decreasing retention affects data already in Time Travel.",
            "Create a zero-copy clone, including a historical clone, and recall when a database or schema clone fails.",
            "Use SHOW ... HISTORY and UNDROP, including name conflicts, original-schema restore, and the hybrid-table restriction.",
            "Contrast Fail-safe with Time Travel: 7 days, non-configurable, Snowflake Support only, not a user access path, and not available for temporary or transient tables.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 6.1 quiz, then continue with Lesson
          6.2 on network policies and authentication.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 6.1 quiz: Time Travel, Fail-safe, Cloning, and UNDROP",
              site: "Course page",
              href: QUIZ_61,
            },
            {
              title: "Lesson 6.2: Network Policies and Authentication",
              site: "Course page",
              href: LESSON_62,
            },
            {
              title: "Lesson 5.4 quiz: Performance Troubleshooting",
              site: "Course page",
              href: QUIZ_54,
            },
            {
              title: "Lesson 5.4: Performance Troubleshooting",
              site: "Course page",
              href: LESSON_54,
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
