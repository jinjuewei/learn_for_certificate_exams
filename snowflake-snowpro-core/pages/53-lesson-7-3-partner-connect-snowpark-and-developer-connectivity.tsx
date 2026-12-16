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
  useGrokTheme,
} from "grok/canvas";

const HUB =
  "00-hub.html";
const LESSON_72 =
  "51-lesson-7-2-private-connectivity-account-identifiers-and-connection-urls.html";
const QUIZ_72 =
  "52-quiz-7-2-private-connectivity-account-identifiers-and-connection-urls.html";
const QUIZ_73 =
  "54-quiz-7-3-partner-connect-snowpark-and-developer-connectivity.html";
const LESSON_74 =
  "55-lesson-7-4-connectivity-review-and-cross-module-exam-traps.html";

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

export default function Lesson73() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 7.3: Partner Connect, Snowpark, and Developer Connectivity"
      summary="Core-level official facts for Integrated SaaS / Partner Connect trials, Snowpark, the Snowflake SQL API, Notebooks, and Streamlit in Snowflake."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "What this lesson covers", id: "what" },
          { label: "Integrated SaaS listings and Partner Connect naming", id: "partner" },
          { label: "Snowpark", id: "snowpark" },
          { label: "Snowflake SQL API", id: "sql-api" },
          { label: "Notebooks and Streamlit in Snowflake", id: "apps" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Knowledge checklist", id: "checklist" },
          { label: "Labs (inspect only)", id: "labs" },
          { label: "Official documentation", id: "docs" },
        ]}
      />

      <Section heading="What this lesson covers" id="what">
        <Text>
          Lesson 7.1 covered client tools and drivers. Lesson 7.2 covered account
          identifiers and inbound private connectivity. This lesson stays at SnowPro
          Core level on how applications and developers connect: starting a partner
          SaaS trial from a Marketplace listing, using Snowpark to process data inside
          Snowflake, calling the SQL API, and using Notebooks and Streamlit in Snowflake.
        </Text>
        <Callout tone="warning" lead="Shared-lab safety">
          Do not start an Integrated SaaS or partner trial, and do not run
          SYSTEM$REMOVE_ETL_INTEGRATION, in a shared training account. The labs here
          are inspect-only. Example Snowpark and SQL API snippets are for reading,
          not for pasting secrets into a worksheet.
        </Callout>
      </Section>

      <Section heading="Integrated SaaS listings and Partner Connect naming" id="partner">
        <Text>
          Official documentation that historically described Snowflake Partner Connect
          now documents trial SaaS applications from Marketplace listings. Some
          Marketplace listings offer an Integrated SaaS delivery method. An Integrated
          SaaS listing lets you start a free trial of a provider's SaaS application
          directly from the listing page.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "list",
              label: "Integrated SaaS listing",
              detail: "Start a trial from Marketplace; historically Partner Connect",
              series: 0,
            },
            {
              id: "pc",
              label: "PC_ objects and a trial warehouse",
              detail: "The trial warehouse still bills if you run it",
              series: 1,
            },
          ]}
          edges={[{ from: "list", to: "pc" }]}
        />
        <Text>
          When you start a trial, official documentation states that Snowflake creates
          a database, warehouse, system user, and system role in your account that the
          provider uses to read or ingest the data that you authorize. You start the
          trial from Snowsight by opening Marketplace, opening the listing, and
          selecting Start free trial. Snowflake then creates the listed objects and
          redirects you to the provider's site to finish activating the trial.
        </Text>
        <Text>
          Requirements official documentation lists: you must use ACCOUNTADMIN, or a
          custom role with the privileges required to create those objects, and you
          must have a verified email address in Snowflake. After the trial is active,
          querying data and using the warehouse incur standard Snowflake compute
          charges, but you are not charged for the listing during the trial period.
        </Text>
        <Table
          columns={["Object pattern", "Type", "Official notes"]}
          rows={[
            [
              "PC_<PROVIDER>_DB",
              "Database",
              "Empty by default and can store data for querying. Existing databases can be used if you grant access.",
            ],
            [
              "PC_<PROVIDER>_WH",
              "Warehouse",
              "Default size is X-Small and can be changed. Monitor it; scheduled app features can consume credits.",
            ],
            [
              "PC_<PROVIDER>_USER",
              "System user",
              "The user that connects from the provider's application. A random password is generated.",
            ],
            [
              "PC_<PROVIDER>_ROLE",
              "Role",
              "PUBLIC is granted to this role, and this role is granted to SYSADMIN so account administrators can manage the trial.",
            ],
          ]}
        />
        <Text>
          Official examples keep the PC_ prefix and the provider ID in uppercase, for
          example PC_FIVETRAN_DB for Fivetran. If a network policy restricts access by
          IP address, official documentation says the provider cannot reach the account
          until you add the provider's allowed IP addresses. To stop a trial, official
          documentation tells an account administrator to run SELECT
          SYSTEM$REMOVE_ETL_INTEGRATION('partner_id'); which drops the database,
          warehouse, system user, and role created for the trial. Removing the
          connection does not remove the Marketplace trial record, so you cannot start
          a new trial of the same listing on an account that has already trialed it.
        </Text>
        <Callout lead="Exam wording">
          Older study materials may still say Partner Connect. Official current
          documentation describes the same family of trial objects and the PC_ naming
          pattern as Integrated SaaS listings on Snowflake Marketplace. If an exam
          question uses either name, match the official behavior: ACCOUNTADMIN (or
          equivalent), verified email, automatically created PC_ objects, compute
          charges on the trial warehouse, and SYSTEM$REMOVE_ETL_INTEGRATION to remove
          the connection.
        </Callout>
      </Section>

      <Section heading="Snowpark" id="snowpark">
        <Text>
          Official documentation describes the Snowpark API as an intuitive library for
          querying and processing data at scale in Snowflake. You can build applications
          that process data in Snowflake without moving the data to the system where
          your application code runs. Snowflake currently provides Snowpark libraries
          for three languages: Java, Python, and Scala.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "code",
              label: "Your Snowpark code",
              detail: "Java, Python, or Scala",
              series: 0,
            },
            {
              id: "df",
              label: "Lazy DataFrame plan",
              detail: "Work stays in Snowflake; data is not moved to the client",
              series: 1,
            },
            {
              id: "exec",
              label: "Executed in Snowflake",
              series: 2,
            },
          ]}
          edges={[
            { from: "code", to: "df" },
            { from: "df", to: "exec" },
          ]}
        />
        <BulletList
          items={[
            "All computations are done within Snowflake. Official documentation states there is no requirement for a separate cluster outside of Snowflake, and that scale and compute management are handled by Snowflake.",
            "Compared with the Snowflake Connector for Spark, official documentation highlights pushdown for all operations, including Snowflake UDFs, so transformation happens in the Snowflake data cloud.",
            "The core abstraction is the DataFrame. You construct a DataFrame in client code, but the data is not retrieved at construction time. Snowpark operations are executed lazily on the server until you perform an action such as collect or show.",
            "You can build SQL with native language constructs (for example session.table(...).select(...)) or still execute a SQL string.",
            "You can create UDFs inline. Snowpark can push that custom code to the server so it operates on the data at scale, without transferring the data to the client to run the function.",
          ]}
        />
        <Text>
          A Core-level Python pattern looks like this. You would run it in a notebook,
          a Snowpark session, or a development environment, not as raw worksheet SQL.
        </Text>
        <SqlBlock>
          {"# Core-level Snowpark Python pattern (not worksheet SQL)\n# from snowflake.snowpark.functions import col\n# df = session.table(\"sample_product_data\").select(col(\"id\"), col(\"name\"))\n# results = df.collect()  # this action sends the query to Snowflake"}
        </SqlBlock>
        <Text>
          Snowpark-optimized warehouses, which earlier lessons mentioned as a warehouse
          type, are a compute choice for some Snowpark workloads. They are not a
          substitute for the Snowpark library itself.
        </Text>
      </Section>

      <Section heading="Snowflake SQL API" id="sql-api">
        <Text>
          Official documentation describes the Snowflake SQL API as a REST API that you
          can use to access and update data in a Snowflake database, and to develop
          custom applications and integrations that perform queries or manage your
          deployment. You can submit SQL statements for execution, check the status of
          a statement, and cancel a statement. Official documentation says you can use
          the API to execute standard queries and most DDL and DML statements.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "app",
              label: "Custom application",
              series: 0,
            },
            {
              id: "api",
              label: "SQL API /api/v2/statements/",
              detail: "OAuth or key-pair; not username and password",
              series: 1,
            },
            {
              id: "sf",
              label: "Submit, poll, or cancel a statement",
              series: 2,
            },
          ]}
          edges={[
            { from: "app", to: "api" },
            { from: "api", to: "sf" },
          ]}
        />
        <Text>
          The API is available at https://account_identifier.snowflakecomputing.com/api.
          Beginning with Snowflake version 6.3, official documentation describes the
          /api/v2/statements/ resource with these endpoints:
        </Text>
        <Table
          columns={["Endpoint", "Purpose"]}
          rows={[
            ["/api/v2/statements/", "Submit SQL statements for execution"],
            ["/api/v2/statements/statementHandle", "Check the status of a submitted statement"],
            ["/api/v2/statements/statementHandle/cancel", "Cancel execution of a statement"],
          ]}
        />
        <Text>
          Official authentication documentation for the SQL API tells you to use OAuth
          or key-pair authentication with the Snowflake server. You can also call the
          SQL API over AWS PrivateLink, Azure Private Link, or Google Cloud Private
          Service Connect by substituting the account's private connectivity URL for the
          standard account URL in every request, including statementHandle URLs. Official
          documentation tells ACCOUNTADMIN to run SYSTEM$GET_PRIVATELINK_CONFIG and use
          the returned privatelink-account-url value.
        </Text>
      </Section>

      <Section heading="Notebooks and Streamlit in Snowflake" id="apps">
        <Text>
          Official documentation describes Snowflake Notebooks as a unified development
          interface in Snowsight: an interactive, cell-based environment for Python, SQL,
          and Markdown. You can explore data already in Snowflake, write SQL or Python,
          visualize results, add notes in Markdown, integrate with Git, and schedule
          notebook runs. Access uses Snowflake role-based access control. Official
          documentation states that ownership is required to access and edit notebooks.
        </Text>
        <Text>
          Notebooks offer two runtimes. Warehouse Runtime runs the kernel on a notebook
          warehouse. Container Runtime runs the kernel on a Snowpark Container Services
          compute pool. Official documentation states that for both runtimes, SQL and
          Snowpark queries are always executed on the warehouse for optimized performance.
        </Text>
        <Text>
          Snowpark Python and Streamlit come preinstalled in the Notebooks environment.
          Official documentation shows this session pattern in a notebook:
        </Text>
        <SqlBlock>
          {"# In a Snowflake Notebook Python cell\n# from snowflake.snowpark.context import get_active_session\n# session = get_active_session()"}
        </SqlBlock>
        <Text>
          Official documentation describes Streamlit in Snowflake as a way to build and
          share Streamlit apps where Snowflake manages the underlying compute and storage.
          Source code and environment configuration are stored in a Snowflake object that
          uses RBAC to manage access. You can choose a warehouse or a container runtime.
          Streamlit in Snowflake works with Snowpark, UDFs, stored procedures, and the
          Snowflake Native App Framework. You can also use Streamlit visualizations inside
          a notebook. This course stays at that conceptual Core level; it does not walk
          through publishing a production app.
        </Text>
      </Section>

      <Section heading="Exam tips and traps" id="exam-tips">
        <BulletList
          items={[
            "Snowpark processes data in Snowflake. It is not a requirement to export the table to a client Spark cluster first.",
            "Snowpark languages officially listed today are Java, Python, and Scala. Do not invent additional official Snowpark client languages.",
            "DataFrames are lazy until an action such as collect or show runs. Constructing the DataFrame does not by itself retrieve the rows.",
            "The SQL API is a REST API at /api/v2/statements/. It is not the same thing as SnowSQL, JDBC, or Snowpark.",
            "SQL API authentication in official documentation is OAuth or key-pair, not a username-only password example as the documented method.",
            "Integrated SaaS / Partner Connect trials create PC_ database, warehouse, user, and role objects. PUBLIC is granted to the role, and the role is granted to SYSADMIN. The trial warehouse still consumes compute credits.",
            "SYSTEM$REMOVE_ETL_INTEGRATION removes the created objects but does not let you immediately retry the same listing trial on the same account.",
            "In Notebooks, SQL and Snowpark queries still execute on a warehouse, even when you choose Container Runtime for the kernel.",
            "Ownership is required to access and edit notebooks. Streamlit in Snowflake apps are Snowflake objects secured with RBAC.",
          ]}
        />
      </Section>

      <Section heading="Knowledge checklist" id="checklist">
        <BulletList
          items={[
            "I can describe an Integrated SaaS / Partner Connect trial: who can start it, which PC_ objects are created, and how the connection is removed.",
            "I can explain that Snowpark runs transformations in Snowflake, uses lazy DataFrames, and is officially available for Java, Python, and Scala.",
            "I can name the SQL API resource and its submit, status, and cancel endpoints, plus official authentication methods.",
            "I can distinguish Notebooks and Streamlit in Snowflake at a conceptual level, including warehouse versus container runtimes and get_active_session().",
          ]}
        />
      </Section>

      <Section heading="Labs (inspect only)" id="labs">
        <Section heading="Lab 1: Session context for developer work">
          <Text>
            Confirm the role, warehouse, and account you would use before creating a
            notebook or a Streamlit app. Do not create a trial or change account
            parameters.
          </Text>
          <SqlBlock>
            {"SELECT CURRENT_USER() AS user_name,\n       CURRENT_ROLE() AS role_name,\n       CURRENT_WAREHOUSE() AS warehouse,\n       CURRENT_DATABASE() AS database_name,\n       CURRENT_SCHEMA() AS schema_name,\n       CURRENT_ORGANIZATION_NAME() || '-' || CURRENT_ACCOUNT_NAME() AS account_identifier;"}
          </SqlBlock>
        </Section>
        <Section heading="Lab 2: Look for existing trial objects without creating any">
          <Text>
            If your role can run SHOW commands, look for objects whose names start with
            PC_. In many training accounts you will see none. That is expected. Do not
            start a Marketplace SaaS trial just to create them.
          </Text>
          <SqlBlock>
            {"SHOW DATABASES LIKE 'PC_%';\nSHOW WAREHOUSES LIKE 'PC_%';\nSHOW ROLES LIKE 'PC_%';\nSHOW USERS LIKE 'PC_%';"}
          </SqlBlock>
        </Section>
      </Section>

      <Section heading="Read more in the Snowflake docs" id="docs">
        <LinkCards
          links={[
            {
              title: "Trial SaaS applications from listings",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/collaboration/consumer-saas-trials",
            },
            {
              title: "Partner Connect documentation path (current Integrated SaaS topic)",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/ecosystem-partner-connect",
            },
            {
              title: "Snowpark API",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/developer-guide/snowpark",
            },
            {
              title: "Snowpark Library for Python",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/developer-guide/snowpark/python/index",
            },
            {
              title: "Snowflake SQL API",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/developer-guide/sql-api/index",
            },
            {
              title: "About the SQL API endpoints",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/developer-guide/sql-api/about-endpoints",
            },
            {
              title: "About Snowflake Notebooks",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/ui-snowsight/notebooks",
            },
            {
              title: "About Streamlit in Snowflake",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/developer-guide/streamlit/about-streamlit",
            },
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 7.3 quiz, then continue with Lesson 7.4,
          a Module 7 review and cross-module exam-traps recap.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 7.3 quiz: Partner Connect, Snowpark, and Developer Connectivity",
              site: "Course page",
              href: QUIZ_73,
            },
            {
              title: "Lesson 7.4: Connectivity Review and Cross-Module Exam Traps",
              site: "Course page",
              href: LESSON_74,
            },
            {
              title: "Lesson 7.2 quiz: Private Connectivity, Account Identifiers, and Connection URLs",
              site: "Course page",
              href: QUIZ_72,
            },
            {
              title: "Lesson 7.2: Private Connectivity, Account Identifiers, and Connection URLs",
              site: "Course page",
              href: LESSON_72,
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
