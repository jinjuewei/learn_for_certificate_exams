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
const LESSON_22 =
  "09-lesson-2-2-users-roles-and-access-control.html";
const QUIZ_23 =
  "12-quiz-2-3-warehouse-configuration.html";
const LESSON_24 =
  "13-lesson-2-4-credit-usage-and-cost-management.html";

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

export default function Lesson23() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 2.3: Warehouse Configuration"
      summary="Module 2, Lesson 3. Intermediate, about 90–120 minutes including labs. Warehouse privileges, session and object parameters, Standard versus Snowpark-optimized warehouse types, and resource monitors in operational depth. This lesson builds on Lesson 1.3 rather than repeating sizes, scaling, or caches."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "How this lesson fits with Lesson 1.3", id: "fit" },
          { label: "Warehouse privileges", id: "privileges" },
          { label: "Session, user, and warehouse parameters", id: "parameters" },
          { label: "Warehouse types", id: "types" },
          { label: "Resource monitors in depth", id: "monitors" },
          { label: "Assigning monitors and what they cannot do", id: "assign" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 2 · Lesson 3 · Warehouse configuration">
        Lesson 1.3 covered warehouse sizes, credit rates, Auto-suspend, Auto-resume,
        scale up versus scale out, Standard versus Economy scaling policies, the
        three caches, and a first look at resource monitors. This lesson stays in
        Module 2 and goes deeper on privileges, parameters, warehouse types, and
        how resource monitors actually behave. Official Snowflake documentation is
        the primary source.
      </Callout>

      <Section heading="How this lesson fits with Lesson 1.3" id="fit">
        <Text>
          If you already remember how a Medium warehouse is billed, why the first
          60 seconds are a minimum, and when to scale out instead of up, keep that
          knowledge. You do not need to relearn it here. What you still need for
          the exam, and for day-to-day administration, is how access, timeouts, and
          credit limits wrap around that warehouse.
        </Text>
        <BulletList
          items={[
            "A role needs warehouse privileges before it can run queries, change size, or start and stop a warehouse.",
            "Statement timeouts and related parameters can be set at more than one level; official documentation specifies which value is enforced.",
            "WAREHOUSE_TYPE distinguishes Standard warehouses from Snowpark-optimized warehouses. Official resource-monitor documentation also describes Adaptive Warehouses.",
            "Resource monitors track warehouse and supporting cloud-services credits, not serverless or AI-service spend. Their limits do not apply the daily 10% cloud-services adjustment you learned in Lesson 1.4.",
          ]}
        />
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Virtual warehouses",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/warehouses",
              },
              {
                title: "Warehouse considerations",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/warehouses-considerations",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Warehouse privileges" id="privileges">
        <Text>
          Warehouse access is granted to roles, just like table or schema access.
          Official privilege documentation lists these warehouse privileges. Grant
          only what a role needs.
        </Text>
        <Table
          columns={["Privilege", "What it allows"]}
          rows={[
            [
              "USAGE",
              "Use a virtual warehouse and therefore execute queries on it. If AUTO_RESUME is enabled, USAGE also resumes a suspended warehouse automatically",
            ],
            [
              "OPERATE",
              "Change the warehouse state: start, stop, suspend, or resume. Also view current and past queries on the warehouse and abort running queries",
            ],
            [
              "MONITOR",
              "View current and past queries executed on the warehouse and usage statistics on that warehouse",
            ],
            [
              "MODIFY",
              "Change any warehouse properties, including size. Official ALTER WAREHOUSE documentation also states that MODIFY is required to assign a warehouse to a resource monitor",
            ],
            [
              "OWNERSHIP",
              "Full control over the warehouse. Only one role can hold OWNERSHIP at a time",
            ],
          ]}
        />
        <Text>
          Creating a warehouse requires the account-level CREATE WAREHOUSE
          privilege. Querying a table still also requires the object privileges
          from Lesson 2.2: USAGE on the database and schema, and SELECT on the
          table, plus USAGE on a warehouse.
        </Text>
        <Callout tone="warning" lead="MODIFY is required, but assignment is restricted">
          Official ALTER WAREHOUSE documentation says MODIFY is required to assign
          a warehouse to a resource monitor, and that only the ACCOUNTADMIN role
          can perform that assignment. Do not assume a custom role with MODIFY can
          attach a monitor on its own.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Access control privileges",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-access-control-privileges",
              },
              {
                title: "ALTER WAREHOUSE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/alter-warehouse",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Session, user, and warehouse parameters" id="parameters">
        <Text>
          Warehouses have properties such as size, Auto-suspend, Auto-resume, and
          scaling policy, which Lesson 1.3 already covered. They also participate
          in session-style parameters that can be set at more than one level.
        </Text>
        <Text>
          STATEMENT_TIMEOUT_IN_SECONDS is a frequent exam and operations topic.
          Official documentation states that it can be set at the account, user,
          session, or warehouse level. When it is set at more than one of those
          levels, the lowest non-zero value is enforced. A timeout of 0 means the
          limit is not applied at that level.
        </Text>
        <Text>
          A related parameter, STATEMENT_QUEUED_TIMEOUT_IN_SECONDS, limits how long
          a statement can wait in a warehouse queue before it is canceled. You can
          inspect parameter values with SHOW PARAMETERS, including IN SESSION, FOR
          USER, IN ACCOUNT, or IN WAREHOUSE.
        </Text>
        <Text>
          Users also have defaults that control the first context of a session.
          Official CREATE USER and ALTER USER documentation include DEFAULT_ROLE,
          DEFAULT_WAREHOUSE, and DEFAULT_NAMESPACE. A session can still change role
          or warehouse later with USE ROLE and USE WAREHOUSE, subject to grants.
        </Text>
        <Callout lead="Why the lowest non-zero timeout matters">
          If the account timeout is 2 hours, the warehouse timeout is 10 minutes,
          and the session timeout is 0, official behavior uses 10 minutes. A query
          that looks fine at the session level can still be canceled by a tighter
          warehouse or user setting.
        </Callout>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Controlling cost",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/cost-controlling-controls",
              },
              {
                title: "Parameters",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/parameters",
              },
              {
                title: "SHOW PARAMETERS",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/show-parameters",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Warehouse types" id="types">
        <Text>
          CREATE WAREHOUSE and ALTER WAREHOUSE set WAREHOUSE_TYPE. Official values
          you should know for this course are STANDARD and SNOWPARK-OPTIMIZED. The
          Snowpark-optimized value is specified as a quoted identifier,
          'SNOWPARK-OPTIMIZED'.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "std",
              label: "STANDARD",
              detail: "The default warehouse type for general SQL and many Snowpark jobs",
              series: 0,
            },
            {
              id: "spo",
              label: "SNOWPARK-OPTIMIZED",
              detail: "Recommended when Snowpark needs large memory",
              series: 1,
            },
          ]}
          edges={[
            {
              from: "std",
              to: "spo",
              label: "WAREHOUSE_TYPE",
              dashed: true,
            },
          ]}
        />
        <Text>
          Official Snowpark-optimized warehouse documentation states that Snowpark
          workloads can run on both Standard and Snowpark-optimized warehouses.
          Snowpark-optimized warehouses are recommended for Snowpark workloads with
          large memory requirements or a dependency on a specific CPU architecture.
          Documented examples include machine-learning training in a stored
          procedure on a single warehouse node, and some user-defined function or
          user-defined table function workloads. Workloads that do not use Snowpark
          might not benefit from a Snowpark-optimized warehouse.
        </Text>
        <Text>
          The default Snowpark-optimized configuration provides 16 times the memory
          per node compared with a Standard warehouse. You can optionally set
          RESOURCE_CONSTRAINT to choose memory and CPU architecture. Official
          generally available options include MEMORY_1X or MEMORY_1X_x86 with a
          minimum size of X-Small, and MEMORY_16X or MEMORY_16X_x86 with a minimum
          size of Medium. MEMORY_16X is the default constraint. A 1 TB option,
          MEMORY_64X or MEMORY_64X_x86, with a minimum size of Large, is documented
          as a preview feature available only on Amazon Web Services.
        </Text>
        <Callout lead="Creation and resumption can take longer">
          Official documentation notes that initial creation and resumption of a
          Snowpark-optimized warehouse might take longer than for a Standard
          warehouse. Credit consumption for these warehouses is published in Table 1
          of the Snowflake Service Consumption Table, not invented here.
        </Callout>
        <Text>
          Official resource-monitor documentation also describes Adaptive
          Warehouses. For those warehouses, a monitor Suspend or Suspend Immediate
          action disables the warehouse rather than suspending it in the Standard
          sense. The warehouse STATE is DISABLED. This course does not invent
          additional Adaptive Warehouse properties beyond what that official page
          states. Lesson 1.3 remains your reference for Standard multi-cluster
          Auto-scale and Maximized modes.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Snowpark-optimized warehouses",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/warehouses-snowpark-optimized",
              },
              {
                title: "CREATE WAREHOUSE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-warehouse",
              },
              {
                title: "Working with resource monitors",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/resource-monitors",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Resource monitors in depth" id="monitors">
        <Text>
          A resource monitor helps control costs and unexpected credit usage from
          running warehouses. Official documentation is explicit about scope: resource
          monitors work for warehouses only. You cannot use a resource monitor to
          track spending associated with serverless features and AI services. To
          monitor those features, official documentation points you to a budget
          instead. Lesson 2.4 returns to budgets in the wider cost picture.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "create",
              label: "CREATE RESOURCE MONITOR",
              detail: "Does not start tracking until it is assigned",
              series: 0,
            },
            {
              id: "assign",
              label: "Assign warehouses or set it at the account",
              detail: "Only ACCOUNTADMIN can make that assignment",
              series: 1,
            },
            {
              id: "wh",
              label: "Tracks warehouse credits",
              detail: "Cannot suspend cloud services; does not cover serverless or AI",
              series: 2,
            },
          ]}
          edges={[
            { from: "create", to: "assign" },
            { from: "assign", to: "wh" },
          ]}
        />
        <Text>
          The credit quota is the number of credits allocated to the monitor for a
          frequency interval. Snowflake tracks used credits for all warehouses
          assigned to the monitor, and that used amount resets to 0 at the interval.
          Official documentation states that the quota accounts for credits consumed
          by user-managed virtual warehouses and by virtual warehouses used by cloud
          services. If the limit is 1000 credits, a warehouse that consumes 700 and
          cloud services that consume 300 in the same interval can trigger an alert.
        </Text>
        <Callout tone="warning" lead="The 10% daily cloud-services adjustment is ignored">
          Resource monitor limits do not take into account the daily 10% adjustment
          for cloud services that you learned in Lesson 1.4. Snowflake uses all
          credit consumption by the cloud services layer to calculate whether a
          limit has been reached, even if that consumption is never billed.
        </Callout>
        <Text>
          There are two monitor types. An account monitor tracks credit usage of all
          warehouses in the account, and an account can have only one account
          monitor. A warehouse monitor tracks the warehouses assigned to it. An
          account can have multiple warehouse monitors. A warehouse monitor can have
          one or more warehouses assigned, but each warehouse can be assigned to only
          one resource monitor below the account level. Official documentation also
          states that a resource monitor cannot be assigned more than 500 warehouses.
        </Text>
        <Text>
          The default schedule starts monitoring immediately and resets used credits
          to 0 at the beginning of each calendar month, which is the start of the
          standard Snowflake billing cycle. You can customize frequency to Daily,
          Weekly, Monthly, Yearly, or Never, and you can set a start timestamp and an
          optional end timestamp. Frequency and start timestamp must be set together.
          Official documentation notes that, regardless of the time in the start
          timestamp, resource monitors reset at 12:00 AM UTC.
        </Text>
        <Text>
          Actions, also called triggers, fire at a threshold expressed as a
          percentage of the credit quota. Thresholds can be greater than 100. Official
          actions are:
        </Text>
        <Table
          columns={["Action", "Official behavior"]}
          rows={[
            [
              "Notify",
              "Send a notification and take no action on warehouses",
            ],
            [
              "Notify and Suspend",
              "Send a notification and suspend assigned Standard warehouses after currently executing statements complete. For Adaptive Warehouses, this disables the warehouse after running statements complete",
            ],
            [
              "Notify and Suspend Immediately",
              "Send a notification and suspend assigned Standard warehouses immediately, canceling currently executing statements. For Adaptive Warehouses, this disables the warehouse immediately",
            ],
          ]}
        />
        <Text>
          Each resource monitor can have one Suspend action, one Suspend Immediate
          action, and up to five Notify actions. A resource monitor must have at
          least one action defined; otherwise nothing happens when used credits reach
          a threshold.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Working with resource monitors",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/resource-monitors",
              },
              {
                title: "CREATE RESOURCE MONITOR",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-resource-monitor",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Assigning monitors and what they cannot do" id="assign">
        <Text>
          Only users with the ACCOUNTADMIN role can create a resource monitor.
          An account administrator can grant MONITOR or MODIFY on a specific monitor
          so other roles can view or change that monitor with SQL. Official
          documentation states that only account administrators can view and manage
          resource monitors in the web interface, and that only ACCOUNTADMIN can set
          an account-level monitor or assign warehouses to a monitor.
        </Text>
        <Text>
          In SQL, create the monitor first, then assign it. Use ALTER WAREHOUSE ...
          SET RESOURCE_MONITOR = ... for a warehouse monitor, or ALTER ACCOUNT SET
          RESOURCE_MONITOR = ... for the account monitor. In the web interface, you
          must assign at least one warehouse, or set the monitor at the account
          level, at creation time.
        </Text>
        <Text>
          An account-level resource monitor does not override warehouse-level
          assignment. If either the account monitor or the warehouse monitor reaches
          its threshold and a suspend action is defined, Standard warehouses are
          suspended and Adaptive Warehouses are disabled. The actual credits used by
          a warehouse can be less than its warehouse-monitor quota if the account
          quota is reached first.
        </Text>
        <BulletList
          items={[
            "An account-level resource monitor does not control credit usage by Snowflake-provided compute for serverless features such as Snowpipe, Automatic Clustering, and materialized views.",
            "A warehouse-level resource monitor can monitor, but cannot suspend, credit usage by cloud services. After a Standard warehouse is suspended, subsequent queries run against that warehouse can still result in additional cloud-services costs.",
            "Resource monitors are intended for tracking credit consumption per interval, such as a day, week, or month. They are not intended for precise hourly or individual-credit limits. Official guidance is to use a buffer, for example a 90% threshold instead of 100%, and to assign only one warehouse to a monitor when you need tighter per-warehouse control.",
          ]}
        />
        <Text>
          After a Suspend or Suspend Immediate threshold is reached, assigned
          Standard warehouses cannot be resumed, and Adaptive Warehouses cannot be
          enabled, until the next interval starts, the credit quota is increased, the
          suspend threshold is increased, the warehouses are no longer assigned to the
          monitor, or the monitor is dropped.
        </Text>
        <Text>
          Notifications are disabled by default. Account administrators must verify
          their email and enable resource-monitor notifications in their profile.
          Warehouse-monitor notifications go to those enabled account administrators
          and can also go by email to up to five non-administrator users listed in
          NOTIFY_USERS. Non-administrator users cannot be added to the notification
          list for an account monitor.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Working with resource monitors",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/resource-monitors",
              },
              {
                title: "ALTER RESOURCE MONITOR",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/alter-resource-monitor",
              },
              {
                title: "SHOW RESOURCE MONITORS",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/show-resource-monitors",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Text>
          These labs inspect an existing warehouse. They do not require ACCOUNTADMIN.
          Creating a resource monitor, assigning one, or creating a Snowpark-optimized
          warehouse is optional and is shown only as reference SQL. If a statement
          fails with a privilege error, record the error and continue.
        </Text>
        <Callout lead="Lab context">
          Use the same study objects as earlier lessons when they already exist:
          warehouse CORE_LEARN_WH, database CORE_LEARN_DB, and schema LAB.
        </Callout>
        <Section heading="Lab 1 · Inspect the warehouse">
          <SqlBlock>
            {`USE WAREHOUSE CORE_LEARN_WH;
USE DATABASE CORE_LEARN_DB;
USE SCHEMA LAB;

SHOW WAREHOUSES LIKE 'CORE_LEARN_WH';
DESC WAREHOUSE CORE_LEARN_WH;}`}
          </SqlBlock>
          <Text>
            In the SHOW WAREHOUSES output, note size, state, auto_suspend,
            auto_resume, type, and the resource_monitor column. A null or empty
            resource_monitor value means this warehouse is not assigned to a
            warehouse-level monitor.
          </Text>
        </Section>
        <Section heading="Lab 2 · Compare timeout parameters">
          <SqlBlock>
            {`SHOW PARAMETERS LIKE 'STATEMENT_TIMEOUT%' IN SESSION;
SHOW PARAMETERS LIKE 'STATEMENT_TIMEOUT%' IN WAREHOUSE CORE_LEARN_WH;
SHOW PARAMETERS LIKE 'STATEMENT_QUEUED_TIMEOUT%' IN WAREHOUSE CORE_LEARN_WH;

-- Optional: inspect your user defaults if you have the privilege
SHOW PARAMETERS LIKE 'DEFAULT_%' IN USER;}`}
          </SqlBlock>
          <Text>
            Compare the session and warehouse values. Remember that official
            documentation enforces the lowest non-zero STATEMENT_TIMEOUT_IN_SECONDS
            when more than one level is set. Do not change account-level parameters in
            a shared account.
          </Text>
        </Section>
        <Section heading="Lab 3 · Review warehouse grants">
          <SqlBlock>
            {`SHOW GRANTS ON WAREHOUSE CORE_LEARN_WH;
SHOW GRANTS TO ROLE PUBLIC;}`}
          </SqlBlock>
          <Text>
            Look for USAGE, OPERATE, MONITOR, MODIFY, and OWNERSHIP. Confirm that the
            role you use for everyday queries has USAGE, which is what lets Auto-resume
            start the warehouse when you run SQL.
          </Text>
        </Section>
        <Section heading="Lab 4 · Optional resource monitor and Snowpark syntax">
          <Text>
            Run the SHOW statements first. Only ACCOUNTADMIN can create a monitor or
            assign a warehouse to one. Leave the CREATE and ALTER statements commented
            unless you are practicing in an account where that is allowed, and drop any
            objects you create when you finish.
          </Text>
          <SqlBlock>
            {`SHOW RESOURCE MONITORS;

-- Reference only. Requires ACCOUNTADMIN.
-- CREATE RESOURCE MONITOR core_learn_rm
--   WITH CREDIT_QUOTA = 20
--   TRIGGERS
--     ON 75 PERCENT DO NOTIFY
--     ON 90 PERCENT DO SUSPEND
--     ON 100 PERCENT DO SUSPEND_IMMEDIATE;
-- ALTER WAREHOUSE CORE_LEARN_WH SET RESOURCE_MONITOR = core_learn_rm;

-- Reference only. Creating a new warehouse requires CREATE WAREHOUSE.
-- CREATE WAREHOUSE core_learn_so_wh
--   WAREHOUSE_SIZE = 'MEDIUM'
--   WAREHOUSE_TYPE = 'SNOWPARK-OPTIMIZED'
--   AUTO_SUSPEND = 60
--   AUTO_RESUME = TRUE;
-- DROP WAREHOUSE IF EXISTS core_learn_so_wh;}`}
          </SqlBlock>
        </Section>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "SHOW WAREHOUSES",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/show-warehouses",
              },
              {
                title: "DESCRIBE WAREHOUSE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/desc-warehouse",
              },
              {
                title: "SHOW GRANTS",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/show-grants",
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
              "A role can query with a warehouse but cannot resize it",
              "USAGE allows running queries and can auto-resume the warehouse. MODIFY is required to change properties including size",
            ],
            [
              "A custom role has MODIFY on a warehouse and tries to attach a resource monitor",
              "Official documentation requires MODIFY and also states that only ACCOUNTADMIN can assign a warehouse to a resource monitor",
            ],
            [
              "A statement timeout looks generous at the session level, but queries still cancel early",
              "When STATEMENT_TIMEOUT_IN_SECONDS is set at more than one level, the lowest non-zero value is enforced",
            ],
            [
              "A monitor with a 100-credit quota does not fire even though billed cloud-services credits look small",
              "Monitor limits include all cloud-services consumption and ignore the daily 10% adjustment",
            ],
            [
              "Snowpipe or Automatic Clustering continues after an account monitor suspends warehouses",
              "Resource monitors do not control serverless feature compute; official documentation points to budgets for that spend",
            ],
            [
              "A warehouse is assigned to two warehouse-level monitors",
              "That is not allowed. Each warehouse can be assigned to only one resource monitor below the account level",
            ],
            [
              "SUSPEND versus SUSPEND_IMMEDIATE",
              "SUSPEND waits for currently executing statements. SUSPEND_IMMEDIATE cancels them",
            ],
            [
              "Choosing Snowpark-optimized for ordinary SQL",
              "Official documentation says workloads that do not use Snowpark might not benefit",
            ],
          ]}
        />
        <Section heading="Additional traps">
          <NumberedList
            items={[
              "After a warehouse is suspended by a monitor, later queries against it can still incur cloud-services cost. A warehouse-level monitor can monitor those credits but cannot suspend cloud services.",
              "Use a buffer under 100% if you need a practical stop, because even SUSPEND_IMMEDIATE can take some time and consume additional credits.",
              "Notifications are off by default. Non-administrators can receive email only for warehouse monitors, not for the account monitor.",
              "If you customize a monitor schedule, you cannot change it back to the default; official documentation says you must drop the monitor and create a new one.",
              "Creating a resource monitor in SQL does not start tracking until you assign warehouses or set the monitor at the account level.",
            ]}
          />
        </Section>
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          numbered
          links={[
            {
              title: "Virtual warehouses",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/warehouses",
            },
            {
              title: "Warehouse considerations",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/warehouses-considerations",
            },
            {
              title: "Snowpark-optimized warehouses",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/warehouses-snowpark-optimized",
            },
            {
              title: "Working with resource monitors",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/resource-monitors",
            },
            {
              title: "Access control privileges",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/security-access-control-privileges",
            },
            {
              title: "Controlling cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-controlling-controls",
            },
            {
              title: "Parameters",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/parameters",
            },
            {
              title: "CREATE WAREHOUSE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-warehouse",
            },
            {
              title: "ALTER WAREHOUSE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/alter-warehouse",
            },
            {
              title: "SHOW WAREHOUSES",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/show-warehouses",
            },
            {
              title: "DESCRIBE WAREHOUSE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/desc-warehouse",
            },
            {
              title: "SHOW PARAMETERS",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/show-parameters",
            },
            {
              title: "ALTER USER",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/alter-user",
            },
            {
              title: "CREATE RESOURCE MONITOR",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-resource-monitor",
            },
            {
              title: "ALTER RESOURCE MONITOR",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/alter-resource-monitor",
            },
            {
              title: "SHOW RESOURCE MONITORS",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/show-resource-monitors",
            },
            {
              title: "SHOW GRANTS",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/show-grants",
            },
            {
              title: "USE WAREHOUSE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/use-warehouse",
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
            "Name the warehouse privileges USAGE, OPERATE, MONITOR, MODIFY, and OWNERSHIP, and give an example of what each allows.",
            "State that USAGE can auto-resume a warehouse when AUTO_RESUME is enabled.",
            "Explain that only ACCOUNTADMIN can assign a warehouse to a resource monitor, even though MODIFY is required for that assignment.",
            "Describe STATEMENT_TIMEOUT_IN_SECONDS at account, user, session, and warehouse levels, and that the lowest non-zero value is enforced.",
            "Distinguish Standard and Snowpark-optimized warehouses, including when official documentation recommends the latter.",
            "Describe resource monitor quota, interval, account versus warehouse monitors, and the three action types.",
            "State that resource monitors do not apply the 10% daily cloud-services adjustment, and do not control serverless or AI-service spend.",
            "Predict what happens after a Suspend or Suspend Immediate threshold is reached, including leftover cloud-services cost.",
            "List official recommendations such as using a threshold buffer and assigning one warehouse per monitor for tighter control.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 2.3 quiz, then continue to
          Lesson 2.4 on credit usage and cost management.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 2.3 quiz: Warehouse Configuration",
              site: "Course page",
              href: QUIZ_23,
            },
            {
              title: "Lesson 2.4: Credit Usage and Cost Management",
              site: "Course page",
              href: LESSON_24,
            },
            {
              title: "Lesson 2.2: Users, Roles, and Access Control",
              site: "Course page",
              href: LESSON_22,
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
