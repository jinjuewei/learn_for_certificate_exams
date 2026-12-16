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
const LESSON_21 =
  "07-lesson-2-1-account-and-object-hierarchy.html";
const QUIZ_22 =
  "10-quiz-2-2-users-roles-and-access-control.html";
const LESSON_23 =
  "11-lesson-2-3-warehouse-configuration.html";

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

export default function Lesson22() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 2.2: Users, Roles, and Access Control"
      summary="Module 2, Lesson 2. Intermediate, about 90–120 minutes including labs. How Snowflake combines DAC and RBAC, how system and custom roles work, and how privileges, role hierarchies, primary and secondary roles, managed access schemas, and future grants control access."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "The access control framework", id: "framework" },
          { label: "Securable objects, roles, and privileges", id: "concepts" },
          { label: "System-defined roles", id: "system-roles" },
          { label: "Role hierarchy and privilege inheritance", id: "hierarchy" },
          { label: "Privileges needed to use objects", id: "usage" },
          { label: "Primary and secondary roles", id: "primary-secondary" },
          { label: "Custom roles and recommended design", id: "custom" },
          { label: "Managed access schemas and future grants", id: "managed-future" },
          { label: "Using ACCOUNTADMIN carefully", id: "accountadmin" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 2 · Lesson 2 · Users, roles, and grants">
        Lesson 2.1 covered the containers: organization, account, database, and
        schema. This lesson covers who can do what inside those containers.
        Official access-control documentation is the primary source. Later Module
        2 lessons return to warehouse configuration and costs in more operational
        detail.
      </Callout>

      <Section heading="The access control framework" id="framework">
        <Text>
          Official documentation describes Snowflake's access control as a
          combination of models:
        </Text>
        <BulletList
          items={[
            "Discretionary Access Control (DAC): each object has an owner, who can in turn grant access to that object.",
            "Role-based Access Control (RBAC): access privileges are assigned to roles, which are in turn assigned to users.",
            "User-based Access Control (UBAC): privileges can also be assigned directly to users. Access control considers those direct user grants only when USE SECONDARY ROLES is set to ALL.",
          ]}
        />
        <Text>
          Usually you manage access with RBAC. Official best-practice guidance
          treats RBAC as the foundation for production and enterprise governance
          because it scales and centralizes control. UBAC is documented as a
          complement for narrower cases such as private development and
          collaboration, for example while building Streamlit applications.
          Privileges assigned directly to users are only effective when the user
          has all secondary roles enabled.
        </Text>
        <Callout lead="No super-user or super-role">
          Official documentation states that there is no concept of a super-user
          or super-role that can bypass authorization checks. All access requires
          appropriate privileges, including for ACCOUNTADMIN.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Overview of Access Control",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-access-control-overview",
              },
              {
                title: "Comparing RBAC with UBAC",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-access-control-considerations",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Securable objects, roles, and privileges" id="concepts">
        <Text>
          Four ideas appear throughout this lesson:
        </Text>
        <BulletList
          items={[
            "A securable object is an entity to which access can be granted. Unless allowed by a grant, access is denied.",
            "A role is an entity to which privileges can be granted. Roles can be assigned to users or to other roles.",
            "A privilege is a defined level of access to an object, such as USAGE, SELECT, or OWNERSHIP.",
            "A user is a Snowflake identity, for a person or a service. Privileges can also be granted directly to a user.",
          ]}
        />
        <Text>
          To own an object means a role has the OWNERSHIP privilege on it. Each
          securable object is owned by a single role, which by default is the
          role used to create the object. GRANT OWNERSHIP transfers ownership to
          another role, including to a database role.
        </Text>
        <Text>
          In a regular schema, the owner role has all privileges on the object by
          default, including the ability to grant or revoke privileges on that
          object. In a managed access schema, object owners lose the ability to
          make grant decisions. Only the schema owner, or a role with the MANAGE
          GRANTS privilege, can grant privileges on objects in that schema.
        </Text>
        <Text>
          Official documentation also distinguishes role types by scope. Account
          roles can receive privileges on any object in the account and can be
          activated in a session. Database roles are limited to a single
          database and cannot be activated directly; grant them to an account
          role first. Instance roles and application roles are specialized and
          are also activated through account roles rather than directly.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Overview of Access Control",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-access-control-overview",
              },
              {
                title: "Access control privileges",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-access-control-privileges",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="System-defined roles" id="system-roles">
        <Text>
          A small set of system-defined roles exists in every account. They
          cannot be dropped, and the privileges Snowflake grants to them cannot
          be revoked. Additional privileges can be granted to these roles, but
          official documentation does not recommend mixing account-management
          privileges and entity-specific privileges in the same role. Grant the
          extra privileges to a custom role instead, and assign that custom role
          to the system-defined role if needed.
        </Text>
        <Text>
          ORGADMIN, and GLOBALORGADMIN in the organization account, sit outside
          the account-level tree and are not inherited through it:
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "org",
              label: "ORGADMIN",
              detail: "Organization-level; moving to GLOBALORGADMIN",
              series: 2,
            },
          ]}
          edges={[]}
        />
        <Text>
          Inside an account, the official default hierarchy is:
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "aa",
              label: "ACCOUNTADMIN",
              detail: "Most powerful account role, but not a superuser",
              series: 0,
            },
            {
              id: "sa",
              label: "SECURITYADMIN",
              detail: "Users, roles, and MANAGE GRANTS",
              series: 0,
            },
            {
              id: "sys",
              label: "SYSADMIN",
              detail: "Creates and owns objects in the account",
              series: 1,
            },
            {
              id: "ua",
              label: "USERADMIN",
              detail: "Users and roles it owns",
              series: 1,
            },
            {
              id: "custom",
              label: "Custom roles",
              detail: "Grant the top custom role to SYSADMIN",
              series: 1,
            },
            {
              id: "pub",
              label: "PUBLIC",
              detail: "Automatically granted to every user and role",
              series: 2,
            },
          ]}
          edges={[
            { from: "aa", to: "sa" },
            { from: "aa", to: "sys" },
            { from: "sa", to: "ua" },
            { from: "sys", to: "custom" },
            {
              from: "ua",
              to: "pub",
              label: "not inherited",
              dashed: true,
            },
            {
              from: "custom",
              to: "pub",
              dashed: true,
            },
          ]}
        />
        <Table
          columns={["Role", "Official purpose"]}
          rows={[
            [
              "GLOBALORGADMIN",
              "Organization Administrator. Performs organization-level tasks such as managing the lifecycle of accounts and viewing organization-level usage. Exists only in the organization account",
            ],
            [
              "ORGADMIN",
              "Can manage organization-level operations from a regular account. Official documentation states that ORGADMIN will be phased out in a future release, and encourages using GLOBALORGADMIN instead. ORGADMIN is not part of the system role hierarchy described below",
            ],
            [
              "ACCOUNTADMIN",
              "Account Administrator. Encapsulates SYSADMIN and SECURITYADMIN. It is the top-level role in the system and should be granted only to a limited, controlled number of users",
            ],
            [
              "SECURITYADMIN",
              "Security Administrator. Can manage any object grant globally, and can create, monitor, and manage users and roles. It is granted MANAGE GRANTS. It inherits USERADMIN privileges because USERADMIN is granted to SECURITYADMIN",
            ],
            [
              "USERADMIN",
              "User and Role Administrator. Is granted CREATE USER and CREATE ROLE, and can manage users and roles that it owns",
            ],
            [
              "SYSADMIN",
              "System Administrator. Has privileges to create warehouses and databases and other objects. If custom roles are assigned to SYSADMIN as recommended, SYSADMIN can also grant privileges on those objects to other roles",
            ],
            [
              "PUBLIC",
              "A pseudo-role automatically granted to every user and every role. It can own objects, but objects it owns are available to every other user and role in the account",
            ],
          ]}
        />
        <Text>
          MANAGE GRANTS lets SECURITYADMIN grant and revoke privileges. Official
          documentation is explicit that this privilege does not, by itself, let
          SECURITYADMIN create objects. Creating a database role, for example,
          still requires CREATE DATABASE ROLE as well.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "System-defined roles",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-access-control-overview",
              },
              {
                title: "Organization administrators",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/organization-administrators",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Role hierarchy and privilege inheritance" id="hierarchy">
        <Text>
          Roles can be granted to other roles, which creates a hierarchy. The
          privileges associated with a role are inherited by any roles above that
          role in the hierarchy. Official documentation uses this scenario:
        </Text>
        <NumberedList
          items={[
            "Role 3 is granted to Role 2.",
            "Role 2 is granted to Role 1.",
            "Role 1 is granted to User 1.",
          ]}
        />
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "u1",
              label: "User 1",
              kind: "person",
              detail: "Inherits A, B, and C",
            },
            {
              id: "r1",
              label: "Role 1",
              detail: "Privilege A, plus B and C by inheritance",
              series: 0,
            },
            {
              id: "r2",
              label: "Role 2",
              detail: "Privilege B, plus C by inheritance",
              series: 1,
            },
            {
              id: "r3",
              label: "Role 3",
              detail: "Privilege C",
              series: 2,
            },
          ]}
          edges={[
            { from: "r3", to: "r2", label: "granted to" },
            { from: "r2", to: "r1", label: "granted to" },
            { from: "r1", to: "u1", label: "granted to" },
          ]}
        />
        <Text>
          Then Role 2 inherits Privilege C from Role 3, Role 1 inherits
          Privileges B and C, and User 1 has all three privileges when Role 1 is
          active, including inherited privileges.
        </Text>
        <Text>
          The default system hierarchy is: USERADMIN is granted to SECURITYADMIN,
          and both SECURITYADMIN and SYSADMIN are granted to ACCOUNTADMIN.
          ORGADMIN is a separate system role and is not included in that
          hierarchy.
        </Text>
        <Callout lead="Ownership of a role is not inheritance">
          A role owner, meaning the role that has the OWNERSHIP privilege on
          another role, does not inherit the privileges of the owned role.
          Privilege inheritance is possible only within a role hierarchy, which
          is created by granting one role to another role.
        </Callout>
        <Text>
          Database roles can be granted to other database roles in the same
          database, and the highest-level database roles are then granted to
          account roles. Account roles cannot be granted to database roles.
          Granting a database role to an account role implicitly grants USAGE on
          the database that contains that database role.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Role hierarchy and privilege inheritance",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-access-control-overview",
              },
              {
                title: "GRANT ROLE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/grant-role",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Privileges needed to use objects" id="usage">
        <Text>
          All securable database objects sit in a schema, and the schema sits in
          a database. Official best-practice documentation states that, in
          addition to privileges on the object itself, users must be granted
          USAGE or any other privilege on the container database and schema.
        </Text>
        <Text>
          To query mydb.myschema.mytable, a user needs at least:
        </Text>
        <Table
          columns={["Object", "Minimum privilege"]}
          rows={[
            ["Database mydb", "USAGE"],
            ["Schema myschema", "USAGE"],
            ["Table mytable", "SELECT"],
          ]}
        />
        <Text>
          To actually run a query, the role also needs USAGE on a warehouse,
          because the warehouse supplies the compute. Official configuration
          documentation repeats this warehouse requirement alongside the database
          and schema USAGE grants.
        </Text>
        <SqlBlock>{`GRANT USAGE ON WAREHOUSE CORE_LEARN_WH TO ROLE analyst;
GRANT USAGE ON DATABASE CORE_LEARN_DB TO ROLE analyst;
GRANT USAGE ON SCHEMA CORE_LEARN_DB.LAB TO ROLE analyst;
GRANT SELECT ON TABLE CORE_LEARN_DB.LAB.TAXI_LARGE TO ROLE analyst;`}</SqlBlock>
        <Text>
          Those statements are the documented pattern. Run them only if your
          current role can manage grants and the analyst role already exists.
          SHOW commands that list objects in a database or schema, such as SHOW
          TABLES IN SCHEMA, still require USAGE on the containing database and
          schema.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Accessing database objects",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-access-control-considerations",
              },
              {
                title: "GRANT privileges to a role",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/grant-privilege",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Primary and secondary roles" id="primary-secondary">
        <Text>
          Every active session has exactly one current role, also called the
          primary role. When a session starts:
        </Text>
        <NumberedList
          items={[
            "If a role was specified in the connection and that role has already been granted to the user, it becomes the current role.",
            "Otherwise, if the user has a default role, that role becomes current.",
            "If no role was specified and no default role is set, the system role PUBLIC is used.",
          ]}
        />
        <Text>
          A set of secondary roles can also be activated. The user can then
          perform SQL actions using the aggregate privileges of the primary role
          and the secondary roles, including privileges inherited through those
          role hierarchies. A session can activate any number of secondary roles,
          but it has exactly one primary role at a time. Database roles cannot be
          primary or secondary roles.
        </Text>
        <SqlBlock>{`SELECT CURRENT_ROLE(), CURRENT_SECONDARY_ROLES();

USE ROLE SYSADMIN;              -- only if this role has been granted to you
USE SECONDARY ROLES ALL;        -- all roles granted to the current user
-- USE SECONDARY ROLES NONE;    -- authorization comes only from the primary role`}</SqlBlock>
        <Text>
          Official authorization rules are not the same for every statement:
        </Text>
        <BulletList
          items={[
            "Authorization to execute CREATE statements comes from the primary role only. When an object is created, ownership is set to the currently active primary role.",
            "When you create an object that requires one or more privileges to use, only the primary role and the roles it inherits are considered when searching for those grants.",
            "For any other SQL action, such as querying a table, privileges granted to the primary role, secondary roles, or inherited roles can authorize the action.",
          ]}
        />
        <Text>
          USE ROLE changes the primary role. USE SECONDARY ROLES ALL, NONE, or a
          list of role names changes the secondary set. CURRENT_ROLE and
          CURRENT_SECONDARY_ROLES show the current settings. Secondary roles are
          especially useful for operations such as cross-database joins, which
          would otherwise require creating a parent role that unites the needed
          privileges.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "USE ROLE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/use-role",
              },
              {
                title: "USE SECONDARY ROLES",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/use-secondary-roles",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Custom roles and recommended design" id="custom">
        <Text>
          Custom account roles can be created by USERADMIN, or by a higher role,
          or by any role granted CREATE ROLE. Custom database roles can be created
          by the database owner. A newly created role is not assigned to any user
          and is not granted to any other role.
        </Text>
        <Text>
          Official guidance is to create a hierarchy of custom roles and grant
          the top-most custom role to SYSADMIN. That structure lets system
          administrators manage warehouses and database objects, while user and
          role management stays with USERADMIN. If a custom role is not assigned
          to SYSADMIN through a hierarchy, system administrators cannot manage
          the objects owned by that role. Only roles granted MANAGE GRANTS, which
          by default is SECURITYADMIN, can view those objects and modify their
          access grants. By default, not even ACCOUNTADMIN can modify or drop
          objects created by an isolated custom role until that role is granted
          into a hierarchy that ACCOUNTADMIN inherits, or until MANAGE GRANTS is
          used.
        </Text>
        <Text>
          A common design uses access roles that hold object privileges, then
          grants those access roles to functional roles that match business jobs.
          The functional roles are granted to users, and the highest functional
          roles are granted to SYSADMIN. There is no technical difference between
          an access role and a functional role; the difference is how you use
          them logically.
        </Text>
        <SqlBlock>{`-- Pattern only: run these statements solely if you have CREATE ROLE
-- and MANAGE GRANTS (or equivalent) and you intend to keep the new role.

CREATE ROLE taxi_reader
  COMMENT = 'Read-only access to CORE_LEARN_DB.LAB taxi data';

GRANT USAGE ON WAREHOUSE CORE_LEARN_WH TO ROLE taxi_reader;
GRANT USAGE ON DATABASE CORE_LEARN_DB TO ROLE taxi_reader;
GRANT USAGE ON SCHEMA CORE_LEARN_DB.LAB TO ROLE taxi_reader;
GRANT SELECT ON TABLE CORE_LEARN_DB.LAB.TAXI_LARGE TO ROLE taxi_reader;

GRANT ROLE taxi_reader TO ROLE SYSADMIN;
-- GRANT ROLE taxi_reader TO USER my_user;`}</SqlBlock>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Creating custom roles",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-access-control-configure",
              },
              {
                title: "CREATE ROLE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-role",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Managed access schemas and future grants" id="managed-future">
        <Text>
          In a regular schema, object owners can grant privileges on their
          objects. A managed access schema centralizes that decision. Create one
          with CREATE SCHEMA ... WITH MANAGED ACCESS, or convert an existing
          schema with ALTER SCHEMA ... ENABLE MANAGED ACCESS. ALTER SCHEMA ...
          DISABLE MANAGED ACCESS turns it back into a regular schema.
        </Text>
        <Table
          columns={["Role", "Can grant in a regular schema?", "Can grant in a managed access schema?"]}
          rows={[
            ["SYSADMIN, by itself", "No", "No"],
            ["SECURITYADMIN or higher", "Yes", "Yes"],
            ["Database owner, by itself", "No", "No"],
            ["Schema owner", "No", "Yes"],
            ["Object owner", "Yes", "No"],
            ["Any role with MANAGE GRANTS", "Yes", "Yes"],
          ]}
        />
        <Text>
          Future grants define an initial set of privileges on objects of a given
          type that do not exist yet. As new objects are created, those privileges
          are granted automatically. After an object exists, administrators can
          still grant or revoke additional privileges on that individual object.
        </Text>
        <SqlBlock>{`GRANT SELECT ON FUTURE TABLES IN SCHEMA CORE_LEARN_DB.LAB TO ROLE taxi_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA CORE_LEARN_DB.LAB TO ROLE taxi_reader;

-- To move the grant later:
-- REVOKE SELECT ON FUTURE TABLES IN SCHEMA CORE_LEARN_DB.LAB FROM ROLE taxi_reader;
-- REVOKE SELECT ON ALL TABLES IN SCHEMA CORE_LEARN_DB.LAB FROM ROLE taxi_reader;`}</SqlBlock>
        <Text>
          If future grants are defined on the same object type at both the
          database and schema level, official documentation states that the
          schema-level grants take precedence and the database-level grants are
          ignored for objects created in that schema. This applies even when the
          two future grants are given to different roles. Database-level future
          grants apply to both regular and managed access schemas.
        </Text>
        <Text>
          Cloning interacts with grants in a specific way. A cloned object is a
          new object, and privileges granted on the source object itself do not
          transfer to the clone. A cloned database or schema, however, retains
          privileges granted on the objects contained in the source. Future grants
          defined on a database or schema are copied to its clone. When an object
          in a schema is cloned, future grants for that object type apply to the
          clone unless COPY GRANTS is specified, in which case the clone keeps the
          original object's permissions and does not inherit those future grants.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Managed access schemas and future grants",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-access-control-configure",
              },
              {
                title: "CREATE SCHEMA",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-schema",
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

      <Section heading="Using ACCOUNTADMIN carefully" id="accountadmin">
        <Text>
          ACCOUNTADMIN is the most powerful role in the account. It alone
          configures account-level parameters, and users with this role can view
          and manage billing and credit data and stop running SQL statements. It
          is still not a superuser role: it can view and manage objects only if
          this role, or a role lower in a hierarchy it inherits, has sufficient
          privileges on those objects.
        </Text>
        <Text>
          Official recommendations include:
        </Text>
        <BulletList
          items={[
            "Assign ACCOUNTADMIN only to a select, limited number of people.",
            "Require multi-factor authentication for users who have this role.",
            "Assign it to at least two users so they can reset each other's passwords. Snowflake's password-reset process for lost ACCOUNTADMIN access can take up to two business days.",
            "Specify a current employee email address on those users so Snowflake Support knows who to contact.",
            "Do not use ACCOUNTADMIN to create routine objects, and do not make it any user's default role. Give those users a lower default role such as SYSADMIN so they must switch explicitly to ACCOUNTADMIN.",
            "Do not use ACCOUNTADMIN in automated scripts. Warehouse and database work can use SYSADMIN or a lower role in the recommended hierarchy. Creating or modifying users and roles requires SECURITYADMIN or another role with sufficient privileges.",
          ]}
        />
        <Text>
          By default, usage and billing information is limited to account
          administrators. To let other roles query that information, official
          documentation describes granting MONITOR USAGE on the account and
          IMPORTED PRIVILEGES on the SNOWFLAKE database.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Using the ACCOUNTADMIN role",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-access-control-considerations",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Text>
          Labs 1 and 2 only inspect the current session and existing grants. They
          are safe to run with CORE_LEARN_WH. Labs 3 and 4 include optional GRANT
          and CREATE ROLE statements. Run those only if you have the required
          privileges and you intend to keep or immediately clean up any objects
          you create.
        </Text>

        <Section heading="Lab 1 — Inspect the session role context">
          <SqlBlock>{`USE WAREHOUSE CORE_LEARN_WH;

SELECT
    CURRENT_USER() AS current_user,
    CURRENT_ROLE() AS primary_role,
    CURRENT_SECONDARY_ROLES() AS secondary_roles,
    CURRENT_DATABASE() AS db,
    CURRENT_SCHEMA() AS schema,
    CURRENT_WAREHOUSE() AS warehouse;

SHOW ROLES;
SHOW GRANTS TO USER IDENTIFIER(CURRENT_USER());`}</SqlBlock>
          <Text>
            Confirm which role is primary, whether any secondary roles are
            active, and which roles have been granted to you. Do not switch to a
            role that has not been granted to your user; USE ROLE will fail.
          </Text>
        </Section>

        <Section heading="Lab 2 — Inspect grants on the lab objects">
          <SqlBlock>{`SHOW GRANTS ON DATABASE CORE_LEARN_DB;
SHOW GRANTS ON SCHEMA CORE_LEARN_DB.LAB;
SHOW GRANTS ON TABLE CORE_LEARN_DB.LAB.TAXI_LARGE;

SHOW GRANTS TO ROLE IDENTIFIER(CURRENT_ROLE());

-- If you have access to ACCOUNT_USAGE, this shows role grants account-wide.
-- The view can lag behind real time.
-- SELECT *
-- FROM SNOWFLAKE.ACCOUNT_USAGE.GRANTS_TO_ROLES
-- WHERE table_catalog = 'CORE_LEARN_DB'
-- LIMIT 50;`}</SqlBlock>
          <Text>
            Look for USAGE on the database and schema, SELECT or OWNERSHIP on the
            table, and USAGE on the warehouse you are using. If a SHOW GRANTS
            statement fails, your current role may lack privileges on that object.
          </Text>
        </Section>

        <Section heading="Lab 3 — Query authorization, if you can switch roles">
          <Text>
            This lab only changes role if you already have a lower-privilege role
            granted to you. The point is official authorization: SELECT on the
            table is not enough without USAGE on the database, schema, and
            warehouse.
          </Text>
          <SqlBlock>{`SELECT CURRENT_ROLE();

USE SCHEMA CORE_LEARN_DB.LAB;
SELECT COUNT(*) FROM TAXI_LARGE;

-- Optional: switch to another role granted to you, rerun the query,
-- then switch back.
-- USE ROLE some_other_role;
-- SELECT COUNT(*) FROM CORE_LEARN_DB.LAB.TAXI_LARGE;
-- USE ROLE IDENTIFIER(your_original_role);`}</SqlBlock>
        </Section>

        <Section heading="Lab 4 — Optional role creation, only with the right privileges">
          <Text>
            Run this only if your current primary role has CREATE ROLE and can
            grant USAGE and SELECT on the lab objects, for example USERADMIN or
            SECURITYADMIN plus object grants, or a custom admin role. Drop the
            role if you do not want it to remain in the account.
          </Text>
          <SqlBlock>{`-- Optional demonstration. Do not run this in a shared account unless
-- you are allowed to create roles.

CREATE ROLE IF NOT EXISTS core_learn_reader
  COMMENT = 'Temporary SnowPro lab role for taxi read access';

GRANT USAGE ON WAREHOUSE CORE_LEARN_WH TO ROLE core_learn_reader;
GRANT USAGE ON DATABASE CORE_LEARN_DB TO ROLE core_learn_reader;
GRANT USAGE ON SCHEMA CORE_LEARN_DB.LAB TO ROLE core_learn_reader;
GRANT SELECT ON TABLE CORE_LEARN_DB.LAB.TAXI_LARGE TO ROLE core_learn_reader;

SHOW GRANTS TO ROLE core_learn_reader;

-- Optional cleanup:
-- DROP ROLE IF EXISTS core_learn_reader;`}</SqlBlock>
          <Text>
            If CREATE ROLE fails, that is expected for many learner accounts.
            You can still study the GRANT pattern and the SHOW GRANTS output from
            Labs 1 and 2.
          </Text>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "SHOW GRANTS",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/show-grants",
              },
              {
                title: "SHOW ROLES",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/show-roles",
              },
              {
                title: "CREATE ROLE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-role",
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
              "SELECT is granted on a table, but the query still fails",
              "USAGE, or another privilege, is also required on the database and schema, and USAGE is required on a warehouse to run the query",
            ],
            [
              "A role owns another role",
              "Ownership does not confer the owned role's privileges. Inheritance requires granting one role to another",
            ],
            [
              "An object is created while secondary roles are active",
              "CREATE authorization and ownership come from the primary role only",
            ],
            [
              "Two users share a functional role, but one also has direct user grants",
              "UBAC grants are considered only when USE SECONDARY ROLES is ALL",
            ],
            [
              "A custom role created objects that ACCOUNTADMIN cannot drop",
              "Grant the custom role into a hierarchy under SYSADMIN, or use a role with MANAGE GRANTS",
            ],
            [
              "Object owners cannot grant access in one schema but can in another",
              "The restricted schema is a managed access schema",
            ],
            [
              "Future grants exist on both the database and the schema",
              "Schema-level future grants take precedence, and the database-level future grants are ignored for that schema",
            ],
            [
              "PUBLIC owns a table",
              "Every user and role in the account can access that table, because PUBLIC is granted to all of them",
            ],
          ]}
        />
        <Section heading="Additional traps">
          <NumberedList
            items={[
              "ACCOUNTADMIN is not a superuser and cannot bypass privilege checks on objects it does not inherit privileges for.",
              "Do not make ACCOUNTADMIN the default role, and do not use it to create routine objects or to run automated scripts.",
              "SECURITYADMIN's MANAGE GRANTS privilege does not by itself allow creating objects.",
              "Database roles cannot be activated in a session. Grant them to an account role first.",
              "ORGADMIN is separate from the ACCOUNTADMIN hierarchy and is being phased out in favor of GLOBALORGADMIN.",
              "Privileges granted on a source object do not transfer to a clone of that object, but grants on objects inside a cloned database or schema are retained.",
            ]}
          />
        </Section>
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          numbered
          links={[
            {
              title: "Overview of Access Control",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/security-access-control-overview",
            },
            {
              title: "Access control privileges",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/security-access-control-privileges",
            },
            {
              title: "Configuring access control",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/security-access-control-configure",
            },
            {
              title: "Access control best practices",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/security-access-control-considerations",
            },
            {
              title: "USE ROLE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/use-role",
            },
            {
              title: "USE SECONDARY ROLES",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/use-secondary-roles",
            },
            {
              title: "GRANT privileges to a role",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/grant-privilege",
            },
            {
              title: "CREATE SCHEMA",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-schema",
            },
            {
              title: "CREATE ROLE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-role",
            },
            {
              title: "GRANT ROLE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/grant-role",
            },
            {
              title: "SHOW GRANTS",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/show-grants",
            },
            {
              title: "SHOW ROLES",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/show-roles",
            },
            {
              title: "DROP ROLE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/drop-role",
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
            "Describe DAC, RBAC, and the official UBAC caveat involving USE SECONDARY ROLES ALL.",
            "Name the system-defined roles and the default hierarchy among USERADMIN, SECURITYADMIN, SYSADMIN, and ACCOUNTADMIN.",
            "Explain privilege inheritance and why owning a role is not the same as inheriting its privileges.",
            "List the minimum privileges needed to query a table, including database, schema, table, and warehouse grants.",
            "Distinguish primary and secondary roles, including CREATE authorization and object ownership.",
            "State that database roles cannot be activated directly in a session.",
            "Recommend granting custom roles up to SYSADMIN, and limiting ACCOUNTADMIN use.",
            "Explain how managed access schemas change who can grant privileges.",
            "Use future grants, and predict precedence when both database-level and schema-level future grants exist.",
            "Describe how grants behave when databases, schemas, or objects are cloned.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 2.2 quiz, then continue to
          Lesson 2.3 on warehouse configuration.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 2.2 quiz: Users, Roles, and Access Control",
              site: "Course page",
              href: QUIZ_22,
            },
            {
              title: "Lesson 2.3: Warehouse Configuration",
              site: "Course page",
              href: LESSON_23,
            },
            {
              title: "Lesson 2.1: Account and Object Hierarchy",
              site: "Course page",
              href: LESSON_21,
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
