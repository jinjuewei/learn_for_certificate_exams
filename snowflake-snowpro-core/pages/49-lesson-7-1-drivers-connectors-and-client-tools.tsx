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
const LESSON_64 =
  "47-lesson-6-4-secure-data-sharing-listings-and-replication.html";
const QUIZ_64 =
  "48-quiz-6-4-secure-data-sharing-listings-and-replication.html";
const QUIZ_71 =
  "50-quiz-7-1-drivers-connectors-and-client-tools.html";
const LESSON_72 =
  "51-lesson-7-2-private-connectivity-account-identifiers-and-connection-urls.html";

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

export default function Lesson71() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 7.1: Drivers, Connectors, and Client Tools"
      summary="Module 7, Lesson 1. Intermediate, about 75–100 minutes including labs. Snowsight, Snowflake CLI, SnowSQL, official drivers, and connectors. Private connectivity is introduced only at a high level and returns later if you continue Module 7."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "Ways to connect", id: "what" },
          { label: "Snowsight", id: "snowsight" },
          { label: "Snowflake CLI and SnowSQL", id: "cli" },
          { label: "Drivers and connectors", id: "drivers" },
          { label: "Hands-on labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 7 · Lesson 1 · Drivers, connectors, and client tools">
        Module 7 is about establishing connectivity. This lesson covers the official
        user interface and command-line clients, plus the drivers and connectors
        applications use. You can reach Snowsight over the public internet or through
        private connectivity; the private-connectivity details are not the focus here.
        Official documentation is the primary source.
      </Callout>

      <Section heading="Ways to connect" id="what">
        <Text>
          Official documentation says that if you are getting started with Snowflake,
          start with Snowsight, the browser-based web interface. After that, you can
          explore other ways to connect: Snowflake CLI, third-party applications that
          support JDBC or ODBC, and applications you develop with Snowflake connectors
          and drivers. Those other methods require additional installation, configuration,
          and, for custom applications, development work.
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "root",
              label: "Ways to connect",
              detail: "These are alternatives, not a pipeline",
              series: 0,
            },
            {
              id: "ui",
              label: "Snowsight",
              detail: "Preferred web interface; https://app.snowflake.com",
              series: 1,
            },
            {
              id: "cli",
              label: "Snowflake CLI",
              detail: "Preferred command-line client; SnowSQL is legacy",
              series: 1,
            },
            {
              id: "drv",
              label: "Drivers",
              detail: "Go, JDBC, .NET, Node.js, ODBC, PHP PDO, Python connector",
              series: 2,
            },
            {
              id: "conn",
              label: "Connectors",
              detail: "Integrate third-party applications and databases",
              series: 2,
            },
          ]}
          edges={[
            { from: "root", to: "ui" },
            { from: "root", to: "cli" },
            { from: "root", to: "drv" },
            { from: "root", to: "conn" },
          ]}
        />
        <Table
          columns={["Official path", "What it is for"]}
          rows={[
            [
              "Snowsight",
              "The Snowflake web interface for critical operations in the browser",
            ],
            [
              "Snowflake CLI",
              "The preferred command-line client for new installs and new work, including SQL and developer workloads",
            ],
            [
              "SnowSQL",
              "The legacy command-line client, still supported on stated versions through an official end date",
            ],
            [
              "Drivers",
              "Language-specific libraries for applications, including Go, JDBC, .NET, Node.js, ODBC, PHP PDO, and the Python connector",
            ],
            [
              "Connectors",
              "Integrations that connect third-party applications and database systems to Snowflake",
            ],
          ]}
        />
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Applications and tools for connecting to Snowflake",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/guides-overview-connecting",
              },
              {
                title: "Sign in to Snowflake",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/connecting",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Snowsight" id="snowsight">
        <Text>
          Official documentation describes Snowsight as the Snowflake web interface. It
          distills Snowflake's SQL support into a unified, browser-based experience for
          critical operations. You can access Snowsight over the public internet or
          through private connectivity to the Snowflake service.
        </Text>
        <Text>
          To sign in over the public internet, official documentation tells you to open a
          supported web browser, go to https://app.snowflake.com, provide your account
          identifier or account URL, choose an authentication method, and sign in. If you
          previously signed in, you might see an account name you can select. The first
          time you sign in to Snowsight, you might be prompted to configure MFA.
        </Text>
        <Text>
          Account identifiers and authentication methods, including SSO, key-pair, and
          MFA, are the same family of controls you studied in Lesson 6.2. Snowsight is
          simply one client that can use them.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Snowsight: The Snowflake web interface",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/ui-snowsight",
              },
              {
                title: "Getting started with Snowsight",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/ui-snowsight-gs",
              },
              {
                title: "Sign in to Snowflake",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/connecting",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Snowflake CLI and SnowSQL" id="cli">
        <Text>
          Official Snowflake CLI documentation states that Snowflake CLI is the preferred
          command-line client for new installs and new work. It is an open-source command-
          line tool designed for developer-centric workloads in addition to SQL operations.
          With Snowflake CLI, developers can create, manage, update, and view apps running
          on Snowflake across workloads such as Streamlit in Snowflake, the Snowflake Native
          App Framework, Snowpark Container Services, and Snowpark, and can also run SQL.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "cli",
              label: "Snowflake CLI",
              detail: "Preferred for new installs and new work",
              series: 0,
            },
            {
              id: "sql",
              label: "SnowSQL",
              detail: "Legacy; 1.5.x supported through 16 April 2028",
              series: 1,
            },
          ]}
          edges={[
            {
              from: "cli",
              to: "sql",
              label: "not the same product",
              dashed: true,
            },
          ]}
        />
        <Callout tone="warning" lead="SnowSQL is the legacy CLI">
          Official SnowSQL and Snowflake CLI documentation states that SnowSQL is a legacy
          command-line client. Snowflake will only add new features and enhancements to
          Snowflake CLI. Snowflake supports SnowSQL 1.5.x through 16 April 2028. If you are
          starting a new project, install Snowflake CLI. If you already use SnowSQL,
          official documentation points you to the migration guide from SnowSQL to
          Snowflake CLI.
        </Callout>
        <Text>
          Both clients need a configured connection: account identifier, user, and an
          authentication method. SnowSQL accepts parameters such as -a or --accountname
          for the account identifier, -u or --username for the login name, and
          --authenticator, which official documentation documents as 'snowflake',
          'externalbrowser' for any IdP with a web browser, an Okta URL for native Okta,
          or 'oauth' or 'workload_identity' where those methods apply. You can store a
          default connection and named connections in a configuration file.
        </Text>
        <SqlBlock>
          {"# Examples to run on your own workstation, not in a Snowsight worksheet.\n\n# Preferred new client:\n# snow connection list\n# snow sql -q \"SELECT CURRENT_ACCOUNT(), CURRENT_USER()\"\n\n# Legacy SnowSQL:\n# snowsql -a myorg-myaccount -u my_user\n# snowsql -a myorg-myaccount -u my_user --authenticator externalbrowser"}
        </SqlBlock>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Snowflake CLI",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/developer-guide/snowflake-cli",
              },
              {
                title: "Connecting through SnowSQL",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/snowsql-start",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Drivers and connectors" id="drivers">
        <Text>
          Official driver documentation lists the drivers you use to write applications
          that connect to Snowflake: the Go driver, JDBC driver, .NET driver, Node.js
          driver, ODBC driver, PHP PDO Driver for Snowflake, and the Snowflake Connector
          for Python. JDBC and ODBC are also the usual path for many third-party client
          tools that already speak those interfaces.
        </Text>
        <Text>
          Official documentation states that all Snowflake drivers support TLS to secure
          communications between the client and the Snowflake service, and that TLS 1.3
          or later is supported for all drivers except where a driver-specific exception
          is noted. Several drivers also support the key-pair authentication you met in
          Lesson 6.2.
        </Text>
        <Text>
          Official connecting documentation distinguishes drivers from Snowflake
          Connectors. Connectors allow you to integrate third-party applications and
          database systems with Snowflake. Use a driver when you are writing an
          application in a supported language. Use a connector when you are integrating
          an existing partner or third-party system.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Drivers",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/developer-guide/drivers",
              },
              {
                title: "Snowflake Connectors",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/connectors",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on labs" id="labs">
        <Callout tone="info" lead="What you need">
          The SQL lab runs in Snowsight. Snowflake CLI and SnowSQL commands run on your
          own workstation if you have them installed. Do not paste private keys or
          passwords into a shared worksheet.
        </Callout>

        <Section heading="Lab 1 — Confirm you are in Snowsight and read session context">
          <Text>
            In Snowsight, open a worksheet on a running warehouse and record the account
            and current objects. This is the same web interface official documentation
            describes at https://app.snowflake.com.
          </Text>
          <SqlBlock>
            {`SELECT CURRENT_ACCOUNT() AS account,
       CURRENT_ACCOUNT_NAME() AS account_name,
       CURRENT_USER() AS user_name,
       CURRENT_ROLE() AS role_name,
       CURRENT_WAREHOUSE() AS warehouse,
       CURRENT_DATABASE() AS database_name,
       CURRENT_SCHEMA() AS schema_name,
       CURRENT_REGION() AS region;`}
          </SqlBlock>
        </Section>

        <Section heading="Lab 2 — Optional workstation check">
          <Text>
            If Snowflake CLI or SnowSQL is installed on your computer, list the version
            and try a simple SQL command with a named connection you already trust. If
            neither client is installed, treat the commands as syntax reference and use
            official documentation to choose Snowflake CLI for new work.
          </Text>
          <SqlBlock>
            {"# snow --version\n# snow sql -q \"SELECT CURRENT_VERSION()\"\n\n# snowsql -v"}
          </SqlBlock>
        </Section>
      </Section>

      <Section heading="Exam tips and traps" id="exam-tips">
        <BulletList
          items={[
            "Snowsight is the official web interface. The public sign-in URL in official documentation is https://app.snowflake.com, and you provide an account identifier or account URL.",
            "Snowflake CLI is the preferred command-line client for new installs and new work. SnowSQL is legacy.",
            "Official documentation supports SnowSQL 1.5.x through 16 April 2028, and states that new features and enhancements go to Snowflake CLI only.",
            "Do not treat SnowSQL and Snowflake CLI as the same product, and do not invent an earlier unofficial retirement date.",
            "Official drivers include Go, JDBC, .NET, Node.js, ODBC, PHP PDO, and the Python connector. They use TLS.",
            "Drivers are for applications you write. Snowflake Connectors integrate third-party applications and database systems.",
            "Snowsight can be reached over the public internet or through private connectivity. Private connectivity configuration is a later connectivity topic, not a requirement of this lesson.",
          ]}
        />
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          links={[
            {
              title: "Applications and tools for connecting to Snowflake",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/guides-overview-connecting",
            },
            {
              title: "Sign in to Snowflake",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/connecting",
            },
            {
              title: "Snowsight: The Snowflake web interface",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/ui-snowsight",
            },
            {
              title: "Getting started with Snowsight",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/ui-snowsight-gs",
            },
            {
              title: "Snowflake CLI",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/developer-guide/snowflake-cli",
            },
            {
              title: "Connecting through SnowSQL",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/snowsql-start",
            },
            {
              title: "Drivers",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/developer-guide/drivers",
            },
            {
              title: "Snowflake Connectors",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/connectors",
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
            "Sign in to Snowsight with an account identifier or account URL, and recall that access can use the public internet or private connectivity.",
            "State that Snowflake CLI is preferred for new command-line work and that SnowSQL is a legacy client supported on 1.5.x through 16 April 2028.",
            "List the official drivers and the fact that they secure client communications with TLS.",
            "Distinguish drivers, which you use to write applications, from Snowflake Connectors, which integrate third-party systems.",
            "Recognize common connection parameters such as account identifier, user, and authenticator values used by CLI clients.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 7.1 quiz, then continue with Lesson
          7.2 on private connectivity, account identifiers, and connection URLs.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 7.1 quiz: Drivers, Connectors, and Client Tools",
              site: "Course page",
              href: QUIZ_71,
            },
            {
              title: "Lesson 7.2: Private Connectivity, Account Identifiers, and Connection URLs",
              site: "Course page",
              href: LESSON_72,
            },
            {
              title: "Lesson 6.4 quiz: Secure Data Sharing, Listings, and Replication",
              site: "Course page",
              href: QUIZ_64,
            },
            {
              title: "Lesson 6.4: Secure Data Sharing, Listings, and Replication",
              site: "Course page",
              href: LESSON_64,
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
