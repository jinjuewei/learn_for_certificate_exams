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
const LESSON_63 =
  "45-lesson-6-3-encryption-masking-row-access-and-tagging.html";
const QUIZ_63 =
  "46-quiz-6-3-encryption-masking-row-access-and-tagging.html";
const QUIZ_64 =
  "48-quiz-6-4-secure-data-sharing-listings-and-replication.html";
const LESSON_71 =
  "49-lesson-7-1-drivers-connectors-and-client-tools.html";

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

export default function Lesson64() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 6.4: Secure Data Sharing, Listings, and Replication"
      summary="Module 6, Lesson 4. Intermediate, about 90–120 minutes including labs. Secure Data Sharing, reader accounts, listings and Marketplace, cross-region fulfillment, and replication or failover groups."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "Sharing without copying data", id: "what" },
          { label: "Shares, providers, and consumers", id: "shares" },
          { label: "Listings, Marketplace, and auto-fulfillment", id: "listings" },
          { label: "Replication and failover", id: "replication" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 6 · Lesson 4 · Secure Data Sharing, listings, and replication">
        This lesson finishes Module 6 collaboration topics: how providers share
        objects without copying data, when to use a listing or the Marketplace,
        how reader accounts work, and how replication and failover relate to
        cross-region sharing and business continuity. Official documentation is the
        primary source.
      </Callout>

      <Section heading="Sharing without copying data" id="what">
        <Text>
          Official Secure Data Sharing documentation states that no actual data is
          copied or transferred between accounts. All sharing uses Snowflake's services
          layer and metadata store. Shared data does not take up storage in a consumer
          account and does not contribute to the consumer's monthly storage charges.
          The only charges to consumers are for the compute resources, meaning virtual
          warehouses, used to query the imported data. Providers continue to pay for
          storage of the data they share.
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "prov",
              label: "Provider account",
              detail: "Pays storage; creates the share; data is not copied",
              series: 0,
            },
            {
              id: "share",
              label: "Share or listing",
              detail: "Direct shares are same-region; cross-region uses listings or replication",
              series: 1,
            },
            {
              id: "cons",
              label: "Consumer account",
              detail: "Pays compute to query; one database per share; objects are read-only",
              series: 2,
            },
            {
              id: "reader",
              label: "Reader account",
              detail: "Created, owned, and paid for by the provider",
              series: 2,
            },
          ]}
          edges={[
            { from: "prov", to: "share" },
            { from: "share", to: "cons" },
            { from: "share", to: "reader" },
          ]}
        />
        <Text>
          All database objects shared between accounts are read-only. Consumers cannot
          modify or delete shared objects or change data in shared tables. Access is
          near-instantaneous because nothing is copied. New objects added to a share,
          and updates to existing objects, become immediately available to consumers.
          Access to a share, or to any object in a share, can be revoked at any time.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "About Secure Data Sharing",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-sharing-intro",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Shares, providers, and consumers" id="shares">
        <Text>
          A share is a named Snowflake object that encapsulates everything required to
          share a database. The provider account creates the share, grants privileges on
          selected objects (directly or through a database role), and adds one or more
          consumer accounts. Official documentation allows sharing data from multiple
          databases, as long as those databases belong to the same account.
        </Text>
        <Text>
          The consumer creates a database from the share and then grants access to that
          database with ordinary RBAC in the consumer account. Official documentation
          states that you can consume as many shares as you want, but you can create only
          one database per share.
        </Text>
        <Text>
          Official options for sharing include a listing, which offers a share plus
          metadata as a data product; a direct share, which shares specific objects to
          another account in your region; a Data Exchange, which offers a share to a
          managed group of accounts; and a clean room. You can convert a direct share to
          a listing.
        </Text>
        <Callout tone="info" lead="Reader accounts">
          Data sharing is supported between Snowflake accounts. If a consumer does not
          have a Snowflake account, official documentation lets the provider create a
          reader account. Each reader account belongs to the provider that created it.
          The provider owns and pays for the account. A reader account can consume data
          only from that provider. Users in a reader account can query imported data but
          cannot perform DML tasks allowed in a full account, such as data loading,
          insert, update, and similar operations.
        </Callout>
        <SqlBlock>
          {`-- Provider-side pattern (syntax). Do not add unexpected consumer accounts.

-- CREATE SHARE sales_share;
-- GRANT USAGE ON DATABASE sales_db TO SHARE sales_share;
-- GRANT USAGE ON SCHEMA sales_db.public TO SHARE sales_share;
-- GRANT SELECT ON TABLE sales_db.public.orders TO SHARE sales_share;
-- ALTER SHARE sales_share ADD ACCOUNTS = consumer_org.consumer_account;

-- Consumer-side pattern:
-- CREATE DATABASE sales_from_share FROM SHARE provider_org.provider_account.sales_share;

SHOW SHARES;`}
        </SqlBlock>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "About Secure Data Sharing",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-sharing-intro",
              },
              {
                title: "Manage reader accounts",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/data-sharing-reader-create",
              },
              {
                title: "CREATE SHARE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-share",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Listings, Marketplace, and auto-fulfillment" id="listings">
        <Text>
          Official documentation recommends a listing when you want to share across
          regions, offer data publicly on the Snowflake Marketplace, charge for access,
          include metadata such as descriptions and sample queries, or view consumer
          usage metrics. A direct share works only with accounts in the same region.
        </Text>
        <Text>
          To share with accounts in other regions or on other cloud platforms, official
          documentation points to a listing with Cross-Cloud Auto-fulfillment, or to
          replicating databases and shares and then sharing the secondary objects. Auto-
          fulfillment automatically fulfills a data product to other regions when there
          is consumer demand, instead of requiring you to manage every target region by
          hand.
        </Text>
        <Text>
          Providers of private listings, Data Exchange listings, or Marketplace listings
          can access official usage metrics about how consumer accounts use the listing.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Auto-fulfillment for listings",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/collaboration/provider-listings-auto-fulfillment",
              },
              {
                title: "Share data securely across regions and cloud platforms",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/secure-data-sharing-across-regions-platforms",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Replication and failover" id="replication">
        <Text>
          Official account-replication documentation lets you replicate objects from a
          source account to one or more target accounts in the same organization.
          Replicated objects in each target account are secondary objects, replicas of
          the primary objects. Replication is supported across regions and across cloud
          platforms.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "pri",
              label: "Primary account / group",
              detail: "Replication groups: all editions. Failover groups: Business Critical+",
              series: 0,
            },
            {
              id: "sec",
              label: "Secondary (replica)",
              detail: "Read-only until it is promoted",
              series: 1,
            },
            {
              id: "fail",
              label: "Failover / promote",
              detail: "Cannot replicate a database created from a share",
              series: 2,
            },
          ]}
          edges={[
            { from: "pri", to: "sec", label: "replicate" },
            { from: "sec", to: "fail" },
          ]}
        />
        <Text>
          A replication group is a defined collection of objects that is replicated as a
          unit and provides read-only access to those objects in the target account. A
          failover group is a replication group that can also fail over. When a secondary
          failover group is promoted to primary, read-write access is available. You can
          promote any target account in the group's allowed-account list.
        </Text>
        <Table
          columns={["Official feature", "Standard / Enterprise", "Business Critical / VPS"]}
          rows={[
            ["Database replication", "Available", "Available"],
            ["Share replication", "Available", "Available"],
            ["Replication group (databases and shares)", "Available", "Available"],
            ["Replication of other account objects, such as users, roles, warehouses, and network policies", "Not in the official Standard or Enterprise columns", "Available"],
            ["Failover group", "Not in the official Standard or Enterprise columns", "Available"],
          ]}
        />
        <Text>
          Official documentation also notes important limits: databases created from
          shares cannot be replicated, and replication of inbound shares from providers
          is not supported. Failover groups can be created only in a Business Critical
          Edition (or higher) account and can be replicated only to Business Critical (or
          higher) accounts. If you try to replicate from a Business Critical account to a
          lower edition, Snowflake displays an error unless an account administrator
          overrides that behavior with IGNORE EDITION CHECK, and that override applies
          only in the official scenarios described for replication groups, not as a way
          to place a failover group on a lower edition.
        </Text>
        <Text>
          Listing failover support is a Business Critical feature and, officially, is
          available only for listings that have auto-fulfillment enabled. Official
          documentation states that this BCDR path is not supported for draft listings,
          stage-backed listings, paid listings, listings without auto-fulfillment, or
          Snowflake Native App listings.
        </Text>
        <SqlBlock>
          {`-- Inspect existing groups. Creating them requires privileges and, for failover, Business Critical Edition.

SHOW REPLICATION GROUPS;

SHOW FAILOVER GROUPS;

-- Example pattern, not a lab you must run:
-- CREATE REPLICATION GROUP my_rg
--   OBJECT_TYPES = DATABASES, SHARES
--   ALLOWED_DATABASES = sales_db
--   ALLOWED_SHARES = sales_share
--   ALLOWED_ACCOUNTS = myorg.my_target_account;`}
        </SqlBlock>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Introduction to replication and failover across multiple accounts",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/account-replication-intro",
              },
              {
                title: "CREATE REPLICATION GROUP",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-replication-group",
              },
              {
                title: "CREATE FAILOVER GROUP",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-failover-group",
              },
              {
                title: "Listing support in Business Continuity and Disaster Recovery",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/collaboration/listings-bcdr",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Callout tone="info" lead="What you need">
          Inspect shares and replication objects. Do not add unexpected accounts to a
          share, and do not create a failover group unless you own the accounts and the
          edition supports it.
        </Callout>
        <Section heading="Lab 1 — Inspect shares">
          <SqlBlock>
            {`SHOW SHARES;

-- If a share is visible, you can describe it:
-- DESCRIBE SHARE my_share;`}
          </SqlBlock>
        </Section>
        <Section heading="Lab 2 — Inspect replication and failover groups">
          <SqlBlock>
            {`SHOW REPLICATION GROUPS;

SHOW FAILOVER GROUPS;`}
          </SqlBlock>
        </Section>
      </Section>

      <Section heading="Exam tips and traps" id="exam-tips">
        <BulletList
          items={[
            "Secure Data Sharing does not copy data. Consumers pay compute to query it, not storage for the shared data. Shared objects are read-only.",
            "A consumer can create only one database per share.",
            "A direct share works only in the same region. Cross-region or cross-cloud sharing uses a listing with auto-fulfillment, or replication of databases and shares.",
            "Reader accounts are created, owned, and paid for by the provider. They can consume only that provider's data, and users cannot load or modify data.",
            "Use a listing when you need cross-region sharing, Marketplace presence, pricing, richer metadata, or consumer usage metrics.",
            "Database and share replication, and replication groups for those objects, are available on all editions. Failover groups and replication of other account objects require Business Critical Edition or higher.",
            "You cannot replicate a database that was created from a share, and you cannot replicate inbound shares.",
            "A failover group's secondary is read-only until you promote it to primary.",
          ]}
        />
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          links={[
            {
              title: "About Secure Data Sharing",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-sharing-intro",
            },
            {
              title: "Manage reader accounts",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/data-sharing-reader-create",
            },
            {
              title: "CREATE SHARE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-share",
            },
            {
              title: "Auto-fulfillment for listings",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/collaboration/provider-listings-auto-fulfillment",
            },
            {
              title: "Share data securely across regions and cloud platforms",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/secure-data-sharing-across-regions-platforms",
            },
            {
              title: "Introduction to replication and failover across multiple accounts",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/account-replication-intro",
            },
            {
              title: "CREATE REPLICATION GROUP",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-replication-group",
            },
            {
              title: "CREATE FAILOVER GROUP",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-failover-group",
            },
            {
              title: "Listing support in Business Continuity and Disaster Recovery",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/collaboration/listings-bcdr",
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
            "Explain that Secure Data Sharing uses metadata, copies no data, is read-only, and bills consumers for compute only.",
            "Describe the provider and consumer workflow, including one database per share and the ability to revoke access.",
            "Contrast direct shares, listings, Marketplace, and reader accounts.",
            "Choose auto-fulfillment or database and share replication for cross-region or cross-cloud sharing.",
            "Distinguish replication groups from failover groups, including official edition requirements and the promote-to-primary step.",
            "Recall that databases created from shares, and inbound shares, are not replicated.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 6.4 quiz. Module 6 ends here. Module 7
          begins with Lesson 7.1 on drivers, connectors, and client tools.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 6.4 quiz: Secure Data Sharing, Listings, and Replication",
              site: "Course page",
              href: QUIZ_64,
            },
            {
              title: "Lesson 7.1: Drivers, Connectors, and Client Tools",
              site: "Course page",
              href: LESSON_71,
            },
            {
              title: "Lesson 6.3 quiz: Encryption, Masking, Row Access, and Tagging",
              site: "Course page",
              href: QUIZ_63,
            },
            {
              title: "Lesson 6.3: Encryption, Masking, Row Access, and Tagging",
              site: "Course page",
              href: LESSON_63,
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
