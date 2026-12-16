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
const LESSON_31 =
  "15-lesson-3-1-stages.html";
const QUIZ_31 =
  "16-quiz-3-1-stages.html";
const QUIZ_32 =
  "18-quiz-3-2-file-formats-and-bulk-loading.html";
const LESSON_33 =
  "19-lesson-3-3-snowpipe.html";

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

export default function Lesson32() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 3.2: File Formats and Bulk Loading"
      summary="Module 3, Lesson 2. Intermediate, about 90–120 minutes including labs. Named file formats, COPY INTO options, validation mode, load metadata, simple transformations during a load, and load history. Bulk COPY uses a virtual warehouse, unlike Snowpipe in Lesson 3.3."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "Bulk loading with COPY INTO", id: "copy" },
          { label: "File formats", id: "file-formats" },
          { label: "Copy options and error handling", id: "options" },
          { label: "Validating files before a load", id: "validation" },
          { label: "Load metadata and avoiding duplicates", id: "metadata" },
          { label: "Simple transformations during a load", id: "transform" },
          { label: "Load history", id: "history" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 3 · Lesson 2 · File formats and COPY INTO">
        Lesson 3.1 placed files in a stage. This lesson loads those files into tables
        with COPY INTO. Official documentation is the primary source. The labs use a
        short unload to an internal stage so you can practice a load even if PUT is
        not available in your worksheet. Unloading is covered in depth in Lesson 3.4.
      </Callout>

      <Section heading="Bulk loading with COPY INTO" id="copy">
        <Text>
          Official documentation describes bulk loading as loading batches of data from
          files already in cloud storage, or from files you first staged from a local
          machine into an internal stage, using the COPY command. COPY INTO can read
          from a named internal or external stage, a user stage, a table stage, or, for
          some workloads, an external location specified in the statement.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "files",
              label: "Files on a stage",
              detail: "Internal (after PUT) or external cloud storage",
              series: 0,
            },
            {
              id: "copy",
              label: "COPY INTO table",
              detail: "Uses a virtual warehouse, not serverless Snowpipe",
              series: 1,
            },
            {
              id: "meta",
              label: "Load metadata",
              detail: "Kept 64 days; FORCE = FALSE skips already-loaded files",
              series: 2,
            },
          ]}
          edges={[
            { from: "files", to: "copy" },
            { from: "copy", to: "meta" },
          ]}
        />
        <Text>
          Bulk loading relies on a user-provided virtual warehouse, which is specified
          in the session or in the statement context. You size that warehouse for the
          expected load. This is different from Snowpipe, which uses Snowflake-managed
          serverless compute and is the subject of Lesson 3.3.
        </Text>
        <Text>
          When you load from a table stage, the FROM clause can be omitted because the
          source is implied to be that table's stage. For every other source, FROM names
          the stage or location.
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
                title: "COPY INTO <table>",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/copy-into-table",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="File formats" id="file-formats">
        <Text>
          A file format tells Snowflake how to parse staged files: type, compression,
          delimiters, header rows, and similar options. Official CREATE FILE FORMAT
          documentation supports TYPE values that include CSV, JSON, AVRO, ORC, PARQUET,
          and XML.
        </Text>
        <Text>
          You can specify format options in three official places: a named FILE FORMAT
          object created with CREATE FILE FORMAT, the FILE_FORMAT option on a named
          stage, or the FILE_FORMAT clause in the COPY INTO statement itself. Official
          COPY documentation states that FORMAT_NAME and TYPE are mutually exclusive in
          the same COPY command. If you already have a named format, reference it with
          FORMAT_NAME. If you set options inline, use TYPE and the matching options.
        </Text>
        <Text>
          Named file formats are reusable schema objects. They are the cleanest choice
          when several stages or loads share the same layout. A user stage cannot be
          altered, so it cannot store a default file format the way a named stage can;
          supply the format in the COPY statement instead.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "CREATE FILE FORMAT",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-file-format",
              },
              {
                title: "COPY INTO <table>",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/copy-into-table",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Copy options and error handling" id="options">
        <Text>
          ON_ERROR controls what COPY does when it finds an error in a file. Official
          documentation warns you to consider this option carefully: the default is
          appropriate in common scenarios, but it is not always the best choice. The
          official default is ABORT_STATEMENT.
        </Text>
        <Table
          columns={["ON_ERROR value", "Official behavior"]}
          rows={[
            [
              "ABORT_STATEMENT",
              "Stop the load when the first error is found. This is the default",
            ],
            [
              "CONTINUE",
              "Continue loading the file when errors are found. The COPY statement returns an error message for a maximum of one error found per data file. The difference between ROWS_PARSED and ROWS_LOADED is the number of rows that include detected errors, and a row can contain more than one error",
            ],
            [
              "SKIP_FILE",
              "Skip a file when an error is found. Official documentation notes that this action buffers an entire file whether errors are found or not",
            ],
            [
              "SKIP_FILE_num or SKIP_FILE_num%",
              "Skip the file after a specified number or percentage of error rows",
            ],
          ]}
        />
        <Text>
          Other copy options appear often on the exam and in operations:
        </Text>
        <BulletList
          items={[
            "FORCE = TRUE | FALSE, default FALSE, loads all files even if they were loaded previously and have not changed. This can duplicate rows.",
            "PURGE = TRUE | FALSE, default FALSE, removes successfully loaded files from the stage. If you leave PURGE at FALSE, remember to REMOVE files later so they do not keep incurring storage cost.",
            "PATTERN limits the load to file names that match a regular expression.",
          ]}
        />
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "COPY INTO <table>",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/copy-into-table",
              },
              {
                title: "Copy data from an internal stage",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-local-file-system-copy",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Validating files before a load" id="validation">
        <Text>
          VALIDATION_MODE instructs COPY to test the files for errors but not load them
          into the table. Official values are:
        </Text>
        <BulletList
          items={[
            "RETURN_n_ROWS, for example RETURN_10_ROWS, validates the specified number of rows if no errors are encountered, and fails at the first error in those rows.",
            "RETURN_ERRORS returns all errors across all files specified in the statement.",
            "RETURN_ALL_ERRORS returns all errors across those files, including errors in files that were partially loaded earlier because ON_ERROR was set to CONTINUE.",
          ]}
        />
        <Callout tone="warning" lead="VALIDATION_MODE does not support transformations">
          Official COPY documentation states that VALIDATION_MODE does not support COPY
          statements that transform data during a load. If you specify VALIDATION_MODE
          on a transforming COPY, the statement returns an error. The VALIDATE table
          function can show errors from a previous load, and it has the same
          transformation limitation.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "COPY INTO <table>",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/copy-into-table",
              },
              {
                title: "VALIDATE function",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/validate",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Load metadata and avoiding duplicates" id="metadata">
        <Text>
          Snowflake keeps load metadata for each table so COPY can skip files that were
          already loaded and have not changed. Official documentation states that this
          metadata is retained for 64 days. The default FORCE = FALSE uses that metadata
          to prevent accidental reloads.
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "new",
              label: "New or changed file",
              detail: "No matching load metadata, or FORCE = TRUE",
              series: 0,
            },
            {
              id: "old",
              label: "Already-loaded file",
              detail: "Skipped while metadata is retained (64 days)",
              series: 1,
            },
            {
              id: "purge",
              label: "PURGE defaults to FALSE",
              detail: "Loaded files stay in the stage and still cost storage",
              series: 2,
            },
          ]}
          edges={[
            { from: "new", to: "purge", label: "loaded" },
            {
              from: "old",
              to: "purge",
              label: "not reloaded",
              dashed: true,
            },
          ]}
        />
        <Text>
          After 64 days, the load status of an older file can be unknown. Official
          documentation states that files older than 64 days are skipped by default when
          their load status is unknown. To load them, set LOAD_UNCERTAIN_FILES = TRUE.
          Use FORCE = TRUE only when you accept the risk of duplicate rows.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Loading data considerations",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-considerations-load",
              },
              {
                title: "Managing regular data loads",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-considerations-manage",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Simple transformations during a load" id="transform">
        <Text>
          Official documentation states that Snowflake can transform data while loading
          it with COPY. Supported options include column reordering, column omission,
          casts, and truncating text strings that exceed the target column length. There
          is no requirement that data files have the same number and ordering of columns
          as the target table.
        </Text>
        <Text>
          You write those transformations as a SELECT from the stage in the FROM clause,
          for example selecting $1, $3, and a CAST of $2. Two official limits matter for
          the exam: VALIDATION_MODE cannot be used with a transforming COPY, and COPY
          transformations are not supported when you load from a table stage. Use a named
          stage if you need to reshape columns during the load.
        </Text>
        <Text>
          Richer transformation after the load, such as MERGE, streams, and tasks, is
          covered in Lesson 3.5. Semi-structured techniques such as FLATTEN are covered
          in Module 4.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Transforming data during a load",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-transform",
              },
              {
                title: "COPY INTO <table>",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/copy-into-table",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Load history" id="history">
        <Text>
          After a load, you can inspect what happened to each file.
        </Text>
        <BulletList
          items={[
            "INFORMATION_SCHEMA.LOAD_HISTORY shows COPY INTO history for tables in the current database for the last 14 days, one row per file. Official documentation states that this view returns an upper limit of 10,000 rows.",
            "The view includes only COPY INTO commands that executed to completion, with or without errors. No record is added if the transaction is rolled back, or if ON_ERROR = ABORT_STATEMENT aborts the load because of a detected error.",
            "Historical data for COPY INTO is removed from the view when a table is dropped.",
            "For a longer history, more than 10,000 rows, or tables in all databases, official documentation points to ACCOUNT_USAGE.LOAD_HISTORY, the COPY_HISTORY table function, or ACCOUNT_USAGE.COPY_HISTORY.",
          ]}
        />
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "LOAD_HISTORY view (Information Schema)",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/info-schema/load_history",
              },
              {
                title: "COPY_HISTORY function",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/copy_history",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Text>
          These labs create a small file set by unloading a sample from TAXI_LARGE into
          the named internal stage from Lesson 3.1, then loading that data back into a
          new table. COPY INTO a location is an unload command and is covered in depth
          in Lesson 3.4; it is used here only so the load practice does not depend on
          PUT. If the named stage does not exist, the first statement creates it.
        </Text>
        <Callout lead="Lab context">
          Use warehouse CORE_LEARN_WH, database CORE_LEARN_DB, and schema LAB. Drop the
          practice table, file format, and any leftover staged files when you finish.
        </Callout>
        <Section heading="Lab 1 · Create a file format and stage a sample">
          <SqlBlock>
            {`USE WAREHOUSE CORE_LEARN_WH;
USE DATABASE CORE_LEARN_DB;
USE SCHEMA LAB;

CREATE STAGE IF NOT EXISTS core_learn_stage
  COMMENT = 'Internal named stage for SnowPro Core labs';

CREATE OR REPLACE FILE FORMAT core_learn_csv
  TYPE = CSV
  FIELD_DELIMITER = ','
  FIELD_OPTIONALLY_ENCLOSED_BY = '"'
  SKIP_HEADER = 1
  EMPTY_FIELD_AS_NULL = TRUE
  COMPRESSION = AUTO;

CREATE OR REPLACE TEMPORARY TABLE taxi_copy_source AS
SELECT *
FROM TAXI_LARGE
LIMIT 100;

COPY INTO @core_learn_stage/taxi_copy_lab/
FROM taxi_copy_source
FILE_FORMAT = (TYPE = CSV COMPRESSION = NONE FIELD_OPTIONALLY_ENCLOSED_BY = '"')
HEADER = TRUE
OVERWRITE = TRUE;

LIST @core_learn_stage/taxi_copy_lab/;`}
          </SqlBlock>
        </Section>
        <Section heading="Lab 2 · Validate, then load">
          <SqlBlock>
            {`CREATE OR REPLACE TABLE taxi_copy_target LIKE taxi_copy_source;

-- Validate only; this does not load rows.
COPY INTO taxi_copy_target
FROM @core_learn_stage/taxi_copy_lab/
FILE_FORMAT = (FORMAT_NAME = 'core_learn_csv')
VALIDATION_MODE = 'RETURN_ERRORS';

COPY INTO taxi_copy_target
FROM @core_learn_stage/taxi_copy_lab/
FILE_FORMAT = (FORMAT_NAME = 'core_learn_csv')
ON_ERROR = 'ABORT_STATEMENT';

SELECT COUNT(*) AS loaded_rows FROM taxi_copy_target;}`}
          </SqlBlock>
        </Section>
        <Section heading="Lab 3 · Load history and a second COPY">
          <SqlBlock>
            {`SELECT
  file_name,
  status,
  row_count,
  row_parsed,
  first_error_message,
  last_load_time
FROM TABLE(
  INFORMATION_SCHEMA.COPY_HISTORY(
    TABLE_NAME => 'TAXI_COPY_TARGET',
    START_TIME => DATEADD('hour', -1, CURRENT_TIMESTAMP())
  )
)
ORDER BY last_load_time DESC;

-- A second COPY of the same unchanged files should load 0 rows unless FORCE = TRUE.
COPY INTO taxi_copy_target
FROM @core_learn_stage/taxi_copy_lab/
FILE_FORMAT = (FORMAT_NAME = 'core_learn_csv');

-- Cleanup. Uncomment when you are finished.
-- REMOVE @core_learn_stage/taxi_copy_lab/;
-- DROP TABLE IF EXISTS taxi_copy_target;
-- DROP FILE FORMAT IF EXISTS core_learn_csv;`}
          </SqlBlock>
          <Text>
            If COPY_HISTORY is not available in your context, query
            INFORMATION_SCHEMA.LOAD_HISTORY for the same table and remember its 14-day
            and 10,000-row limits. A second COPY that reuses unchanged files should not
            insert duplicates unless you set FORCE = TRUE.
          </Text>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "COPY INTO <location>",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/copy-into-location",
              },
              {
                title: "COPY_HISTORY function",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/copy_history",
              },
              {
                title: "SHOW FILE FORMATS",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/show-file-formats",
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
              "The first bad row stops the entire load",
              "ON_ERROR defaults to ABORT_STATEMENT. CONTINUE or SKIP_FILE changes that behavior",
            ],
            [
              "VALIDATION_MODE is added to a COPY that selects and casts columns from a stage",
              "VALIDATION_MODE does not support transforming COPY statements",
            ],
            [
              "The same files are copied twice and the table has duplicates",
              "FORCE = TRUE reloads files and can duplicate rows. The default skips unchanged, already loaded files",
            ],
            [
              "A file older than 64 days is silently skipped",
              "Load metadata expires after 64 days. Use LOAD_UNCERTAIN_FILES = TRUE, or FORCE if you accept duplicates",
            ],
            [
              "A transforming COPY from @%MYTABLE fails",
              "Transformations during COPY are not supported from a table stage",
            ],
            [
              "LOAD_HISTORY has no row after a failed load",
              "No record is added when ON_ERROR = ABORT_STATEMENT aborts the load, or when the transaction is rolled back",
            ],
            [
              "Bulk COPY is expected to scale by itself like Snowpipe",
              "Bulk COPY uses a user-managed virtual warehouse that you size",
            ],
            [
              "FORMAT_NAME and TYPE in the same FILE_FORMAT clause",
              "Official documentation says they are mutually exclusive and can produce unexpected behavior",
            ],
          ]}
        />
        <Section heading="Additional traps">
          <NumberedList
            items={[
              "PURGE defaults to FALSE. Successfully loaded files remain in the stage and incur storage cost until you remove them.",
              "CONTINUE reports at most one error message per file, even if a row has multiple errors.",
              "INFORMATION_SCHEMA.LOAD_HISTORY is limited to 14 days, 10,000 rows, and the current database, and it is cleared when the table is dropped.",
              "From a table stage, FROM can be omitted because the source is implied.",
              "Snowpipe is continuous and serverless; do not describe bulk COPY as serverless.",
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
              title: "COPY INTO <table>",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/copy-into-table",
            },
            {
              title: "COPY INTO <location>",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/copy-into-location",
            },
            {
              title: "CREATE FILE FORMAT",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-file-format",
            },
            {
              title: "Copy data from an internal stage",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-local-file-system-copy",
            },
            {
              title: "Transforming data during a load",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-transform",
            },
            {
              title: "Loading data considerations",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-considerations-load",
            },
            {
              title: "Managing regular data loads",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-considerations-manage",
            },
            {
              title: "LOAD_HISTORY view (Information Schema)",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/info-schema/load_history",
            },
            {
              title: "LOAD_HISTORY view (Account Usage)",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/load_history",
            },
            {
              title: "COPY_HISTORY function",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/copy_history",
            },
            {
              title: "COPY_HISTORY view (Account Usage)",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/copy_history",
            },
            {
              title: "VALIDATE function",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/validate",
            },
            {
              title: "SHOW FILE FORMATS",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/show-file-formats",
            },
            {
              title: "Introduction to Snowpipe",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-snowpipe-intro",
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
            "Describe bulk COPY INTO as a warehouse-backed load from a stage or external location.",
            "Create a named file format and explain that FORMAT_NAME and TYPE are mutually exclusive in the same COPY clause.",
            "Choose ON_ERROR values, including the official default ABORT_STATEMENT.",
            "Use VALIDATION_MODE to test files without loading, and recall that it cannot be combined with transforming COPY statements.",
            "Explain 64-day load metadata, FORCE, and LOAD_UNCERTAIN_FILES.",
            "List supported simple load transformations, and the table-stage limitation.",
            "Query load history and state the 14-day and 10,000-row limits of INFORMATION_SCHEMA.LOAD_HISTORY.",
            "Know that PURGE defaults to FALSE and that leftover staged files still cost storage.",
            "Contrast bulk COPY with Snowpipe compute, which is covered next.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 3.2 quiz, then continue to Lesson 3.3
          on Snowpipe.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 3.2 quiz: File Formats and Bulk Loading",
              site: "Course page",
              href: QUIZ_32,
            },
            {
              title: "Lesson 3.3: Snowpipe",
              site: "Course page",
              href: LESSON_33,
            },
            {
              title: "Lesson 3.1 quiz: Stages",
              site: "Course page",
              href: QUIZ_31,
            },
            {
              title: "Lesson 3.1: Stages",
              site: "Course page",
              href: LESSON_31,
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
