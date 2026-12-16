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
const LESSON_33 =
  "19-lesson-3-3-snowpipe.html";
const QUIZ_33 =
  "20-quiz-3-3-snowpipe.html";
const QUIZ_34 =
  "22-quiz-3-4-unloading-data.html";
const LESSON_35 =
  "23-lesson-3-5-data-transformation.html";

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

export default function Lesson34() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 3.4: Unloading Data"
      summary="Module 3, Lesson 4. Intermediate, about 75–100 minutes including labs. Copying query or table data out of Snowflake into a stage, file formats for unload, single versus partitioned files, overwrite behavior, GET, and data-transfer costs."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "What unloading is for", id: "what" },
          { label: "COPY INTO a location", id: "copy" },
          { label: "File formats and file sizes", id: "formats" },
          { label: "Partitioning, overwrite, and validation", id: "options" },
          { label: "GET and data transfer", id: "get" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 3 · Lesson 4 · Unloading">
        Lessons 3.1 through 3.3 moved files into tables. Official unloading
        documentation is the reverse path: COPY INTO a stage or external location
        from a table or a query, then, for an internal stage, GET the files to a
        local client if you need them on disk. Official documentation is the primary
        source.
      </Callout>

      <Section heading="What unloading is for" id="what">
        <Text>
          Official documentation describes unloading as exporting data from a table, or
          from the result of a query, into one or more files in a Snowflake stage or an
          external cloud-storage location. Typical reasons include sending a file to a
          partner, feeding another system, or keeping a snapshot outside Snowflake.
        </Text>
        <Text>
          You can unload into an internal named stage, a table stage, a user stage, or an
          external stage on Amazon S3, Google Cloud Storage, or Microsoft Azure. A virtual
          warehouse must be running, or able to resume, because the unload is a query that
          uses compute. After files land in an internal stage, you use GET on a supported
          client to download them. For an external stage, the files are already in cloud
          storage.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Overview of data unloading",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-unload-overview",
              },
              {
                title: "Unloading into a Snowflake stage",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-unload-snowflake",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="COPY INTO a location" id="copy">
        <Text>
          The official command is COPY INTO &lt;location&gt;, where the location is a stage or
          an external URI, and the source is a table or a SELECT query. The query form is
          useful when you need a subset of columns, a filter, or a join before the data
          leaves Snowflake. Unlike loading, this SELECT can use the full SQL language,
          including WHERE and joins, because the query runs first and the result is then
          written to files.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "src",
              label: "Table or SELECT query",
              detail: "The query can filter, project, or join first",
              series: 0,
            },
            {
              id: "copy",
              label: "COPY INTO a location",
              detail: "Uses a virtual warehouse; not a serverless unload",
              series: 1,
            },
            {
              id: "stage",
              label: "Files on a stage or external URI",
              detail: "MAX_FILE_SIZE defaults to 16 MB, up to 5 GB when SINGLE is FALSE",
              series: 2,
            },
          ]}
          edges={[
            { from: "src", to: "copy" },
            { from: "copy", to: "stage" },
          ]}
        />
        <Text>
          You also specify a file format, either inline or with FORMAT_NAME, plus copy
          options such as SINGLE, MAX_FILE_SIZE, OVERWRITE, HEADER, INCLUDE_QUERY_ID, and
          PARTITION BY. FORMAT_NAME and TYPE remain mutually exclusive, just as they are
          when you load data.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "COPY INTO &lt;location&gt;",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/copy-into-location",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="File formats and file sizes" id="formats">
        <Text>
          Official documentation for unloading supports FILE_FORMAT TYPE values CSV, JSON,
          and PARQUET only. Avro, ORC, and XML appear in loading documentation, but they
          are not official unload types. JSON and Parquet unloads have additional official
          rules, for example about how VARIANT or nested data is written, which you should
          check on the COPY INTO location page when those types matter.
        </Text>
        <Table
          columns={["Option", "Official default or limit", "What it means"]}
          rows={[
            [
              "SINGLE",
              "FALSE",
              "FALSE writes multiple files in parallel. TRUE writes one file. A single-file unload can be slower and has size limits",
            ],
            [
              "MAX_FILE_SIZE",
              "Default 16777216 bytes (16 MB). Maximum 5368709120 bytes (5 GB)",
              "Upper size of each unloaded file when SINGLE is FALSE. Useful when a downstream system needs a size cap",
            ],
            [
              "HEADER",
              "Depends on the format; check official COPY INTO location syntax",
              "When supported, can include column names in the unloaded files",
            ],
          ]}
        />
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "CREATE FILE FORMAT",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-file-format",
              },
              {
                title: "Data unloading considerations",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-unload-considerations",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Partitioning, overwrite, and validation" id="options">
        <Text>
          PARTITION BY splits unloaded files into separate paths based on an expression,
          such as a date column. Official documentation states that PARTITION BY cannot be
          combined with SINGLE = TRUE or OVERWRITE = TRUE.
        </Text>
        <Text>
          OVERWRITE = TRUE replaces files whose names match the new unload. Official
          documentation warns that it does not remove unmatched files already in the path,
          so a later read can mix old and new files. The official recommendation is to use
          INCLUDE_QUERY_ID = TRUE so each unload writes uniquely named files, and to clean
          the path yourself when you need a fresh folder.
        </Text>
        <Text>
          VALIDATION_MODE = RETURN_ROWS is the official validation option for unloading. It
          returns the rows that would be unloaded, and it does not write files. That is a
          useful dry run before you send data out of the account.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "COPY INTO &lt;location&gt;",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/copy-into-location",
              },
              {
                title: "Data unloading considerations",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-unload-considerations",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="GET and data transfer" id="get">
        <Text>
          After an unload into an internal stage, official documentation uses GET to
          download the files to a local directory from a supported client such as SnowSQL.
          GET is not for external stages. LIST shows the files in the stage, and REMOVE
          deletes staged files you no longer need. Staged files still count toward storage
          until you remove them.
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "int",
              label: "Internal stage",
              detail: "GET downloads files to a local client",
              series: 0,
            },
            {
              id: "ext",
              label: "External stage",
              detail: "Use the cloud provider's tools; GET does not apply",
              series: 1,
            },
            {
              id: "xfer",
              label: "Data-transfer cost",
              detail: "Can apply when data leaves the region or cloud",
              series: 2,
            },
          ]}
          edges={[
            { from: "int", to: "xfer", dashed: true },
            { from: "ext", to: "xfer" },
          ]}
        />
        <Text>
          Official data-transfer documentation states that Snowflake does not charge for
          data transferred into a Snowflake account, and that same-region transfers are
          free. Egress is charged when data is transferred out of Snowflake to a different
          region or a different cloud platform, for example when you unload to an external
          stage in another region. Official documentation also states that Snowflake does
          not charge egress when a client or driver retrieves query results, although the
          cloud provider may still charge to reach Snowflake.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "GET",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/get",
              },
              {
                title: "Understanding data transfer cost",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/cost-understanding-data-transfer",
              },
              {
                title: "Unloading into Amazon S3",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-unload-s3",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Callout lead="Lab context">
          Use warehouse CORE_LEARN_WH, database CORE_LEARN_DB, and schema LAB. Reuse
          TAXI_LARGE and the named stage core_learn_stage if they still exist. GET must be
          run from a client that supports it; a worksheet can still COPY, LIST, and REMOVE.
        </Callout>
        <Section heading="Lab 1 · Unload a small sample into an internal stage">
          <SqlBlock>
            {`USE WAREHOUSE CORE_LEARN_WH;
USE DATABASE CORE_LEARN_DB;
USE SCHEMA LAB;

CREATE STAGE IF NOT EXISTS core_learn_stage;

COPY INTO @core_learn_stage/unload_lab/
FROM (
  SELECT *
  FROM TAXI_LARGE
  LIMIT 1000
)
FILE_FORMAT = (TYPE = CSV COMPRESSION = NONE FIELD_OPTIONALLY_ENCLOSED_BY = '"')
HEADER = TRUE
INCLUDE_QUERY_ID = TRUE
OVERWRITE = FALSE;

LIST @core_learn_stage/unload_lab/;`}
          </SqlBlock>
        </Section>
        <Section heading="Lab 2 · Validate without writing files, then clean up">
          <SqlBlock>
            {`-- Dry run: returns the rows that would be unloaded, and writes no files.
COPY INTO @core_learn_stage/unload_validate/
FROM (
  SELECT VENDORID, PICKUP_DATETIME, FARE_AMOUNT
  FROM TAXI_LARGE
  LIMIT 20
)
FILE_FORMAT = (TYPE = CSV FIELD_OPTIONALLY_ENCLOSED_BY = '"')
VALIDATION_MODE = RETURN_ROWS;

-- Optional, from a supported client after a real unload:
-- GET @core_learn_stage/unload_lab/ file:///tmp/core_learn_unload/;

REMOVE @core_learn_stage/unload_lab/;`}
          </SqlBlock>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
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
            ]}
          />
        </Section>
      </Section>

      <Section heading="Exam tips and traps" id="exam-tips">
        <Table
          columns={["Exam scenario", "Key concept"]}
          rows={[
            [
              "Which file types can you unload?",
              "Official unload FILE_FORMAT TYPE values are CSV, JSON, and PARQUET only",
            ],
            [
              "You expected one file, but several appeared",
              "SINGLE defaults to FALSE, so COPY writes multiple files in parallel",
            ],
            [
              "PARTITION BY plus a single file or overwrite",
              "PARTITION BY cannot be combined with SINGLE = TRUE or OVERWRITE = TRUE",
            ],
            [
              "Old files mixed with a new unload",
              "OVERWRITE does not remove unmatched files already in the path. Prefer INCLUDE_QUERY_ID and a clean folder",
            ],
            [
              "A dry run before partners receive files",
              "VALIDATION_MODE = RETURN_ROWS returns the rows and writes no files",
            ],
            [
              "Unload to an external bucket in another region",
              "Snowflake charges egress for transfer to a different region or cloud. Same-region transfers are free",
            ],
            [
              "GET from an external stage",
              "GET is for internal stages. External files already live in cloud storage",
            ],
          ]}
        />
        <Section heading="Additional traps">
          <NumberedList
            items={[
              "Unloading still uses a virtual warehouse. There is no serverless Snowpipe-style unload in this lesson's official path.",
              "MAX_FILE_SIZE defaults to 16 MB and can be set as high as 5 GB when SINGLE is FALSE.",
              "Staged unload files count toward storage until you REMOVE them.",
              "FORMAT_NAME and TYPE are mutually exclusive on COPY INTO location, as they are when you load.",
            ]}
          />
        </Section>
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          numbered
          links={[
            {
              title: "Overview of data unloading",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-unload-overview",
            },
            {
              title: "Data unloading considerations",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-unload-considerations",
            },
            {
              title: "Unloading into a Snowflake stage",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-unload-snowflake",
            },
            {
              title: "Unloading into Amazon S3",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-unload-s3",
            },
            {
              title: "COPY INTO &lt;location&gt;",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/copy-into-location",
            },
            {
              title: "CREATE FILE FORMAT",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-file-format",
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
              title: "Understanding data transfer cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-understanding-data-transfer",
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
            "Describe unloading as COPY INTO a stage or external location from a table or a query.",
            "List the official unload file format types: CSV, JSON, and PARQUET.",
            "Recall SINGLE default FALSE, MAX_FILE_SIZE default 16 MB and maximum 5 GB.",
            "State that PARTITION BY cannot be combined with SINGLE = TRUE or OVERWRITE = TRUE.",
            "Explain why INCLUDE_QUERY_ID is safer than relying on OVERWRITE alone.",
            "Use VALIDATION_MODE = RETURN_ROWS as a dry run that writes no files.",
            "Use LIST, GET (internal stages), and REMOVE, and remember staged files use storage.",
            "Apply official data-transfer rules: no ingress fee, same-region free, egress to another region or cloud is charged.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 3.4 quiz, then continue to Lesson 3.5 on
          data transformation.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 3.4 quiz: Unloading Data",
              site: "Course page",
              href: QUIZ_34,
            },
            {
              title: "Lesson 3.5: Data Transformation",
              site: "Course page",
              href: LESSON_35,
            },
            {
              title: "Lesson 3.3 quiz: Snowpipe",
              site: "Course page",
              href: QUIZ_33,
            },
            {
              title: "Lesson 3.3: Snowpipe",
              site: "Course page",
              href: LESSON_33,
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
