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
  useGrokTheme,
} from "grok/canvas";

const HUB =
  "00-hub.html";
const LESSON_14 =
  "05-lesson-1-4-cloud-services.html";
const QUIZ_21 =
  "08-quiz-2-1-account-and-object-hierarchy.html";
const LESSON_22 =
  "09-lesson-2-2-users-roles-and-access-control.html";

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

export default function Lesson21() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 2.1: Account and Object Hierarchy"
      summary="Module 2, Lesson 1. Intermediate, about 90–120 minutes including labs. How Snowflake organizes organizations, accounts, databases, schemas, and objects; how fully qualified names and session context work; and how SHOW compares with Information Schema."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "The official object hierarchy", id: "hierarchy" },
          { label: "Organizations and accounts", id: "orgs" },
          { label: "Account identifiers", id: "identifiers-account" },
          { label: "Object levels in an account", id: "levels" },
          { label: "Databases and schemas", id: "db-schema" },
          { label: "Fully qualified names and session context", id: "names" },
          { label: "Name resolution and SEARCH_PATH", id: "resolution" },
          { label: "Object identifier rules", id: "identifiers" },
          { label: "SHOW versus Information Schema", id: "show-vs-info" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 2 · Lesson 1 · Starts the accounts module">
        Module 1 covered architecture: storage, warehouses, and cloud services.
        Module 2 turns to accounts and warehouses as a capability area. This
        lesson is the container model: organization, account, database, schema,
        and the objects inside them. Lesson 2.2 covers users, roles, and access
        control in those same containers.
      </Callout>

      <Section heading="The official object hierarchy" id="hierarchy">
        <Text>
          Official access-control documentation describes a hierarchy of
          containers. The top-most container is the customer organization.
          Every account belongs to an organization. All databases for a
          Snowflake account are contained in that account. Schemas are contained
          in a database. Securable objects such as tables, views, functions, and
          stages are contained in a schema.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "org",
              label: "Organization",
              detail: "The top-level container; contains accounts",
              series: 0,
            },
            {
              id: "acct",
              label: "Account",
              detail: "Warehouses, users, roles, and databases",
              series: 0,
            },
            {
              id: "db",
              label: "Database",
              detail: "Contains schemas, including PUBLIC and INFORMATION_SCHEMA",
              series: 1,
            },
            {
              id: "sch",
              label: "Schema",
              detail: "Contains tables, views, stages, and other objects",
              series: 1,
            },
            {
              id: "obj",
              label: "Table / view / stage",
              detail: "Identifiers must be unique for that type in the parent",
              series: 2,
            },
          ]}
          edges={[
            { from: "org", to: "acct" },
            { from: "acct", to: "db" },
            { from: "db", to: "sch" },
            { from: "sch", to: "obj" },
          ]}
        />
        <Table
          columns={["Level", "What it contains", "Official point"]}
          rows={[
            [
              "Organization",
              "One or more Snowflake accounts",
              "A first-class object that links the accounts owned by a business entity, including across regions and cloud platforms",
            ],
            [
              "Account",
              "Databases and other account-level objects",
              "The account is the billing and administration boundary you usually log in to",
            ],
            [
              "Database",
              "Schemas",
              "A database is a logical grouping of schemas. Each database belongs to a single account",
            ],
            [
              "Schema",
              "Tables, views, and other schema objects",
              "A schema is a logical grouping of database objects. Each schema belongs to a single database",
            ],
            [
              "Schema object",
              "Columns and similar child attributes",
              "A fully qualified schema object has the form database.schema.object",
            ],
          ]}
        />
        <Text>
          Official database and schema documentation adds an important exam
          phrase: together, a database and a schema comprise a namespace. When a
          session has a current database and schema, that namespace is inferred.
          If they are not in use, you must specify the namespace explicitly when
          you operate on objects.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Securable object hierarchy",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-access-control-overview",
              },
              {
                title: "Database, schema, and share DDL",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/ddl-database",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Organizations and accounts" id="orgs">
        <Text>
          An organization simplifies account management and billing, replication
          and failover, Secure Data Sharing, and other administration tasks.
          Organization administrators can view, create, and manage accounts
          across different regions and cloud platforms.
        </Text>
        <Text>
          Customers never directly create an organization. Self-service signup
          automatically creates an organization with a system-generated name.
          When Snowflake personnel set up accounts, Snowflake can assign a
          custom organization name. After the first account exists, users with
          the right privileges can create additional accounts in that
          organization. To rename an organization, contact Snowflake Support.
        </Text>
        <Text>
          Official documentation lists these account types in an organization:
        </Text>
        <BulletList
          items={[
            "Organization account: a special account used to manage multi-account organizations and to access usage data from premium views in the ORGANIZATION_USAGE schema.",
            "Regular Snowflake account, including trial accounts.",
            "Snowflake Open Catalog account: a special account used to manage catalogs defined in Snowflake Open Catalog.",
          ]}
        />
        <Text>
          The GLOBALORGADMIN role, also called Organization Administrator, exists
          only in the organization account and performs organization-level tasks.
          The older ORGADMIN role can manage organization operations from a
          regular account, but official documentation states that ORGADMIN will
          be phased out in a future release. Organization administrators are
          encouraged to use GLOBALORGADMIN instead. Users with any role can call
          CURRENT_ORGANIZATION_NAME to return the organization of the current
          account.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Introduction to organizations",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/organizations",
              },
              {
                title: "Organization accounts",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/organization-accounts",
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

      <Section heading="Account identifiers" id="identifiers-account">
        <Text>
          An account identifier uniquely identifies a Snowflake account within
          your organization and across Snowflake's supported cloud platforms and
          regions. Official documentation prefers the account name prefixed by
          the organization, for example myorg-account123. The Snowflake-assigned
          locator is still supported, but that legacy format is not recommended.
        </Text>
        <Table
          columns={["Use", "Preferred format", "Notes"]}
          rows={[
            [
              "Account URL or client connection",
              "orgname-account_name",
              "URL form: orgname-account_name.snowflakecomputing.com",
            ],
            [
              "Fully qualified account name in SQL, or a data-sharing account identifier",
              "orgname.account_name",
              "Use a period between organization and account in SQL statements",
            ],
            [
              "Legacy locator",
              "account_locator, sometimes with region and cloud segments",
              "Assigned at account creation and cannot be changed. Extra segments may be required outside certain regions, such as AWS US West (Oregon)",
            ],
          ]}
        />
        <Text>
          An account name is unique within the organization, but it is not unique
          across all Snowflake organizations. You must prepend the organization
          name to identify the account globally. Account names can include
          underscores and cannot include hyphens. If an account name contains
          underscores, Snowflake also accepts a form that replaces each
          underscore with a hyphen, which matters for features that do not accept
          underscores, such as Okta SSO or SCIM.
        </Text>
        <Text>
          Context functions make this concrete in a session:
        </Text>
        <SqlBlock>{`SELECT
    CURRENT_ORGANIZATION_NAME() AS organization_name,
    CURRENT_ACCOUNT_NAME() AS account_name,
    CURRENT_ORGANIZATION_NAME() || '-' || CURRENT_ACCOUNT_NAME() AS preferred_identifier,
    CURRENT_ACCOUNT() AS account_locator,
    CURRENT_REGION() AS region;`}</SqlBlock>
        <Callout lead="Exam distinction">
          CURRENT_ACCOUNT returns the legacy account locator. CURRENT_ACCOUNT_NAME
          returns the account name used in the preferred identifier. Those two
          values are not the same thing.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Account identifiers",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/admin-account-identifier",
              },
              {
                title: "CURRENT_ACCOUNT_NAME",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/current_account_name",
              },
              {
                title: "CURRENT_ACCOUNT",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/current_account",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Object levels in an account" id="levels">
        <Text>
          Official identifier documentation states that identifiers must be
          unique within the context of the object type and the parent object.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "acct",
              label: "Account-level objects",
              detail: "Users, roles, warehouses, and databases",
              series: 0,
            },
            {
              id: "sch",
              label: "Schema-level objects",
              detail: "Tables, views, stages, and file formats",
              series: 1,
            },
          ]}
          edges={[
            {
              from: "acct",
              to: "sch",
              label: "via a database",
            },
          ]}
        />
        <Table
          columns={["Parent", "Identifiers that must be unique there", "Examples documented officially"]}
          rows={[
            [
              "Account",
              "Account-level objects of the same type",
              "Users, roles, warehouses, databases, and similar account objects",
            ],
            [
              "Database",
              "Schemas",
              "PUBLIC and INFORMATION_SCHEMA in the same database; a schema can be fully qualified as database.schema",
            ],
            [
              "Schema",
              "Schema objects of the same type",
              "Tables, views, file formats, stages, and similar objects, fully qualified as database.schema.object",
            ],
            [
              "Table",
              "Columns",
              "Column names must be unique within the table",
            ],
          ]}
        />
        <Text>
          UDFs and stored procedures are schema objects, but official
          documentation allows overloading: the same identifier can be used in
          the same schema when the argument signatures differ.
        </Text>
        <Text>
          Access-control documentation adds database roles, which exist in a
          single database and cannot be activated directly in a session. Grant a
          database role to an account role first. Shares, warehouses, users, and
          roles are treated as account-level, non-database objects in Information
          Schema documentation. Stages and file formats are schema objects, not
          account-level objects.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Object identifiers",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/identifiers",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Databases and schemas" id="db-schema">
        <Text>
          Creating a new database automatically creates two schemas:
        </Text>
        <BulletList
          items={[
            "PUBLIC: the default schema for the database.",
            "INFORMATION_SCHEMA: a built-in, read-only schema with views and table functions for metadata about objects in the database and about account-level objects.",
          ]}
        />
        <Text>
          Creating a database also automatically sets it as the current database
          for the session, equivalent to USE DATABASE. When a database is
          current, the PUBLIC schema is also current by default unless a different
          schema is used or PUBLIC has been dropped.
        </Text>
        <Text>
          A transient database does not have a Fail-safe period, so it does not
          incur Fail-safe storage costs after Time Travel, and it is not protected
          by Fail-safe if data is lost. By definition, all schemas and therefore
          all tables created in a transient database are transient. Time Travel
          retention can be set on the database and inherited as the default for
          schemas created in it. A value of 0 effectively disables Time Travel
          for the database. Official CREATE DATABASE notes that CREATE OR REPLACE
          is equivalent to dropping the existing database and creating a new one
          with the same name, but the dropped database is retained in Time Travel
          and still contributes to storage.
        </Text>
        <Text>
          Databases created from a share differ from standard databases: they do
          not have the PUBLIC schema unless it was explicitly granted to the
          share, they do include INFORMATION_SCHEMA automatically, they cannot be
          cloned, and properties such as TRANSIENT and DATA_RETENTION_TIME_IN_DAYS
          do not apply.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "CREATE DATABASE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-database",
              },
              {
                title: "Temporary and transient tables",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/tables-temp-transient",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Fully qualified names and session context" id="names">
        <Text>
          A fully qualified schema object has the form:
        </Text>
        <SqlBlock>{`database_name.schema_name.object_name

-- Example from earlier labs
SELECT VENDOR_ID, SUM(FARE_AMOUNT)
FROM CORE_LEARN_DB.LAB.TAXI_LARGE
GROUP BY VENDOR_ID;`}</SqlBlock>
        <Text>
          Official USE DATABASE and USE SCHEMA documentation describes three
          session states:
        </Text>
        <Table
          columns={["Session context", "How you must name objects"]}
          rows={[
            [
              "No current database",
              "Fully qualify objects as database.schema.object",
            ],
            [
              "Current database, but no current schema",
              "Qualify objects as schema.object",
            ],
            [
              "Current database and current schema",
              "Unqualified object names are allowed",
            ],
          ]}
        />
        <Text>
          USE DATABASE automatically specifies PUBLIC as the current schema,
          unless PUBLIC does not exist, for example because it was dropped. To
          choose a different schema, use USE SCHEMA. The DATABASE keyword in USE
          DATABASE is optional. USE SCHEMA can take a fully qualified name such
          as mydb.myschema. CREATE SCHEMA, like CREATE DATABASE, implicitly
          changes the current schema to the newly created one.
        </Text>
        <SqlBlock>{`USE WAREHOUSE CORE_LEARN_WH;
USE DATABASE CORE_LEARN_DB;          -- current schema becomes PUBLIC
SELECT CURRENT_DATABASE(), CURRENT_SCHEMA();

USE SCHEMA LAB;                     -- now CORE_LEARN_DB.LAB
SELECT CURRENT_DATABASE(), CURRENT_SCHEMA();

-- Unqualified name now resolves in LAB
SELECT COUNT(*) FROM TAXI_LARGE;`}</SqlBlock>
        <Text>
          CURRENT_DATABASE and CURRENT_SCHEMA return the current context.
          CURRENT_WAREHOUSE and CURRENT_ROLE return the other two session
          settings you will use constantly in later lessons.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "USE DATABASE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/use-database",
              },
              {
                title: "USE SCHEMA",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/use-schema",
              },
              {
                title: "Object name resolution",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/name-resolution",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Name resolution and SEARCH_PATH" id="resolution">
        <Text>
          Official name-resolution rules let you omit qualifications from left
          to right:
        </Text>
        <BulletList
          items={[
            "schema.object is completed with the current database.",
            "database..object, called double-dot notation, always references the PUBLIC schema of that database. Official documentation says this form exists mainly for compatibility with other systems and discourages it in new queries.",
            "In DDL and DML statements, a single unqualified identifier is completed with the current database and current schema.",
            "In queries, unqualified object names are resolved through the session SEARCH_PATH, not only through the current schema.",
          ]}
        />
        <Text>
          The default SEARCH_PATH is $current, $public. $current means the
          current schema; $public means the public schema of the current
          database. CURRENT_SCHEMAS returns the fully qualified schemas that
          will actually be searched. SEARCH_PATH is not used inside views or
          UDFs: unqualified objects in a view or UDF definition are resolved in
          that view's or UDF's schema only.
        </Text>
        <Text>
          CREATE DATABASE also implicitly changes the current database to the
          new database, and the current schema then defaults to PUBLIC. That is
          why a later unqualified CREATE TABLE can land in an unexpected schema
          if you do not check CURRENT_SCHEMA after creating a database.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Object name resolution and SEARCH_PATH",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/name-resolution",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Object identifier rules" id="identifiers">
        <Text>
          Identifiers are at most 255 characters and must be unique for that
          object type under the parent, as described earlier. Official syntax
          rules:
        </Text>
        <Table
          columns={["Form", "Rules", "How it is stored"]}
          rows={[
            [
              "Unquoted",
              "Must start with a letter or underscore. May contain letters, underscores, digits, and dollar signs. No spaces or special characters",
              "Stored and resolved as uppercase. mytable, MyTable, and MYTABLE are the same identifier",
            ],
            [
              "Double-quoted",
              "Case is preserved. May contain spaces, punctuation, and many other characters. A quote inside the name is written as two quotes",
              "Stored and resolved exactly as entered. \"MyTable\" and \"MYTABLE\" are different objects",
            ],
          ]}
        />
        <Text>
          An unquoted identifier is equivalent to the same name in uppercase
          inside double quotes. If you create a table as \"MyTable\", later
          statements must also use the quoted form or Snowflake looks for MYTABLE
          and may return an object-does-not-exist error.
        </Text>
        <Text>
          The session parameter QUOTED_IDENTIFIERS_IGNORE_CASE, when set to TRUE,
          treats alphabetic characters in double-quoted identifiers as uppercase.
          Official documentation warns that changing this parameter can make
          existing mixed-case quoted objects unresolvable, and recommends setting
          the account default early rather than changing it casually in a session.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Identifier requirements",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/identifiers-syntax",
              },
              {
                title: "Object identifiers",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/identifiers",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="SHOW versus Information Schema" id="show-vs-info">
        <Text>
          Every database automatically includes INFORMATION_SCHEMA, the Snowflake
          Information Schema, also called the data dictionary. It is based on the
          SQL-92 ANSI Information Schema, with additional Snowflake-specific views
          and table functions. The schema is read-only: you cannot modify or drop
          it or its views and table functions.
        </Text>
        <Text>
          Its views include metadata for objects in that database and for some
          account-level objects such as roles, warehouses, and databases. Output
          depends on the privileges of the current role: only objects the role can
          access are returned. Queries that are not selective enough can fail with
          an official error that the Information Schema query returned too much
          data.
        </Text>
        <Text>
          Official documentation compares SHOW commands with Information Schema
          views if you are considering replacing SHOW:
        </Text>
        <Table
          columns={["Consideration", "SHOW commands", "Information Schema views"]}
          rows={[
            [
              "Warehouse",
              "Not required to execute",
              "A warehouse must be running and currently in use to query the views, according to this comparison table. Lesson 1.4 also noted official cost guidance that Information Schema queries consume only cloud services resources",
            ],
            [
              "Pattern matching",
              "LIKE filters are case-insensitive",
              "Standard case-sensitive SQL. Unquoted identifiers are stored uppercase, so unquoted object names must usually be queried in uppercase",
            ],
            [
              "Result scope",
              "Most SHOW commands limit results to the current schema by default",
              "Views display all objects in the current or specified database. Filter with a predicate such as TABLE_SCHEMA = CURRENT_SCHEMA()",
            ],
          ]}
        />
        <Text>
          When you query an Information Schema view or table function, use a
          qualified name or put INFORMATION_SCHEMA in use for the session. For
          example:
        </Text>
        <SqlBlock>{`SELECT table_name, table_schema, row_count
FROM CORE_LEARN_DB.INFORMATION_SCHEMA.TABLES
WHERE table_schema = 'LAB'
  AND table_name = 'TAXI_LARGE';`}</SqlBlock>
        <Text>
          ACCOUNT_USAGE, covered in Lesson 1.4, is a different catalog interface
          in the shared SNOWFLAKE database. Official cost guidance says querying
          ACCOUNT_USAGE uses a virtual warehouse. Use it for account-wide history
          and usage, and remember that those views can lag behind real time.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Snowflake Information Schema",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/info-schema",
              },
              {
                title: "SHOW commands",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/show",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Text>
          Use CORE_LEARN_WH and CORE_LEARN_DB.LAB.TAXI_LARGE from earlier lessons.
          These labs inspect session context and catalog metadata. They do not
          require creating a new account. If a context function or ACCOUNT_USAGE
          view is not available to your role, skip that statement and continue.
        </Text>

        <Section heading="Lab 1 — Identify the organization and account">
          <SqlBlock>{`USE WAREHOUSE CORE_LEARN_WH;

SELECT
    CURRENT_ORGANIZATION_NAME() AS organization_name,
    CURRENT_ACCOUNT_NAME() AS account_name,
    CURRENT_ORGANIZATION_NAME() || '-' || CURRENT_ACCOUNT_NAME()
        AS preferred_identifier,
    CURRENT_ACCOUNT() AS account_locator,
    CURRENT_REGION() AS region,
    CURRENT_WAREHOUSE() AS warehouse,
    CURRENT_ROLE() AS current_role;`}</SqlBlock>
          <Text>
            Confirm that the preferred identifier is organization plus hyphen plus
            account name, and that CURRENT_ACCOUNT returns a different locator
            value.
          </Text>
        </Section>

        <Section heading="Lab 2 — USE DATABASE sets PUBLIC">
          <SqlBlock>{`USE DATABASE CORE_LEARN_DB;
SELECT CURRENT_DATABASE() AS db, CURRENT_SCHEMA() AS schema;
-- Official behavior: schema should be PUBLIC unless PUBLIC does not exist

USE SCHEMA LAB;
SELECT CURRENT_DATABASE() AS db, CURRENT_SCHEMA() AS schema;

SELECT CURRENT_SCHEMAS();

-- Switching databases again resets the schema to PUBLIC
USE DATABASE CORE_LEARN_DB;
SELECT CURRENT_DATABASE() AS db, CURRENT_SCHEMA() AS schema;`}</SqlBlock>
          <Text>
            After the first USE DATABASE, CURRENT_SCHEMA should be PUBLIC, not
            LAB. After USE SCHEMA LAB it should be LAB. After USE DATABASE again,
            it should return to PUBLIC. That reset is a common exam trap.
          </Text>
        </Section>

        <Section heading="Lab 3 — Fully qualified, partially qualified, and unqualified names">
          <SqlBlock>{`-- Always unambiguous
SELECT COUNT(*)
FROM CORE_LEARN_DB.LAB.TAXI_LARGE;

-- Relies on the current database
USE DATABASE CORE_LEARN_DB;
SELECT COUNT(*)
FROM LAB.TAXI_LARGE;

-- Relies on current database and schema
USE SCHEMA CORE_LEARN_DB.LAB;
SELECT COUNT(*)
FROM TAXI_LARGE;

-- Double-dot notation always means the PUBLIC schema. Official docs
-- discourage this in new queries. This should not resolve TAXI_LARGE
-- unless a table of that name exists in PUBLIC.
-- SELECT COUNT(*) FROM CORE_LEARN_DB..TAXI_LARGE;`}</SqlBlock>
          <Text>
            Run the first three forms and confirm they hit the same lab table.
            Leave the double-dot statement commented unless you intentionally want
            to see it miss PUBLIC.
          </Text>
        </Section>

        <Section heading="Lab 4 — SHOW compared with Information Schema">
          <SqlBlock>{`USE DATABASE CORE_LEARN_DB;
USE SCHEMA LAB;

SHOW DATABASES LIKE 'CORE_LEARN_DB';
SHOW SCHEMAS IN DATABASE CORE_LEARN_DB;
SHOW TABLES IN SCHEMA CORE_LEARN_DB.LAB;
DESC TABLE CORE_LEARN_DB.LAB.TAXI_LARGE;

SELECT catalog_name, schema_name
FROM CORE_LEARN_DB.INFORMATION_SCHEMA.SCHEMATA
ORDER BY schema_name;

SELECT table_catalog, table_schema, table_name, table_type, row_count
FROM CORE_LEARN_DB.INFORMATION_SCHEMA.TABLES
WHERE table_schema = 'LAB'
  AND table_name = 'TAXI_LARGE';`}</SqlBlock>
          <Text>
            Notice that SHOW SCHEMAS includes PUBLIC and INFORMATION_SCHEMA for
            the database. The Information Schema query uses uppercase LAB and
            TAXI_LARGE because unquoted identifiers are stored in uppercase.
            Filter Information Schema queries so they stay selective.
          </Text>
        </Section>

        <Section heading="Lab 5 — Identifier case, if you can create a scratch table">
          <Text>
            Run this only if your role can create a table in CORE_LEARN_DB.LAB.
            It demonstrates official identifier storage rules. Drop the scratch
            tables when you finish.
          </Text>
          <SqlBlock>{`USE WAREHOUSE CORE_LEARN_WH;
USE SCHEMA CORE_LEARN_DB.LAB;

CREATE OR REPLACE TABLE lab_case_demo (c1 INT);
CREATE OR REPLACE TABLE "Lab_Case_Demo" (c1 INT);

SHOW TABLES LIKE '%CASE_DEMO%' IN SCHEMA CORE_LEARN_DB.LAB;

-- These two names are the same unquoted object, stored as LAB_CASE_DEMO
SELECT COUNT(*) FROM lab_case_demo;
SELECT COUNT(*) FROM LAB_CASE_DEMO;

-- This quoted name is a different object
SELECT COUNT(*) FROM "Lab_Case_Demo";

DROP TABLE IF EXISTS lab_case_demo;
DROP TABLE IF EXISTS "Lab_Case_Demo";`}</SqlBlock>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "CURRENT_ORGANIZATION_NAME",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/functions/current_organization_name",
              },
              {
                title: "SHOW TABLES",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/show-tables",
              },
              {
                title: "DROP TABLE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/drop-table",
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
              "Name the containers from the top down",
              "Organization, then account, then database, then schema, then schema objects",
            ],
            [
              "USE DATABASE mydb, then SELECT from an unqualified table",
              "The current schema becomes PUBLIC, not the schema you used earlier",
            ],
            [
              "Preferred account identifier versus CURRENT_ACCOUNT()",
              "Preferred form is organization and account name. CURRENT_ACCOUNT returns the locator",
            ],
            [
              "SQL mentions another account in the organization",
              "In SQL, use orgname.account_name with a period, not a hyphen",
            ],
            [
              "CREATE DATABASE is issued in a session",
              "The new database becomes current, and its PUBLIC schema becomes current",
            ],
            [
              "database..table is used in a query",
              "Double-dot notation always means the PUBLIC schema and is discouraged in new queries",
            ],
            [
              "A quoted mixed-case table cannot be selected without quotes",
              "Quoted identifiers are case-sensitive and must be referenced exactly as created",
            ],
            [
              "SHOW TABLES versus a SELECT from INFORMATION_SCHEMA.TABLES",
              "SHOW does not require a running warehouse; LIKE is case-insensitive for SHOW and case-sensitive in Information Schema",
            ],
          ]}
        />
        <Section heading="Additional traps">
          <NumberedList
            items={[
              "A warehouse, a user, and a role are account-level objects. A stage and a file format are schema objects.",
              "INFORMATION_SCHEMA is created automatically in every database and is read-only. It is not the same interface as SNOWFLAKE.ACCOUNT_USAGE.",
              "Databases created from a share do not automatically include PUBLIC unless PUBLIC was granted to the share.",
              "Unquoted mytable and quoted \"MYTABLE\" are the same object. Quoted \"mytable\" is a different object.",
              "SEARCH_PATH affects unqualified names in queries, but views and UDFs resolve unqualified objects only in their own schema.",
              "ORGADMIN is being phased out. Organization-level administration is moving to GLOBALORGADMIN in the organization account.",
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
              title: "Introduction to organizations",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/organizations",
            },
            {
              title: "Account identifiers",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/admin-account-identifier",
            },
            {
              title: "Database, schema, and share DDL",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/ddl-database",
            },
            {
              title: "CREATE DATABASE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-database",
            },
            {
              title: "USE DATABASE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/use-database",
            },
            {
              title: "USE SCHEMA",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/use-schema",
            },
            {
              title: "Object name resolution",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/name-resolution",
            },
            {
              title: "Object identifiers",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/identifiers",
            },
            {
              title: "Identifier requirements",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/identifiers-syntax",
            },
            {
              title: "Snowflake Information Schema",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/info-schema",
            },
            {
              title: "CURRENT_ACCOUNT",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/current_account",
            },
            {
              title: "CURRENT_ACCOUNT_NAME",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/current_account_name",
            },
            {
              title: "CURRENT_ORGANIZATION_NAME",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/functions/current_organization_name",
            },
            {
              title: "SHOW DATABASES",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/show-databases",
            },
            {
              title: "SHOW SCHEMAS",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/show-schemas",
            },
            {
              title: "SHOW TABLES",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/show-tables",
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
            "Name the official container hierarchy from organization down to schema objects.",
            "Explain what an organization is and that customers do not create one directly.",
            "Distinguish the preferred account identifier from the legacy account locator, including CURRENT_ACCOUNT versus CURRENT_ACCOUNT_NAME.",
            "Classify common objects as account-level, database-level, or schema-level.",
            "State that CREATE DATABASE adds PUBLIC and INFORMATION_SCHEMA and makes the new database current.",
            "Predict the current schema after USE DATABASE, USE SCHEMA, CREATE DATABASE, and CREATE SCHEMA.",
            "Write fully qualified, partially qualified, and unqualified object names, and explain why double-dot notation is discouraged.",
            "Apply unquoted versus double-quoted identifier rules, including uppercase storage.",
            "Compare SHOW with Information Schema views on warehouse use, case sensitivity, and default result scope.",
            "Use context functions and catalog queries against CORE_LEARN_DB and the taxi lab table.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 2.1 quiz, then continue to
          Lesson 2.2 on users, roles, and access control.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 2.1 quiz: Account and Object Hierarchy",
              site: "Course page",
              href: QUIZ_21,
            },
            {
              title: "Lesson 2.2: Users, Roles, and Access Control",
              site: "Course page",
              href: LESSON_22,
            },
            {
              title: "Lesson 1.4: Cloud Services",
              site: "Course page",
              href: LESSON_14,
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
