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
const LESSON_42 =
  "27-lesson-4-2-semi-structured-data.html";
const QUIZ_42 =
  "28-quiz-4-2-semi-structured-data.html";
const QUIZ_43 =
  "30-quiz-4-3-unstructured-data-and-directory-tables.html";
const LESSON_44 =
  "31-lesson-4-4-external-tables-and-iceberg-tables.html";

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

export default function Lesson43() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 4.3: Unstructured Data and Directory Tables"
      summary="Module 4, Lesson 3. Intermediate, about 75–100 minutes including labs. Unstructured files on stages, directory tables, metadata refresh, and the official differences among scoped, file, and pre-signed URLs."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "What unstructured data is in Snowflake", id: "what" },
          { label: "Directory tables", id: "directory" },
          { label: "Refreshing directory metadata", id: "refresh" },
          { label: "Scoped, file, and pre-signed URLs", id: "urls" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 4 · Lesson 3 · Unstructured data">
        Semi-structured data in Lesson 4.2 still has a parseable structure. Official
        documentation describes unstructured data as information that does not fit a
        predefined schema, such as images, PDFs, video, or industry-specific files. You
        store those files on a stage, catalog them with a directory table, and share or
        open them with official file URL functions. Official documentation is the primary
        source.
      </Callout>

      <Section heading="What unstructured data is in Snowflake" id="what">
        <Text>
          Official documentation states that both external stages and internal stages
          support unstructured data. Typical official actions are: access files in cloud
          storage securely, share file access URLs with collaborators, load file URLs and
          other file metadata into Snowflake tables, and process the files with features
          such as external functions, UDFs, or Snowpark. This lesson stays with directory
          tables and URL types, which are the Core-relevant building blocks.
        </Text>
        <Callout tone="warning" lead="Internal stage encryption and URLs">
          Official documentation states that, by default, files on an internal stage are
          client-side encrypted with keys owned by Snowflake, and that client-side encrypted
          files are unreadable by users and external tools using pre-signed, file, or scoped
          URLs. To enable unstructured access on an internal stage, consider server-side
          encryption with ENCRYPTION = (TYPE = 'SNOWFLAKE_SSE') when you create the stage.
          Official documentation also states that you cannot change the encryption type of
          an internal stage after you create it.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Introduction to unstructured data",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/unstructured-intro",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Directory tables" id="directory">
        <Text>
          A directory table is an implicit object layered on a stage, not a separate
          database object. Official documentation describes it as conceptually similar to an
          external table because it stores file-level metadata about the files in the stage.
          A directory table has no grantable privileges of its own. Access is controlled by
          privileges on the stage.
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "stage",
              label: "Stage (internal or external)",
              detail: "Holds the unstructured files",
              series: 0,
            },
            {
              id: "dir",
              label: "Directory table",
              detail: "Implicit metadata on the stage, not a separate grantable object",
              series: 1,
            },
            {
              id: "auto",
              label: "Automatic refresh",
              detail: "Billed as Snowpipe charges",
              series: 2,
            },
            {
              id: "manual",
              label: "ALTER STAGE ... REFRESH",
              detail: "Cloud services; not in PIPE_USAGE_HISTORY",
              series: 2,
            },
          ]}
          edges={[
            { from: "stage", to: "dir" },
            { from: "dir", to: "auto" },
            { from: "dir", to: "manual" },
          ]}
        />
        <Text>
          Both external and internal stages support directory tables. You add one when you
          create the stage, with DIRECTORY = (ENABLE = TRUE), or later with ALTER STAGE ...
          SET DIRECTORY = (ENABLE = TRUE). Official documentation states that ENABLE
          defaults to FALSE.
        </Text>
        <Text>
          You query a directory table with SELECT ... FROM DIRECTORY(@stage_name). Official
          documentation states that the output includes information about each file, such as
          the size, a last-modified timestamp, and its Snowflake file URL. You can join that
          result to another table to build a view of files plus business metadata.
        </Text>
        <Text>
          To query a directory table, official documentation requires READ on an internal
          stage, or READ or USAGE on an external stage. PUT to an internal stage requires
          WRITE. The directory table itself cannot be granted separately.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Directory tables",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-dirtables",
              },
              {
                title: "Query directory tables",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-dirtables-query",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Refreshing directory metadata" id="refresh">
        <Text>
          A directory table does not automatically know about every new file unless its
          metadata is refreshed. Official documentation states that, after you create a
          stage with a directory table, you must execute ALTER STAGE ... REFRESH to refresh
          the metadata. If that first refresh is not completed successfully, querying the
          directory table can return no results until a notification event later refreshes
          it.
        </Text>
        <Text>
          ALTER STAGE ... REFRESH [ SUBPATH = 'relative-path' ] adds new files, updates
          changed files, and removes files that are no longer in the path. Official manage
          documentation notes that a manual refresh performs a list operation and can be
          slow or expensive on a large stage, and that a selective SUBPATH reduces the
          number of files that need to be listed.
        </Text>
        <Text>
          AUTO_REFRESH can trigger refreshes when files change. Official documentation
          states that AUTO_REFRESH defaults to FALSE. Automatic refresh on an external stage
          uses the cloud event notification service, and the overhead appears as Snowpipe
          charges because Snowpipe is used for those notifications. Manual refresh is billed
          under the standard cloud services model and does not appear in PIPE_USAGE_HISTORY.
        </Text>
        <Text>
          To refresh metadata, official documentation requires WRITE on an internal stage,
          or WRITE or USAGE on an external stage.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Manage directory tables",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-dirtables-manage",
              },
              {
                title: "Automated directory table metadata refreshes",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-dirtables-auto",
              },
              {
                title: "ALTER STAGE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/alter-stage",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Scoped, file, and pre-signed URLs" id="urls">
        <RankedDiagram
          nodes={[
            {
              id: "root",
              label: "File URL types",
              detail: "Three ways to access staged files",
              series: 0,
            },
            {
              id: "scoped",
              label: "Scoped URL",
              detail: "BUILD_SCOPED_FILE_URL; only that user; expires with the result cache (~24h)",
              series: 1,
            },
            {
              id: "file",
              label: "File URL",
              detail: "From the directory table; requires stage privileges to access",
              series: 1,
            },
            {
              id: "pre",
              label: "Pre-signed URL",
              detail: "GET_PRESIGNED_URL; default 3,600 seconds; can be returned even if the file is missing",
              series: 1,
            },
          ]}
          edges={[
            { from: "root", to: "scoped" },
            { from: "root", to: "file" },
            { from: "root", to: "pre" },
          ]}
        />
        <Table
          columns={["URL type", "How you generate it", "Access and expiration"]}
          rows={[
            [
              "Scoped URL",
              "BUILD_SCOPED_FILE_URL",
              "Only the user who generated the URL can use it. Official expiration is the query result cache period, currently 24 hours. Can be shared with data consumers through a secure view",
            ],
            [
              "File URL",
              "Query the directory table, or call BUILD_STAGE_FILE_URL",
              "Permanent. The caller needs sufficient stage privileges: USAGE on an external stage, or READ on an internal stage. Official documentation states that file URLs cannot be used by data consumers through a secure view",
            ],
            [
              "Pre-signed URL",
              "GET_PRESIGNED_URL",
              "Anyone with the URL can open the file for the life of the token, with no Snowflake authentication. Official default expiration is 3,600 seconds (60 minutes). Can be shared through a secure view",
            ],
          ]}
        />
        <Text>
          Official GET_PRESIGNED_URL documentation lists a default expiration of 3,600
          seconds. The official maximum is 604,800 seconds (7 days), except that stages
          using an AWS IAM role (AWS_ROLE) and Microsoft Fabric OneLake stages have a
          maximum of 3,600 seconds. Official documentation also warns that the function can
          generate a URL even if the file does not exist, so you should verify the path.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "GET_PRESIGNED_URL",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/get_presigned_url",
              },
              {
                title: "BUILD_SCOPED_FILE_URL",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/build_scoped_file_url",
              },
              {
                title: "BUILD_STAGE_FILE_URL",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/build_stage_file_url",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Callout lead="Lab context">
          Use warehouse CORE_LEARN_WH, database CORE_LEARN_DB, and schema LAB. Reuse the
          named stage core_learn_stage if it still exists. Enabling a directory table and
          refreshing it require the stage privileges listed above. URL functions may not
          open client-side encrypted internal-stage files; treat those statements as
          syntax practice if a download fails.
        </Callout>
        <Section heading="Lab 1 · Enable and refresh a directory table">
          <SqlBlock>
            {`USE WAREHOUSE CORE_LEARN_WH;
USE DATABASE CORE_LEARN_DB;
USE SCHEMA LAB;

CREATE STAGE IF NOT EXISTS core_learn_stage;

ALTER STAGE core_learn_stage SET DIRECTORY = (ENABLE = TRUE);
ALTER STAGE core_learn_stage REFRESH;

LIST @core_learn_stage;

SELECT *
FROM DIRECTORY(@core_learn_stage);`}
          </SqlBlock>
        </Section>
        <Section heading="Lab 2 · Generate official file URLs">
          <SqlBlock>
            {`-- Use a relative_path value from the directory table if files exist.
SELECT
  relative_path,
  size,
  last_modified,
  file_url,
  BUILD_STAGE_FILE_URL(@core_learn_stage, relative_path) AS stage_file_url,
  BUILD_SCOPED_FILE_URL(@core_learn_stage, relative_path) AS scoped_url,
  GET_PRESIGNED_URL(@core_learn_stage, relative_path, 60) AS presigned_60s
FROM DIRECTORY(@core_learn_stage);`}
          </SqlBlock>
          <Text>
            If the directory table is empty, unload a small sample as you did in Lesson 3.4,
            then run ALTER STAGE ... REFRESH again before you query DIRECTORY(@stage).
          </Text>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "ALTER STAGE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/alter-stage",
              },
              {
                title: "Query directory tables",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-load-dirtables-query",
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
              "GRANT SELECT on the directory table",
              "A directory table is not a separate object and has no grantable privileges. Privileges are on the stage",
            ],
            [
              "DIRECTORY(@stage) returns no rows after ENABLE = TRUE",
              "You must ALTER STAGE ... REFRESH at least once, or wait for a configured auto-refresh event",
            ],
            [
              "AUTO_REFRESH default",
              "Official default is FALSE. Automatic refresh also needs event notifications on an external stage",
            ],
            [
              "A pre-signed URL is opened by someone with no Snowflake role",
              "That is expected. Anyone with the URL can access the file until the token expires",
            ],
            [
              "A file URL in a secure share",
              "Official documentation states that file URLs cannot be used by data consumers in a secure view. Scoped or pre-signed URLs can",
            ],
            [
              "A scoped URL fails for a colleague",
              "Only the user who generated the scoped URL can use it, and it expires with the result cache, currently 24 hours",
            ],
          ]}
        />
        <Section heading="Additional traps">
          <NumberedList
            items={[
              "Client-side encrypted internal-stage files are unreadable through these URL types. Consider SNOWFLAKE_SSE when you create an internal stage for unstructured access, and remember that encryption type cannot be changed later.",
              "GET_PRESIGNED_URL defaults to 3,600 seconds. It can return a URL even if the file is missing.",
              "Automatic directory refresh overhead appears as Snowpipe charges. Manual ALTER STAGE ... REFRESH is cloud services and is not in PIPE_USAGE_HISTORY.",
              "Querying a directory table requires READ on an internal stage, or READ or USAGE on an external stage.",
            ]}
          />
        </Section>
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          numbered
          links={[
            {
              title: "Introduction to unstructured data",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/unstructured-intro",
            },
            {
              title: "Directory tables",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-dirtables",
            },
            {
              title: "Query directory tables",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-dirtables-query",
            },
            {
              title: "Manage directory tables",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-dirtables-manage",
            },
            {
              title: "Automated directory table metadata refreshes",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-load-dirtables-auto",
            },
            {
              title: "ALTER STAGE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/alter-stage",
            },
            {
              title: "GET_PRESIGNED_URL",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/get_presigned_url",
            },
            {
              title: "BUILD_SCOPED_FILE_URL",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/build_scoped_file_url",
            },
            {
              title: "BUILD_STAGE_FILE_URL",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/build_stage_file_url",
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
            "Describe unstructured data as files that do not fit a predefined schema, stored on internal or external stages.",
            "Explain that a directory table is an implicit stage object with no grantable privileges of its own.",
            "Enable a directory table, query it with DIRECTORY(@stage), and refresh it with ALTER STAGE ... REFRESH.",
            "Recall that AUTO_REFRESH defaults to FALSE, and that auto-refresh overhead appears as Snowpipe charges.",
            "Contrast scoped, file, and pre-signed URLs, including generation functions, authorization, expiration, and sharing.",
            "State the official GET_PRESIGNED_URL default of 3,600 seconds.",
            "Remember the client-side encryption caveat for internal-stage URLs.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 4.3 quiz, then continue to Lesson 4.4 on
          external tables and Iceberg tables.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 4.3 quiz: Unstructured Data and Directory Tables",
              site: "Course page",
              href: QUIZ_43,
            },
            {
              title: "Lesson 4.4: External Tables and Iceberg Tables",
              site: "Course page",
              href: LESSON_44,
            },
            {
              title: "Lesson 4.2 quiz: Semi-structured Data",
              site: "Course page",
              href: QUIZ_42,
            },
            {
              title: "Lesson 4.2: Semi-structured Data",
              site: "Course page",
              href: LESSON_42,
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
