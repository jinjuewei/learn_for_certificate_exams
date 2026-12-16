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
const LESSON_71 =
  "49-lesson-7-1-drivers-connectors-and-client-tools.html";
const QUIZ_71 =
  "50-quiz-7-1-drivers-connectors-and-client-tools.html";
const QUIZ_72 =
  "52-quiz-7-2-private-connectivity-account-identifiers-and-connection-urls.html";
const LESSON_73 =
  "53-lesson-7-3-partner-connect-snowpark-and-developer-connectivity.html";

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

export default function Lesson72() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 7.2: Private Connectivity, Account Identifiers, and Connection URLs"
      summary="How official account identifiers and connection URLs work, and how AWS PrivateLink, Azure Private Link, and Google Cloud Private Service Connect keep inbound traffic off the public internet."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "What this lesson covers", id: "what" },
          { label: "Preferred account identifiers", id: "identifiers" },
          { label: "Connection URLs, Client Redirect, and Okta", id: "urls" },
          { label: "Inbound private connectivity", id: "private" },
          { label: "Authorize, retrieve URLs, and configure DNS", id: "dns" },
          { label: "Clients, SSO, and blocking public access", id: "clients" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Knowledge checklist", id: "checklist" },
          { label: "Labs (inspect only)", id: "labs" },
          { label: "Official documentation", id: "docs" },
        ]}
      />

      <Section heading="What this lesson covers" id="what">
        <Text>
          Lesson 7.1 introduced Snowsight, Snowflake CLI, SnowSQL, drivers, and
          connectors, and mentioned private connectivity only at a high level.
          This lesson is the official Core-level treatment of account identifiers,
          public and private connection URLs, and inbound private connectivity to
          the Snowflake service.
        </Text>
        <Text>
          Official documentation is the source of every fact below. Do not invent
          a hostname pattern in a lab or on the exam. Read the URL Snowflake
          returns for your account, and use SYSTEM$GET_PRIVATELINK_CONFIG when
          private connectivity is actually enabled.
        </Text>
        <Callout tone="warning" lead="Shared-lab safety">
          Do not authorize, revoke, or pin private connectivity, and do not
          activate a network policy that blocks public access, in a shared
          training account. The labs in this lesson are inspect-only.
        </Callout>
      </Section>

      <Section heading="Preferred account identifiers" id="identifiers">
        <Text>
          An account identifier uniquely identifies a Snowflake account within
          your organization and across Snowflake-supported cloud platforms and
          regions. Official documentation states that the preferred identifier is
          the account name prefixed by the organization name, for example
          myorg-account123. The Snowflake-assigned account locator is still
          supported, but official documentation no longer recommends that legacy
          format.
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "root",
              label: "Account identifier formats",
              detail: "Hyphen in URLs; period in SQL; same identifier",
              series: 0,
            },
            {
              id: "url",
              label: "orgname-account_name",
              detail: "Hyphen in URLs, Snowsight, and most clients",
              series: 1,
            },
            {
              id: "sql",
              label: "orgname.account_name",
              detail: "Period in SQL statements and account object names",
              series: 1,
            },
            {
              id: "loc",
              label: "Account locator",
              detail: "Still works, but official docs no longer recommend this legacy format",
              series: 2,
            },
          ]}
          edges={[
            { from: "root", to: "url" },
            { from: "root", to: "sql" },
            {
              from: "root",
              to: "loc",
              label: "legacy",
              dashed: true,
            },
          ]}
        />
        <Table
          columns={["Use", "Preferred format", "Notes"]}
          align={["start", "start", "start"]}
          rows={[
            [
              "Account URL or Snowsight host",
              "orgname-account_name.snowflakecomputing.com",
              "Hyphen between the organization and the account name.",
            ],
            [
              "Clients, drivers, and configuration files",
              "orgname-account_name",
              "Snowflake CLI, SnowSQL, JDBC, ODBC, and similar clients.",
            ],
            [
              "SQL statements and data-sharing identifiers",
              "orgname.account_name",
              "Use a period in SQL and when a provider asks for a data-sharing account identifier.",
            ],
            [
              "Legacy locator URL",
              "account_locator[.cloud_region_id[.cloud]].snowflakecomputing.com",
              "Extra region and cloud segments are required in some regions. Discouraged for new work.",
            ],
          ]}
        />
        <Text>
          Find the current values with Snowsight Account Details, or in SQL with
          CURRENT_ORGANIZATION_NAME, CURRENT_ACCOUNT_NAME, and CURRENT_ACCOUNT
          (the locator). Official documentation also shows this construction for
          a client identifier:
        </Text>
        <SqlBlock>
          {"SELECT CURRENT_ORGANIZATION_NAME() || '-' || CURRENT_ACCOUNT_NAME();"}
        </SqlBlock>
        <Callout lead="Underscores and hyphens">
          Account names can include underscores, but they cannot include hyphens.
          If an account name includes underscores, Snowflake automatically accepts
          a second form that replaces each underscore with a hyphen. Use that
          hyphenated form for features that do not accept underscores, including
          Okta SSO and SCIM. Do not rename the account just to get the hyphenated
          URL. The hyphen between the organization name and the account name is
          the identifier separator, not a substitute for an underscore in the
          account name.
        </Callout>
        <Text>
          Official documentation also states that an account identifier should
          start with an alphabetic character, should not contain spaces, should
          not end with an underscore, and, including the organization name,
          account name, and hyphen characters, should not exceed 63 characters.
        </Text>
      </Section>

      <Section heading="Connection URLs, Client Redirect, and Okta" id="urls">
        <Text>
          Standard public URLs use the preferred account-name form, a connection
          name, or the legacy locator. If your organization uses Client Redirect,
          the name of a connection object can replace the account name so clients
          keep using one URL after failover. Find connection names with SHOW
          CONNECTIONS. Official documentation gives these private-connectivity
          counterparts, which insert the string privatelink into the host:
        </Text>
        <Table
          columns={["Form", "Private connectivity URL"]}
          align={["start", "start"]}
          rows={[
            [
              "Account name",
              "https://orgname-account_name.privatelink.snowflakecomputing.com",
            ],
            [
              "Connection name",
              "https://orgname-connection_name.privatelink.snowflakecomputing.com",
            ],
            [
              "Account locator (legacy)",
              "https://account_locator[...].privatelink.snowflakecomputing.com",
            ],
          ]}
        />
        <Text>
          When you use Okta for SSO, SCIM, or OAuth, official documentation
          requires a special account-name format if the account name contains an
          underscore: convert each underscore in the account name to a hyphen.
          Connection-name and locator URLs for Okta use the standard form.
        </Text>
      </Section>

      <Section heading="Inbound private connectivity" id="private">
        <Text>
          Official documentation states that this feature requires Business
          Critical (or higher). Your connection to Snowflake can be routed over
          the public internet or through a private IP address associated with the
          cloud platform that hosts your Snowflake account. When routing is
          through a private IP address from your VPC or VNet to the Snowflake VPC
          or VNet, that is private connectivity to the Snowflake service.
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "vpc",
              label: "Your VPC or VNet",
              series: 0,
            },
            {
              id: "pl",
              label: "AWS PrivateLink / Azure Private Link / GCP PSC",
              detail: "Inbound private path to the Snowflake service",
              series: 1,
            },
            {
              id: "sf",
              label: "Snowflake service",
              detail: "Business Critical or higher; inbound only, not UDF egress",
              series: 2,
            },
            {
              id: "pub",
              label: "Public internet URL",
              detail: "…privatelink… hostname vs the public hostname",
              series: 2,
            },
          ]}
          edges={[
            { from: "vpc", to: "pl" },
            { from: "pl", to: "sf" },
            {
              from: "vpc",
              to: "pub",
              label: "or public path",
              dashed: true,
            },
          ]}
        />
        <Table
          columns={["Cloud that hosts the Snowflake account", "Official inbound service"]}
          align={["start", "start"]}
          rows={[
            ["Amazon Web Services", "AWS PrivateLink"],
            ["Microsoft Azure", "Azure Private Link"],
            ["Google Cloud", "Google Cloud Private Service Connect"],
          ]}
        />
        <Text>
          The service you use is the one that matches the cloud platform that
          hosts the Snowflake account. Official documentation describes AWS
          PrivateLink as creating private VPC endpoints that allow direct, secure
          connectivity between your AWS VPCs and the Snowflake VPC without
          traversing the public internet. PrivateLink controls inbound
          connectivity from your network to Snowflake. Reaching private data
          sources from Snowflake (outbound) is a different feature, documented
          separately as Data Connectivity Proxy and related outbound private
          connectivity. Do not treat inbound PrivateLink as the way Snowflake
          reaches an external API.
        </Text>
        <Text>
          After private connectivity is configured, official documentation states
          that you can also use it for Snowsight, Streamlit in Snowflake, internal
          stages, some Snowflake-managed storage volumes, Snowpark Container
          Services, Native Apps, and related services. Those extra targets have
          their own setup steps. The Core exam emphasis is the service URL, the
          edition requirement, DNS, and the difference between public and private
          hostnames.
        </Text>
      </Section>

      <Section heading="Authorize, retrieve URLs, and configure DNS" id="dns">
        <Text>
          Official cloud-specific topics describe a self-service authorization
          flow that uses the ACCOUNTADMIN role and system functions such as
          SYSTEM$AUTHORIZE_PRIVATELINK, SYSTEM$GET_PRIVATELINK, and
          SYSTEM$REVOKE_PRIVATELINK, with cloud-specific arguments (for example a
          12-digit AWS account ID and a federated token on AWS). After
          authorization, call SYSTEM$GET_PRIVATELINK_CONFIG to retrieve the
          private connectivity values your network team must use.
        </Text>
        <BulletList
          items={[
            "privatelink-account-url is the URL to connect to the account using AWS PrivateLink, Azure Private Link, or Google Cloud Private Service Connect. Official documentation tells you to use it to create a CNAME for DNS resolution.",
            "regionless-privatelink-account-url is the regionless private URL form of the preferred organization-account identifier.",
            "snowsight-privatelink-url and regionless-snowsight-privatelink-url are the Snowsight and Marketplace private URLs, including a regionless organization form.",
            "privatelink-internal-stage is the endpoint for private connectivity to internal stages when that feature is enabled.",
            "On AWS, privatelink-vpce-id is the value used when you create the VPC endpoint in your AWS environment.",
          ]}
        />
        <Text>
          Official documentation is explicit: using private connectivity requires
          updating DNS records to include the private connectivity URL. Your DNS
          must resolve those hostnames to private IP addresses in your VPC or
          VNet. If the records resolve to public IP addresses, the configuration
          is not correct. Snowflake is not responsible for creating the cloud
          endpoints, security group rules, or DNS records; if those fail, official
          documentation directs you to the cloud provider's support.
        </Text>
        <Callout lead="Hostnames and ports that clients need">
          SYSTEM$ALLOWLIST returns the hostnames and ports to allow for standard
          public connectivity. SYSTEM$ALLOWLIST_PRIVATELINK returns the
          corresponding hostnames and ports for private connectivity. Official AWS
          documentation also tells you to allow port 443 for Snowflake traffic and
          port 80 for the OCSP cache server. After you configure private
          connectivity, official documentation recommends SnowCD with the
          privatelink allowlist before you rely on the private account URL.
        </Callout>
      </Section>

      <Section heading="Clients, SSO, and blocking public access" id="clients">
        <Text>
          For most Snowflake clients, official documentation says you specify the
          account identifier with the privatelink segment, in the form
          account_identifier.privatelink, and Snowflake concatenates
          snowflakecomputing.com to build the hostname. For the Spark connector
          and the ODBC and JDBC drivers, specify the entire hostname. Snowsight
          uses the dedicated Snowsight private URLs from
          SYSTEM$GET_PRIVATELINK_CONFIG, not only the account service URL.
        </Text>
        <Text>
          Official documentation states that Snowflake supports SSO and Client
          Redirect with private connectivity, and that you can replicate data from
          a source account to a target account regardless of whether Tri-Secret
          Secure or private connectivity is enabled in the target account.
        </Text>
        <Text>
          After you test private connectivity, official documentation recommends
          optionally blocking public access by activating a network policy that
          allows only the CIDR ranges that should reach Snowflake, including an
          IPv6 network rule if your organization uses IPv6. That step is
          recommended, not automatic. Enabling PrivateLink does not by itself
          close the public URL. Never activate that kind of policy in a shared
          lab.
        </Text>
      </Section>

      <Section heading="Exam tips and traps" id="exam-tips">
        <BulletList
          items={[
            "Preferred identifier is orgname-account_name (hyphen) in URLs and clients, and orgname.account_name (period) in SQL and for data-sharing identifiers.",
            "The account locator still works, but official documentation discourages it for new work. Locator URLs sometimes need extra region and cloud segments; AWS US West (Oregon) is a documented exception that needs no extra segments.",
            "Private URLs insert privatelink before snowflakecomputing.com. Missing that segment is a common exam trap.",
            "AWS PrivateLink, Azure Private Link, and Google Cloud Private Service Connect require Business Critical or higher, and you use the service that matches the cloud that hosts the account.",
            "PrivateLink is inbound to Snowflake. It is not the feature that lets a Snowflake UDF call an external API.",
            "Authorization and URL retrieval are not enough. DNS must resolve the private hostnames to private IPs.",
            "SYSTEM$ALLOWLIST is the public hostname list. SYSTEM$ALLOWLIST_PRIVATELINK is the private list. Do not mix them.",
            "Okta cannot use underscores in the account-name URL; use the hyphenated form Snowflake already accepts.",
          ]}
        />
      </Section>

      <Section heading="Knowledge checklist" id="checklist">
        <BulletList
          items={[
            "I can construct the preferred account identifier and explain when to use a hyphen, a period, or the legacy locator.",
            "I can write the public and private account URL patterns, including a Client Redirect connection name.",
            "I can name the inbound private-connectivity service for AWS, Azure, and Google Cloud, and I know the Business Critical edition requirement.",
            "I know why SYSTEM$GET_PRIVATELINK_CONFIG, DNS CNAMEs, and SYSTEM$ALLOWLIST_PRIVATELINK exist, and I will not enable them in a shared lab.",
          ]}
        />
      </Section>

      <Section heading="Labs (inspect only)" id="labs">
        <Section heading="Lab 1: Read the identifiers for this account">
          <Text>
            In a Snowsight worksheet, run the following statements and write down
            the preferred client identifier, the SQL/data-sharing form, and the
            locator. Compare them with Account Details in Snowsight if you have
            access to that dialog.
          </Text>
          <SqlBlock>
            {"SELECT CURRENT_ORGANIZATION_NAME() AS org_name,\n       CURRENT_ACCOUNT_NAME() AS account_name,\n       CURRENT_ORGANIZATION_NAME() || '-' || CURRENT_ACCOUNT_NAME() AS client_identifier,\n       CURRENT_ORGANIZATION_NAME() || '.' || CURRENT_ACCOUNT_NAME() AS sql_or_share_identifier,\n       CURRENT_ACCOUNT() AS account_locator,\n       CURRENT_REGION() AS snowflake_region;\n\nSHOW REGIONS;"}
          </SqlBlock>
        </Section>
        <Section heading="Lab 2: Inspect allowlist hostnames, but do not change network setup">
          <Text>
            If your role can call it, run SYSTEM$ALLOWLIST and look for SNOWFLAKE_DEPLOYMENT,
            OCSP, and Snowsight hostnames. If SYSTEM$ALLOWLIST_PRIVATELINK or
            SYSTEM$GET_PRIVATELINK_CONFIG returns an error, that usually means
            private connectivity is not enabled for this account. Do not try to
            authorize it here.
          </Text>
          <SqlBlock>
            {"SELECT SYSTEM$ALLOWLIST();\n\n-- Only informative if private connectivity is already enabled:\n-- SELECT SYSTEM$ALLOWLIST_PRIVATELINK();\n-- USE ROLE ACCOUNTADMIN;\n-- SELECT SYSTEM$GET_PRIVATELINK_CONFIG();"}
          </SqlBlock>
        </Section>
      </Section>

      <Section heading="Read more in the Snowflake docs" id="docs">
        <LinkCards
          links={[
            {
              title: "Account identifiers",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/admin-account-identifier",
            },
            {
              title: "Connecting to your accounts",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/organizations-connect",
            },
            {
              title: "Private connectivity for inbound network traffic",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/private-connectivity-inbound",
            },
            {
              title: "AWS PrivateLink and Snowflake",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/admin-security-privatelink",
            },
            {
              title: "Azure Private Link and Snowflake",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/privatelink-azure",
            },
            {
              title: "Google Cloud Private Service Connect and Snowflake",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/private-service-connect-google",
            },
            {
              title: "SYSTEM$GET_PRIVATELINK_CONFIG",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/system_get_privatelink_config",
            },
            {
              title: "Allowing host names",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/hostname-allowlist",
            },
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 7.2 quiz, then continue with
          Lesson 7.3 on Partner Connect, Snowpark, the SQL API, Notebooks, and
          Streamlit.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 7.2 quiz: Private Connectivity, Account Identifiers, and Connection URLs",
              site: "Course page",
              href: QUIZ_72,
            },
            {
              title: "Lesson 7.3: Partner Connect, Snowpark, and Developer Connectivity",
              site: "Course page",
              href: LESSON_73,
            },
            {
              title: "Lesson 7.1 quiz: Drivers, Connectors, and Client Tools",
              site: "Course page",
              href: QUIZ_71,
            },
            {
              title: "Lesson 7.1: Drivers, Connectors, and Client Tools",
              site: "Course page",
              href: LESSON_71,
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
