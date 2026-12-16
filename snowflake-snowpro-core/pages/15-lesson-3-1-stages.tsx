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
const LESSON_24 =
  "13-lesson-2-4-credit-usage-and-cost-management.html";
const QUIZ_24 =
  "14-quiz-2-4-credit-usage-and-cost-management.html";
const QUIZ_31 =
  "16-quiz-3-1-stages.html";
const LESSON_32 =
  "17-lesson-3-2-file-formats-and-bulk-loading.html";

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

export default function Lesson31() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 3.1: Stages"
      summary="Module 3, Lesson 1. Intermediate, about 90–120 minutes including labs. Official stage types, internal versus external stages, PUT, GET, LIST, and REMOVE, stage privileges, and storage integrations. This lesson prepares you to load files with COPY INTO in Lesson 3.2."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "Where loading starts", id: "overview" },
          { label: "Internal versus external stages", id: "internal-external" },
          { label: "User, table, and named internal stages", id: "internal-types" },
          { label: "PUT, GET, LIST, and REMOVE", id: "put-get" },
          { label: "External stages and storage integrations", id: "external" },
          { label: "Stage privileges", id: "privileges" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 3 · Lesson 1 · Stages">
        Module 3 covers loading, unloading, and transformation. Official documentation
        treats the location of data files in cloud storage as a stage. You stage files
        first, then load them with COPY INTO, which Lesson 3.2 covers in depth, or with
        Snowpipe, which Lesson 3.3 covers. Official documentation is the primary source.
      </Callout>

      <Section heading="Where loading starts" id="overview">
        <Text>
          Official data-loading documentation states that Snowflake refers to the
          location of data files in cloud storage as a stage. The COPY INTO command
          used for both bulk and continuous loads, including Snowpipe, supports two
          kinds of locations:
        </Text>
        <BulletList
          items={[
            "External stages: cloud storage accounts managed by your business entity, such as Amazon S3, Google Cloud Storage, or Microsoft Azure.",
            "Internal stages: cloud storage contained in your Snowflake account.",
          ]}
        />
        <Text>
          Bulk loading with COPY INTO uses a user-provided virtual warehouse, which you
          size for the load. Continuous loading with Snowpipe uses Snowflake-managed
          serverless compute. Both start from files in a stage. Snowpipe Streaming is a
          separate official path that writes rows without staging files; it is previewed
          here only so you do not confuse it with staged Snowpipe loads.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Overview of data loading",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-overview",
              },
              {
                title: "Overview of data unloading",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-unload-overview",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Internal versus external stages" id="internal-external">
        <Table
          columns={["Question", "Internal stage", "External stage"]}
          rows={[
            [
              "Where do the files live?",
              "Cloud storage in your Snowflake account",
              "Your cloud storage account: Amazon S3, Google Cloud Storage, or Microsoft Azure",
            ],
            [
              "How do files get there?",
              "PUT from a local file system, or a Snowsight upload when that interface is used",
              "Tools provided by the cloud storage service. PUT does not support external stages",
            ],
            [
              "How do you get files back?",
              "GET copies files from an internal stage to a local file system",
              "Use the cloud provider tools, or other documented file operations. GET is for internal stages",
            ],
            [
              "Cross-cloud support",
              "The stage is already in the Snowflake account",
              "External storage on any of the three clouds is supported regardless of the cloud that hosts the Snowflake account",
            ],
          ]}
        />
        <Text>
          Official documentation warns that you cannot access data held in archival
          cloud storage classes that require restoration before retrieval. Examples
          include Amazon S3 Glacier Flexible Retrieval, Glacier Deep Archive, and
          Microsoft Azure Archive Storage.
        </Text>
        <Text>
          Loading from an external location in a different region or on a different
          cloud platform from the Snowflake account can incur data transfer charges.
          Lesson 2.4 covered the official rule: Snowflake does not charge ingress, but
          the source cloud provider might charge egress, and Snowflake charges egress
          when you later unload or move data to another region or cloud.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Overview of data loading",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-overview",
              },
              {
                title: "Understanding data transfer cost",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/cost-understanding-data-transfer",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="User, table, and named internal stages" id="internal-types">
        <Text>
          Snowflake maintains three internal stage types in your account.
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "root",
              label: "Stages",
              detail: "A location that holds files for loading or unloading",
              series: 0,
            },
            {
              id: "int",
              label: "Internal stages",
              detail: "Files live in cloud storage in your Snowflake account",
              series: 1,
            },
            {
              id: "ext",
              label: "External stage",
              detail: "Points at your S3, Azure, or GCS account; no PUT/GET",
              series: 1,
            },
            {
              id: "user",
              label: "User stage @~",
              detail: "One per user; can load into multiple tables; cannot be dropped",
              series: 2,
            },
            {
              id: "table",
              label: "Table stage @%table",
              detail: "Can load only into that table",
              series: 2,
            },
            {
              id: "named",
              label: "Named internal stage",
              detail: "A schema object you create, alter, and grant",
              series: 2,
            },
          ]}
          edges={[
            { from: "root", to: "int" },
            {
              from: "root",
              to: "ext",
              label: "different location",
              dashed: true,
            },
            { from: "int", to: "user" },
            { from: "int", to: "table" },
            { from: "int", to: "named" },
          ]}
        />
        <Table
          columns={["Stage type", "Syntax", "Official purpose and limits"]}
          rows={[
            [
              "User stage",
              "@~  or  @~/path",
              "Allocated to each user. Designed for files staged and managed by a single user, but those files can be loaded into multiple tables. User stages cannot be altered or dropped",
            ],
            [
              "Table stage",
              "@%table_name  or  @%table_name/path",
              "Available for each table. Designed for files staged and managed by one or more users but loaded into a single table only. Table stages cannot be altered or dropped",
            ],
            [
              "Named internal stage",
              "@stage_name  or  @db.schema.stage_name",
              "A database object you create in a schema with CREATE STAGE. Files can be staged and managed by one or more users and loaded into one or more tables. Privileges can be granted",
            ],
          ]}
        />
        <Text>
          Official documentation is especially precise about table stages. A table
          stage is not a separate database object; it is an implicit stage tied to the
          table itself. A table stage has no grantable privileges of its own. To stage
          files to a table stage, list the files, query them on the stage, or drop them,
          you must be the table owner, meaning you use a role with the OWNERSHIP
          privilege on the table.
        </Text>
        <Callout tone="warning" lead="Table stages and transformations">
          Official COPY documentation also limits table stages during a load: you cannot
          transform data in a COPY INTO statement that loads from a table stage, and a
          table stage does not support setting a file format the way a named stage can.
          If you need those capabilities, use a named stage.
        </Callout>
        <Text>
          Named stages are the most flexible internal option because they are first-class
          objects. You can attach a file format, grant READ and WRITE to roles, and load
          the same files into more than one table. User stages are convenient for personal
          work, but they cannot be altered or dropped, and they are not a shared object
          for a team.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Creating an internal stage",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-local-file-system-create-stage",
              },
              {
                title: "CREATE STAGE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-stage",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="PUT, GET, LIST, and REMOVE" id="put-get">
        <Text>
          Official documentation states that you upload files to any of the internal
          stage types from your local file system using the PUT command. PUT does not
          support external stages. GET downloads files from an internal stage to a local
          directory.
        </Text>
        <Text>
          PUT and GET run from a client that has access to a local file system, such as
          SnowSQL, Snowflake CLI, or a supported driver. A Snowsight worksheet may not
          be able to see your laptop's files in the same way. Official documentation also
          describes staging files with Snowsight. If PUT fails in a browser worksheet,
          that is expected; use a client or the Snowsight staging interface instead.
        </Text>
        <BulletList
          items={[
            "PUT uploads a local file to an internal stage. Official defaults include AUTO_COMPRESS = TRUE, which gzip-compresses files during the upload unless you change it.",
            "GET downloads files from an internal stage to a local path.",
            "LIST, also called LS, lists files in an internal or external stage.",
            "REMOVE, also called RM, deletes files from a stage after you no longer need them. Staged files incur storage cost, as Lesson 2.4 explained.",
          ]}
        />
        <Text>
          You can also query staged files directly with a SELECT from the stage, for
          example SELECT $1, $2 FROM @my_stage, which is useful for inspecting a file
          before you load it. Lesson 3.2 uses that idea with file formats and COPY.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "PUT",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/put",
              },
              {
                title: "GET",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/get",
              },
              {
                title: "LIST",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/list",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="External stages and storage integrations" id="external">
        <Text>
          A named external stage is a database object in a schema. Official documentation
          describes it as storing the URL to files in cloud storage, the settings used to
          access that account, and convenience settings such as file-format options. You
          create it with CREATE STAGE and a URL such as s3://, gcs://, or azure://.
        </Text>
        <Text>
          You can also reference an external location directly in a COPY INTO statement,
          but a named stage is easier to grant and reuse. Official best practice is to
          use a storage integration rather than embedding cloud credentials in the stage
          definition. A storage integration is an account-level object that stores a
          trust relationship with the cloud provider. Creating one typically requires a
          highly privileged role such as ACCOUNTADMIN, after which you can grant USAGE
          on the integration to a role that creates stages.
        </Text>
        <Text>
          This course will not invent bucket policies or cloud IAM steps. When you need
          them, follow the official configuration page for your cloud, linked below, and
          keep secrets out of worksheets.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Creating an S3 stage",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-s3-create-stage",
              },
              {
                title: "Option 1: Configuring a storage integration for Amazon S3",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-s3-config-storage-integration",
              },
              {
                title: "CREATE STORAGE INTEGRATION",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-storage-integration",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Stage privileges" id="privileges">
        <Text>
          Named stages are securable objects, so they follow the same container rules
          you learned in Lesson 2.2: a role also needs USAGE on the database and schema
          that contain the stage. Official privilege documentation then distinguishes
          internal and external stages.
        </Text>
        <Table
          columns={["Stage kind", "Privilege you grant", "Typical use"]}
          rows={[
            [
              "Named internal stage",
              "READ",
              "List files, query staged files, and load from the stage with COPY INTO",
            ],
            [
              "Named internal stage",
              "WRITE",
              "PUT files, or otherwise write and remove files, on the stage",
            ],
            [
              "Named external stage",
              "USAGE",
              "Official documentation grants USAGE on an external stage; that privilege includes the ability to read and write files on the stage",
            ],
          ]}
        />
        <Text>
          Creating a named stage requires the CREATE STAGE privilege on the schema. User
          stages are personal and are not granted to other users. Table stages have no
          grantable privileges; OWNERSHIP on the table is required.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Access control privileges",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-access-control-privileges",
              },
              {
                title: "CREATE STAGE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-stage",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Text>
          These labs stay inside your Snowflake account. They do not require an external
          cloud bucket or a storage integration. PUT may fail in a browser worksheet
          because the client cannot see a local file path; if that happens, use SnowSQL,
          Snowflake CLI, or the Snowsight staging interface, or skip the upload and still
          run the SHOW, CREATE, and LIST statements.
        </Text>
        <Callout lead="Lab context">
          Use warehouse CORE_LEARN_WH, database CORE_LEARN_DB, and schema LAB. Drop the
          named stage at the end if you created it only for practice.
        </Callout>
        <Section heading="Lab 1 · Inspect implicit stages">
          <SqlBlock>
            {`USE WAREHOUSE CORE_LEARN_WH;
USE DATABASE CORE_LEARN_DB;
USE SCHEMA LAB;

-- Your user stage. This should succeed even if the stage is empty.
LIST @~;

-- The table stage for TAXI_LARGE. Requires OWNERSHIP on the table.
LIST @%TAXI_LARGE;}`}
          </SqlBlock>
          <Text>
            If LIST @%TAXI_LARGE fails, you are probably not using a role that owns the
            table. That is itself an exam-relevant result.
          </Text>
        </Section>
        <Section heading="Lab 2 · Create a named internal stage">
          <SqlBlock>
            {`CREATE STAGE IF NOT EXISTS core_learn_stage
  COMMENT = 'Internal named stage for SnowPro Core labs';

SHOW STAGES LIKE 'CORE_LEARN_STAGE';
DESC STAGE core_learn_stage;

LIST @core_learn_stage;}`}
          </SqlBlock>
        </Section>
        <Section heading="Lab 3 · Optional PUT, then list and remove">
          <Text>
            Run PUT from a client that can see a local file, or upload a small file to
            the stage with Snowsight. Replace the local path with a real file on your
            machine. The COPY INTO load is saved for Lesson 3.2.
          </Text>
          <SqlBlock>
            {`-- Run from SnowSQL, Snowflake CLI, or another client with local filesystem access.
-- PUT file:///tmp/core_learn_sample.csv @core_learn_stage AUTO_COMPRESS=TRUE;

LIST @core_learn_stage;

-- After you have inspected the files, you can remove them so they do not keep incurring storage cost.
-- REMOVE @core_learn_stage/core_learn_sample.csv.gz;

-- DROP STAGE IF EXISTS core_learn_stage;`}
          </SqlBlock>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Staging files from a local file system",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-local-file-system-stage",
              },
              {
                title: "REMOVE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/remove",
              },
              {
                title: "DESCRIBE STAGE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/desc-stage",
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
              "PUT into an external S3 stage",
              "PUT does not support external stages. Use cloud-provider tools to place files, then COPY or Snowpipe",
            ],
            [
              "A colleague cannot LIST or PUT to a table stage",
              "Table stages have no grantable privileges. OWNERSHIP on the table is required",
            ],
            [
              "Files on a user stage should be shared with a team",
              "User stages are personal and cannot be altered or dropped. Use a named stage instead",
            ],
            [
              "Internal versus external privileges",
              "Grant READ and WRITE on an internal named stage. Grant USAGE on an external named stage",
            ],
            [
              "COPY from a table stage with a column expression",
              "Transformations during COPY are not supported from a table stage. Use a named stage",
            ],
            [
              "Loading from Glacier or Azure Archive",
              "Official documentation states that archival classes that require restoration cannot be accessed",
            ],
            [
              "GET from an external stage",
              "GET downloads from internal stages to a local file system",
            ],
            [
              "Staged files left behind after a load",
              "They incur storage cost until you REMOVE them or use a later copy option such as PURGE",
            ],
          ]}
        />
        <Section heading="Additional traps">
          <NumberedList
            items={[
              "A table stage can load only into its own table, not into other tables.",
              "A named stage is a schema object; you still need USAGE on the database and schema.",
              "Do not store cloud secrets in worksheets. Prefer a storage integration.",
              "Snowpipe and bulk COPY both start from a stage, but they do not use the same compute model.",
              "You can query files on a stage with SELECT before you load them.",
            ]}
          />
        </Section>
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          numbered
          links={[
            {
              title: "Overview of data loading",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-overview",
            },
            {
              title: "Creating an internal stage",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-local-file-system-create-stage",
            },
            {
              title: "Staging files from a local file system",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-local-file-system-stage",
            },
            {
              title: "Loading data from Amazon S3",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-s3",
            },
            {
              title: "Creating an S3 stage",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-s3-create-stage",
            },
            {
              title: "Configuring a storage integration for Amazon S3",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-s3-config-storage-integration",
            },
            {
              title: "Access control privileges",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/security-access-control-privileges",
            },
            {
              title: "CREATE STAGE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-stage",
            },
            {
              title: "CREATE STORAGE INTEGRATION",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-storage-integration",
            },
            {
              title: "PUT",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/put",
            },
            {
              title: "GET",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/get",
            },
            {
              title: "LIST",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/list",
            },
            {
              title: "REMOVE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/remove",
            },
            {
              title: "SHOW STAGES",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/show-stages",
            },
            {
              title: "DESCRIBE STAGE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/desc-stage",
            },
            {
              title: "COPY INTO <table>",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/copy-into-table",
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
            "Define a stage as the location of data files in cloud storage, internal or external.",
            "Compare internal and external stages, including how files are uploaded and downloaded.",
            "Describe user, table, and named internal stages, including syntax and limits.",
            "State that a table stage has no grantable privileges and requires OWNERSHIP on the table.",
            "Explain that PUT and GET work with internal stages, and that PUT does not support external stages.",
            "List files with LIST and delete staged files with REMOVE.",
            "Describe a named external stage and the role of a storage integration.",
            "Grant READ and WRITE on internal named stages, and USAGE on external named stages.",
            "Recognize that archival storage classes requiring restoration cannot be loaded.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 3.1 quiz, then continue to Lesson 3.2
          on file formats and bulk loading with COPY INTO.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 3.1 quiz: Stages",
              site: "Course page",
              href: QUIZ_31,
            },
            {
              title: "Lesson 3.2: File Formats and Bulk Loading",
              site: "Course page",
              href: LESSON_32,
            },
            {
              title: "Lesson 2.4 quiz: Credit Usage and Cost Management",
              site: "Course page",
              href: QUIZ_24,
            },
            {
              title: "Lesson 2.4: Credit Usage and Cost Management",
              site: "Course page",
              href: LESSON_24,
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
