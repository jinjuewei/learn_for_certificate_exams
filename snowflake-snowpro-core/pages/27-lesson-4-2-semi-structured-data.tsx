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
const LESSON_41 =
  "25-lesson-4-1-snowflake-data-types.html";
const QUIZ_41 =
  "26-quiz-4-1-snowflake-data-types.html";
const QUIZ_42 =
  "28-quiz-4-2-semi-structured-data.html";
const LESSON_43 =
  "29-lesson-4-3-unstructured-data-and-directory-tables.html";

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

export default function Lesson42() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 4.2: Semi-structured Data"
      summary="Module 4, Lesson 2. Intermediate, about 90–120 minutes including labs. VARIANT, OBJECT, and ARRAY; PARSE_JSON; colon and bracket traversal; CAST; FLATTEN and LATERAL FLATTEN; and official guidance on when to flatten into relational columns."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "What semi-structured types are for", id: "what" },
          { label: "VARIANT, OBJECT, and ARRAY", id: "types" },
          { label: "Traversing and casting values", id: "traverse" },
          { label: "FLATTEN and LATERAL FLATTEN", id: "flatten" },
          { label: "When to store VARIANT versus flatten", id: "considerations" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 4 · Lesson 2 · Semi-structured data">
        Lesson 4.1 introduced VARIANT, OBJECT, and ARRAY only as a pointer. This lesson
        is the official Core treatment of those types: how they store JSON and similar
        formats, how you traverse them, and how FLATTEN turns nested values into rows.
        Official documentation is the primary source.
      </Callout>

      <Section heading="What semi-structured types are for" id="what">
        <Text>
          Official documentation groups VARIANT, OBJECT, and ARRAY as the types that can
          contain other data types. Together they can represent hierarchical data loaded
          from JSON, Avro, ORC, Parquet, or XML. You can store a whole document in one
          VARIANT column, or you can build an OBJECT or ARRAY yourself with functions such
          as PARSE_JSON, OBJECT_CONSTRUCT, and ARRAY_CONSTRUCT.
        </Text>
        <Text>
          Official documentation also describes structured types, such as ARRAY(INTEGER) or
          OBJECT(city VARCHAR). Those are a separate family. This lesson stays with the
          semi-structured types that Core questions most often test.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Semi-structured data types",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/data-types-semistructured",
              },
              {
                title: "Querying semi-structured data",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/querying-semistructured",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="VARIANT, OBJECT, and ARRAY" id="types">
        <RankedDiagram
          nodes={[
            {
              id: "var",
              label: "VARIANT",
              detail: "Any other type, including OBJECT and ARRAY; up to 128 MB uncompressed",
              series: 0,
            },
            {
              id: "obj",
              label: "OBJECT",
              detail: "Key-value pairs; keys are VARCHAR, values are VARIANT",
              series: 1,
            },
            {
              id: "arr",
              label: "ARRAY",
              detail: "Elements are VARIANT; not a fixed size or declared element type",
              series: 2,
            },
          ]}
          edges={[
            { from: "obj", to: "var", label: "stored as" },
            { from: "arr", to: "var", label: "stored as" },
          ]}
        />
        <Table
          columns={["Type", "Official description", "Exam note"]}
          rows={[
            [
              "VARIANT",
              "Can store a value of any other type, including OBJECT and ARRAY",
              "Official maximum size is up to 128 MB of uncompressed data, though internal overhead usually makes the practical limit smaller",
            ],
            [
              "OBJECT",
              "A set of key-value pairs, like a JSON object. Each key is VARCHAR, and each value is VARIANT",
              "Official documentation states that a key should not be an empty string, and that neither the key nor the value should be NULL",
            ],
            [
              "ARRAY",
              "An ordered list of VARIANT elements, accessed by a 0-based index",
              "Semi-structured arrays are not fixed in size and do not store a declared non-VARIANT element type",
            ],
          ]}
        />
        <Text>
          PARSE_JSON turns a JSON string into a VARIANT value. Official documentation
          draws a careful NULL distinction: if the input to PARSE_JSON is SQL NULL, the
          output is also SQL NULL. If the input string is the JSON token null, the result
          is a VARIANT null, a real value used to represent a null in semi-structured data,
          and it compares as equal to itself.
        </Text>
        <Text>
          TYPEOF reports the native type stored inside a VARIANT. TO_VARIANT and ::VARIANT
          convert a typed value into VARIANT. When you retrieve VARCHAR, DATE, TIME, or
          TIMESTAMP values from a VARIANT column, official documentation states that they
          are surrounded by double quotes by default. Cast them to the underlying type to
          remove the quotes.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "PARSE_JSON",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/parse_json",
              },
              {
                title: "OBJECT_CONSTRUCT",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/object_construct",
              },
              {
                title: "ARRAY_CONSTRUCT",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/array_construct",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Traversing and casting values" id="traverse">
        <Text>
          Official path syntax places a colon between the VARIANT column and a first-level
          element, for example src:dealership. From there you can use dot notation,
          src:salesperson.name, or bracket notation, src['salesperson']['name']. Array
          elements use a 0-based index in brackets, for example src:customer[0].name.
        </Text>
        <Text>
          Official documentation states that the column name is case-insensitive, but
          element names are case-sensitive. src:salesperson.name and SRC:salesperson.name
          are equivalent, but SRC:Salesperson.Name is not. If a key is not a valid SQL
          identifier, for example if it contains a space, enclose it in double quotes:
          src:"company name".
        </Text>
        <Callout lead="Colon and bracket paths return VARIANT">
          Official documentation states that the colon operator and the subsequent dot and
          bracket operators always return VARIANT values. A string extracted this way still
          displays in double quotes until you cast it, for example src:dealership::VARCHAR.
          Cast numeric fields before you calculate on them.
        </Callout>
        <Text>
          GET extracts an element from a VARIANT, OBJECT, or ARRAY. GET_PATH extracts a
          value with a path string and is equivalent to a chain of GET calls. Official
          documentation notes that src:vehicle[0].make and GET_PATH(src, 'vehicle[0].make')
          produce the same result, and that GET and GET_PATH are useful when a path is
          irregular.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Querying semi-structured data",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/querying-semistructured",
              },
              {
                title: "GET_PATH",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/get_path",
              },
              {
                title: "TYPEOF",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/typeof",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="FLATTEN and LATERAL FLATTEN" id="flatten">
        <Text>
          FLATTEN is a table function that explodes a VARIANT, OBJECT, or ARRAY expression
          into rows. Official arguments include INPUT, an optional PATH, OUTER (default
          FALSE), RECURSIVE (default FALSE), and MODE (OBJECT, ARRAY, or BOTH, default BOTH).
          When OUTER is FALSE, input rows that cannot be expanded are omitted. When OUTER is
          TRUE, a zero-row expansion still produces one row, with NULL in KEY, INDEX, and
          VALUE.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "nested",
              label: "VARIANT, OBJECT, or ARRAY",
              detail: "Often a colon path such as src:events",
              series: 0,
            },
            {
              id: "flat",
              label: "FLATTEN or LATERAL FLATTEN",
              detail: "RECURSIVE defaults to FALSE",
              series: 1,
            },
            {
              id: "rows",
              label: "One row per element",
              detail: "KEY, INDEX, VALUE, and related columns",
              series: 2,
            },
          ]}
          edges={[
            { from: "nested", to: "flat" },
            { from: "flat", to: "rows" },
          ]}
        />
        <Table
          columns={["FLATTEN column", "What it contains"]}
          rows={[
            ["SEQ", "A unique sequence number for the input record, not guaranteed to be gap-free or ordered"],
            ["KEY", "The object key, for maps or objects"],
            ["PATH", "The path to the flattened element"],
            ["INDEX", "The array index, or NULL when the value is not an array element"],
            ["VALUE", "The flattened element"],
            ["THIS", "The element being flattened, useful in recursive flattening"],
          ]}
        />
        <Text>
          Official documentation states that, for a single-level array, TABLE(FLATTEN(...))
          and LATERAL FLATTEN(...) produce the same result. For nested structures where you
          chain several FLATTEN calls, use LATERAL so a later FLATTEN can reference the
          output of the earlier one, for example flattening vehicle and then vehicle extras.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "FLATTEN",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/flatten",
              },
              {
                title: "Querying semi-structured data",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/querying-semistructured",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="When to store VARIANT versus flatten" id="considerations">
        <Text>
          Official guidance is to store the data in a VARIANT column if you are not yet sure
          which operations you will run. For mostly regular data that uses only types native
          to the source format, such as JSON strings and numbers, storage and query
          performance are very similar to relational columns.
        </Text>
        <Text>
          Official documentation recommends flattening OBJECT and key data into separate
          relational columns when the semi-structured data includes dates and timestamps,
          especially non-ISO 8601 values stored as strings, numbers stored inside strings, or
          arrays. Non-native values such as dates and timestamps in JSON are stored as
          strings when loaded into a VARIANT column, so operations on them can be slower and
          can use more space than a typed DATE or TIMESTAMP column. Typed relational columns
          also prune more effectively.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Considerations for semi-structured data stored in VARIANT",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/semistructured-considerations",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Callout lead="Lab context">
          Use warehouse CORE_LEARN_WH, database CORE_LEARN_DB, and schema LAB. These labs
          build a small in-database JSON sample. They do not require an external stage.
        </Callout>
        <Section heading="Lab 1 · Load JSON and traverse it">
          <SqlBlock>
            {`USE WAREHOUSE CORE_LEARN_WH;
USE DATABASE CORE_LEARN_DB;
USE SCHEMA LAB;

CREATE OR REPLACE TABLE car_sales (src VARIANT);

INSERT INTO car_sales
SELECT PARSE_JSON(column1)
FROM VALUES
('{
  "dealership": "Valley View Auto Sales",
  "salesperson": {"id": "55", "name": "Frank Beasley"},
  "customer": [{"name": "Joyce Ridgely", "address": "San Francisco, CA"}],
  "vehicle": [{"make": "Honda", "model": "Civic", "price": "20275",
                "extras": ["ext warranty", "paint protection"]}]
}'),
('{
  "dealership": "Tindel Toyota",
  "salesperson": {"id": "274", "name": "Greg Northrup"},
  "customer": [{"name": "Bradley Greenbloom", "address": "New York, NY"}],
  "vehicle": [{"make": "Toyota", "model": "Camry", "price": "23500",
                "extras": ["ext warranty", "rust proofing"]}]
}');

SELECT
  src:dealership AS quoted_variant,
  src:dealership::VARCHAR AS dealership,
  src:salesperson.name::VARCHAR AS salesperson,
  src['salesperson']['id']::NUMBER AS salesperson_id,
  TYPEOF(src:vehicle[0].price) AS price_typeof,
  src:vehicle[0].price::NUMBER * 0.10 AS tax
FROM car_sales;`}
          </SqlBlock>
        </Section>
        <Section heading="Lab 2 · Flatten nested arrays with LATERAL">
          <SqlBlock>
            {`SELECT
  src:dealership::VARCHAR AS dealership,
  f.value:name::VARCHAR AS customer_name
FROM car_sales,
LATERAL FLATTEN(INPUT => src:customer) f;

SELECT
  vm.value:make::VARCHAR AS make,
  vm.value:model::VARCHAR AS model,
  ve.value::VARCHAR AS extra
FROM car_sales,
LATERAL FLATTEN(INPUT => src:vehicle) vm,
LATERAL FLATTEN(INPUT => vm.value:extras) ve
ORDER BY make, model, extra;

-- Optional cleanup when you are finished:
-- DROP TABLE IF EXISTS car_sales;`}
          </SqlBlock>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "FLATTEN",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/flatten",
              },
              {
                title: "Querying semi-structured data",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/querying-semistructured",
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
              "A VARIANT string still shows quotes",
              "Colon and bracket paths return VARIANT. Cast to VARCHAR, NUMBER, or another type",
            ],
            [
              "src:Name versus src:name",
              "Column names are case-insensitive. Semi-structured element names are case-sensitive",
            ],
            [
              "PARSE_JSON(NULL) versus PARSE_JSON('null')",
              "SQL NULL stays SQL NULL. The string null becomes a VARIANT null, which is a real value",
            ],
            [
              "A second FLATTEN cannot see the first VALUE",
              "Chain nested FLATTEN calls with LATERAL so each later call can reference the earlier output",
            ],
            [
              "JSON dates in VARIANT feel slow and store poorly",
              "Non-native JSON dates and timestamps are stored as strings. Official guidance is to flatten them into typed columns",
            ],
            [
              "OUTER defaults",
              "OUTER defaults to FALSE, so rows that cannot be expanded are omitted. Set OUTER to TRUE to keep a NULL row",
            ],
          ]}
        />
        <Section heading="Additional traps">
          <NumberedList
            items={[
              "Official VARIANT maximum size is up to 128 MB of uncompressed data, with a smaller practical limit because of overhead. Do not rely on an older 16 MB figure.",
              "Semi-structured ARRAY elements are VARIANT. Official documentation states that these arrays are not a fixed size and do not use a declared non-VARIANT element type.",
              "GET_PATH and colon path syntax are equivalent for a regular path. GET and GET_PATH help when the path is irregular.",
              "FLATTEN RECURSIVE defaults to FALSE. Set it to TRUE only when you intend to expand all sub-elements.",
            ]}
          />
        </Section>
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          numbered
          links={[
            {
              title: "Semi-structured data types",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/data-types-semistructured",
            },
            {
              title: "Querying semi-structured data",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/querying-semistructured",
            },
            {
              title: "Considerations for semi-structured data stored in VARIANT",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/semistructured-considerations",
            },
            {
              title: "FLATTEN",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/flatten",
            },
            {
              title: "PARSE_JSON",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/parse_json",
            },
            {
              title: "OBJECT_CONSTRUCT",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/object_construct",
            },
            {
              title: "ARRAY_CONSTRUCT",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/array_construct",
            },
            {
              title: "GET_PATH",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/get_path",
            },
            {
              title: "TYPEOF",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/typeof",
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
            "Describe VARIANT, OBJECT, and ARRAY, including the official 128 MB VARIANT size ceiling.",
            "Build values with PARSE_JSON, OBJECT_CONSTRUCT, and ARRAY_CONSTRUCT, and distinguish SQL NULL from VARIANT null.",
            "Traverse data with colon and bracket notation, and remember that element names are case-sensitive.",
            "Cast extracted VARIANT values before display or arithmetic.",
            "Use GET and GET_PATH, and know that they are equivalent to path syntax for a regular path.",
            "Use FLATTEN and LATERAL FLATTEN, including OUTER, RECURSIVE, and the output columns.",
            "Explain official guidance on when to keep data in VARIANT and when to flatten dates, numeric strings, and arrays into relational columns.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 4.2 quiz, then continue to Lesson 4.3 on
          unstructured data and directory tables.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 4.2 quiz: Semi-structured Data",
              site: "Course page",
              href: QUIZ_42,
            },
            {
              title: "Lesson 4.3: Unstructured Data and Directory Tables",
              site: "Course page",
              href: LESSON_43,
            },
            {
              title: "Lesson 4.1 quiz: Snowflake Data Types",
              site: "Course page",
              href: QUIZ_41,
            },
            {
              title: "Lesson 4.1: Snowflake Data Types",
              site: "Course page",
              href: LESSON_41,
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
