import {
  Page,
  Section,
  Text,
  Callout,
  Checklist,
  Table,
  Rows,
  Metrics,
  LinkCards,
  Divider,
  Button,
  BulletList,
  useState,
  useGrokTheme,
} from "grok/canvas";

const AS_OF = "Recorded status as of 12 November 2026, Europe/Berlin. Checklists are read-only; reply in chat to update them.";

type LessonBranch = {
  id: string;
  title: string;
  href: string;
  concepts: string[];
};

type ModuleBranch = {
  id: string;
  title: string;
  caption: string;
  lessons: LessonBranch[];
};

const COURSE_TREE: ModuleBranch[] = [
  {
    id: "m1",
    title: "Module 1 — Architecture",
    caption: "Use the Snowflake AI Data Cloud architecture",
    lessons: [
      {
        id: "l1.1",
        title: "1.1 Snowflake Architecture",
        href: "01-lesson-1-1-snowflake-architecture.html",
        concepts: [
          "Storage, compute, and cloud services scale independently",
          "Virtual warehouses do not store table data",
          "Two warehouses can query the same table independently",
          "Suspending a warehouse does not delete persisted data",
          "Cloud services handles authentication, metadata, and query optimization",
        ],
      },
      {
        id: "l1.2",
        title: "1.2 Storage and Micro-partitions",
        href: "02-lesson-1-2-storage-and-micro-partitions.html",
        concepts: [
          "Micro-partitions are automatic; clustering keys are optional",
          "Pruning uses partition metadata and does not require an explicit clustering key",
          "Clustering depth is average micro-partition overlap; smaller is better",
          "Micro-partitions are immutable; DML writes new partitions",
          "Time Travel: Standard 0 or 1 day; Enterprise permanent 0–90 days",
          "Fail-safe is 7 days after Time Travel; none on temporary or transient tables",
        ],
      },
      {
        id: "l1.3",
        title: "1.3 Virtual Warehouses",
        href: "03-lesson-1-3-virtual-warehouses.html",
        concepts: [
          "Gen1 credits double with size (X-Small = 1 credit/hour); 60-second minimum, then per-second",
          "Scale up for one slow query; scale out for concurrency and queuing",
          "Multi-cluster Auto-scale versus Maximized; Standard versus Economy policy",
          "Auto-suspend and auto-resume; idle time still bills until the warehouse suspends",
          "Warehouse-local cache is dropped on suspend; the result cache is not",
          "Multi-cluster does not split one SQL statement across clusters",
        ],
      },
      {
        id: "l1.4",
        title: "1.4 Cloud Services",
        href: "05-lesson-1-4-cloud-services.html",
        concepts: [
          "Authentication and access control run in cloud services, not in the warehouse",
          "Metadata-only operations such as SHOW, EXPLAIN, and many DDL or clone commands need no running warehouse",
          "EXPLAIN compiles but does not execute, and still uses cloud services credits",
          "The persisted result cache is owned by cloud services, lasts 24 hours, and survives warehouse suspend",
          "Result reuse requires an exact SQL text match, including case and aliases",
          "Daily 10% cloud services billing adjustment: consumed credits are not always billed credits",
        ],
      },
    ],
  },
  {
    id: "m2",
    title: "Module 2 — Accounts and warehouses",
    caption: "Manage Snowflake accounts and virtual warehouses",
    lessons: [
      {
        id: "l2.1",
        title: "2.1 Account and Object Hierarchy",
        href: "07-lesson-2-1-account-and-object-hierarchy.html",
        concepts: [
          "Hierarchy: organization → account → database → schema → objects",
          "Warehouse, user, and role are account-level; stage and file format are schema objects",
          "INFORMATION_SCHEMA is automatic, read-only, and per database; it is not ACCOUNT_USAGE",
          "Unquoted mytable equals \"MYTABLE\"; quoted \"mytable\" is a different object",
          "ORGADMIN is being phased out in favor of GLOBALORGADMIN",
        ],
      },
      {
        id: "l2.2",
        title: "2.2 Users, Roles, and Access Control",
        href: "09-lesson-2-2-users-roles-and-access-control.html",
        concepts: [
          "Standard RBAC: privileges are granted to roles; roles are granted to users or other roles",
          "ACCOUNTADMIN is not a superuser and should not be the default role",
          "SECURITYADMIN's MANAGE GRANTS privilege does not by itself create objects",
          "Database roles cannot be activated in a session; grant them to an account role first",
          "Grants on a source object do not transfer to a clone; grants inside a cloned database or schema are retained",
        ],
      },
      {
        id: "l2.3",
        title: "2.3 Warehouse Configuration",
        href: "11-lesson-2-3-warehouse-configuration.html",
        concepts: [
          "A resource monitor does not start tracking until warehouses are assigned or it is set at the account",
          "A warehouse-level monitor cannot suspend cloud services credits",
          "Use a buffer under 100%; even SUSPEND_IMMEDIATE can take time and consume credits",
          "Notifications are off by default; non-admins can receive email only for warehouse monitors",
          "A customized monitor schedule cannot be reverted to the default; drop and recreate the monitor",
        ],
      },
      {
        id: "l2.4",
        title: "2.4 Credit Usage and Cost Management",
        href: "13-lesson-2-4-credit-usage-and-cost-management.html",
        concepts: [
          "Official total cost is compute plus storage plus data transfer",
          "Cloud-services billing uses the daily 10% adjustment; resource monitors do not",
          "Resource monitors do not control serverless or AI-service spend; official docs point to budgets",
          "Staged files, Time Travel, and Fail-safe are storage cost, not compute",
          "ACCOUNT_USAGE queries need a warehouse and privileges, and the views have documented latency",
        ],
      },
    ],
  },
  {
    id: "m3",
    title: "Module 3 — Loading, unloading, and transformation",
    caption: "Perform data loading, unloading, and transformation",
    lessons: [
      {
        id: "l3.1",
        title: "3.1 Stages",
        href: "15-lesson-3-1-stages.html",
        concepts: [
          "Internal stages are user, table, and named; external stages point at cloud storage",
          "A table stage can load only into its own table",
          "A named stage is a schema object; you still need USAGE on the database and schema",
          "Prefer a storage integration; do not store cloud secrets in worksheets",
          "PUT and GET apply to internal stages; you can SELECT staged files before loading",
        ],
      },
      {
        id: "l3.2",
        title: "3.2 File Formats and Bulk Loading",
        href: "17-lesson-3-2-file-formats-and-bulk-loading.html",
        concepts: [
          "PURGE defaults to FALSE; leftover staged files still incur storage cost",
          "ON_ERROR = CONTINUE reports at most one error message per file",
          "INFORMATION_SCHEMA.LOAD_HISTORY: 14 days, 10,000 rows, current database; cleared if the table is dropped",
          "COPY from a table stage can omit FROM because the source is implied",
          "Bulk COPY uses a virtual warehouse; it is not serverless Snowpipe",
        ],
      },
      {
        id: "l3.3",
        title: "3.3 Snowpipe",
        href: "19-lesson-3-3-snowpipe.html",
        concepts: [
          "Snowpipe is continuous and serverless; AUTO_INGEST defaults to FALSE",
          "Recreating a pipe drops its load metadata and can reload or miss files",
          "Truncating the target table does not clear pipe load metadata",
          "A pipe paused for more than 14 days can become stale",
          "End stage and pipe paths with a forward slash",
        ],
      },
      {
        id: "l3.4",
        title: "3.4 Unloading Data",
        href: "21-lesson-3-4-unloading-data.html",
        concepts: [
          "COPY INTO a location uses a virtual warehouse; there is no serverless Snowpipe-style unload",
          "MAX_FILE_SIZE defaults to 16 MB and can be as high as 5 GB when SINGLE is FALSE",
          "Staged unload files count toward storage until you REMOVE them",
          "FORMAT_NAME and TYPE are mutually exclusive on COPY INTO a location",
          "Data-transfer cost can apply when data leaves the region or cloud",
        ],
      },
      {
        id: "l3.5",
        title: "3.5 Data Transformation",
        href: "23-lesson-3-5-data-transformation.html",
        concepts: [
          "COPY transformations reshape at load time; they are not a substitute for MERGE, streams, or tasks",
          "Stream METADATA$ACTION is INSERT or DELETE; updates appear as a delete plus an insert, with ISUPDATE true",
          "APPEND_ONLY streams track inserts only",
          "Resume a task only when you intend it to run; a resumed task uses compute",
          "Official documentation often requires a task to be suspended before you change its properties",
        ],
      },
    ],
  },
  {
    id: "m4",
    title: "Module 4 — Data types and data shapes",
    caption: "Use structured, semi-structured, and unstructured data",
    lessons: [
      {
        id: "l4.1",
        title: "4.1 Snowflake Data Types",
        href: "25-lesson-4-1-snowflake-data-types.html",
        concepts: [
          "NUMBER defaults to NUMBER(38, 0); INTEGER names always map to NUMBER(38, 0)",
          "Precision does not affect storage; scale does",
          "VARCHAR default is 16,777,216; STRING and TEXT are VARCHAR synonyms",
          "BINARY defaults to 8,388,608 bytes, with an official maximum of 64 MB",
          "DATE stores no time; TIMESTAMP_NTZ, TIMESTAMP_LTZ, and TIMESTAMP_TZ are distinct",
        ],
      },
      {
        id: "l4.2",
        title: "4.2 Semi-structured Data",
        href: "27-lesson-4-2-semi-structured-data.html",
        concepts: [
          "VARIANT, OBJECT, and ARRAY hold semi-structured data; VARIANT supports up to 128 MB uncompressed",
          "Semi-structured ARRAY elements are VARIANT and are not a fixed size",
          "Colon path syntax and GET_PATH are equivalent for a regular path",
          "FLATTEN RECURSIVE defaults to FALSE",
          "Official guidance still includes flattening into relational columns when that access pattern is stable",
        ],
      },
      {
        id: "l4.3",
        title: "4.3 Unstructured Data and Directory Tables",
        href: "29-lesson-4-3-unstructured-data-and-directory-tables.html",
        concepts: [
          "Directory tables list files on a stage; auto refresh is billed as Snowpipe, manual REFRESH as cloud services",
          "Scoped, file, and pre-signed URLs provide access to unstructured files",
          "GET_PRESIGNED_URL defaults to 3,600 seconds and can return a URL even if the file is missing",
          "Client-side encrypted internal-stage files are unreadable through these URL types; encryption type cannot be changed later",
          "Querying a directory table needs READ on an internal stage, or READ or USAGE on an external stage",
        ],
      },
      {
        id: "l4.4",
        title: "4.4 External Tables and Iceberg Tables",
        href: "31-lesson-4-4-external-tables-and-iceberg-tables.html",
        concepts: [
          "External tables are read-only; the partition add method is fixed at CREATE time",
          "USER_SPECIFIED partitions cannot be auto-refreshed",
          "Automatic external-table refresh overhead appears as Snowpipe charges",
          "Snowflake Iceberg tables use Parquet; an external volume is an account-level object, not a storage integration",
          "TABLE_FORMAT = DELTA external tables are still supported but officially slated for deprecation; prefer Iceberg",
        ],
      },
    ],
  },
  {
    id: "m5",
    title: "Module 5 — Performance",
    caption: "Monitor and optimize performance",
    lessons: [
      {
        id: "l5.1",
        title: "5.1 Query Profile and Query History",
        href: "33-lesson-5-1-query-profile-and-query-history.html",
        concepts: [
          "Use Query Profile to inspect pruning, spilling, and exploding joins",
          "GET_QUERY_OPERATOR_STATS covers completed queries from the past 14 days and needs OPERATE or MONITOR on the warehouse",
          "A QUERY_HISTORY function range outside the last 7 days returns an error, not an empty set",
          "percentage_scanned_from_cache is the warehouse local disk cache, not the 24-hour result cache",
          "Do not use ACCOUNT_USAGE.QUERY_HISTORY to benchmark hybrid table performance",
        ],
      },
      {
        id: "l5.2",
        title: "5.2 Caching, Pruning, and Clustering",
        href: "35-lesson-5-2-caching-pruning-and-clustering.html",
        concepts: [
          "Persisted results last 24 hours, reset on reuse, and can extend to a 31-day maximum",
          "Result reuse needs an exact syntax match; RANDOM, UUID_STRING, RANDSTR, external functions, hybrid tables, and changed data block it",
          "Pruning can occur without an explicit clustering key; a predicate with a subquery does not prune",
          "Clustering depth is average micro-partition overlap, not a Boolean clustered flag",
          "USE_CACHED_RESULT disables result reuse for tests; clustering keys have credit costs",
        ],
      },
      {
        id: "l5.3",
        title: "5.3 Search Optimization, QAS, and Materialized Views",
        href: "37-lesson-5-3-search-optimization-qas-and-materialized-views.html",
        concepts: [
          "Search optimization, Query Acceleration Service, and materialized views all require Enterprise Edition or higher",
          "Search optimization uses a background search access path; queries wait until it is fully built",
          "QAS is enabled on a warehouse; default QUERY_ACCELERATION_MAX_SCALE_FACTOR is 8, and 0 means no upper bound",
          "Materialized views are automatically maintained, query only a single table, and do not support joins, DML, or Time Travel",
          "The optimizer can rewrite a base-table query to use a materialized view without you naming it",
        ],
      },
      {
        id: "l5.4",
        title: "5.4 Performance Troubleshooting",
        href: "39-lesson-5-4-performance-troubleshooting.html",
        concepts: [
          "Diagnose first: spilling, overload queuing, provisioning delay, transaction locks, and poor pruning have different remedies",
          "Remote spilling is worse than local spilling; official remedies are a larger warehouse or smaller batches",
          "High running load or queuing: scale out; low load but a slow query: scale up",
          "The Economy scaling policy can increase queuing because it prefers fully loaded clusters",
          "Load less than 1 for substantial periods may mean the warehouse is oversized",
        ],
      },
    ],
  },
  {
    id: "m6",
    title: "Module 6 — Collaboration and protection",
    caption: "Enable data collaboration and protection",
    lessons: [
      {
        id: "l6.1",
        title: "6.1 Time Travel, Fail-safe, Cloning, and UNDROP",
        href: "41-lesson-6-1-time-travel-fail-safe-cloning-and-undrop.html",
        concepts: [
          "Time Travel actions are SELECT, CREATE ... CLONE, and UNDROP, only within the retention window",
          "Standard Edition is 0 or 1 day; Enterprise permanent objects can be 0–90 days; temporary and transient stay 0 or 1 day",
          "AT | BEFORE takes TIMESTAMP, OFFSET, or STATEMENT; a point outside retention returns an error",
          "Zero-copy clones share storage until the data is modified",
          "UNDROP restores in place; a name conflict is an error, and you cannot undrop a hybrid table",
          "Fail-safe is a fixed 7-day window after Time Travel, for Snowflake Support only, and is not queryable",
        ],
      },
      {
        id: "l6.2",
        title: "6.2 Network Policies and Authentication",
        href: "43-lesson-6-2-network-policies-and-authentication.html",
        concepts: [
          "Evaluation order: network, then authentication, then password, then session",
          "A network policy does nothing until it is activated; precedence is security integration, then user, then account",
          "The blocked list wins; an allowed list of one type blocks other identifiers of that same type",
          "In federated SSO, Snowflake is the service provider; the IdP authenticates the user",
          "Key-pair authentication needs at least a 2048-bit RSA key; rotate with RSA_PUBLIC_KEY and RSA_PUBLIC_KEY_2",
          "SCIM provisions users and groups and does not automatically enable SSO; SSO users are not required to enroll in Snowflake MFA by default",
        ],
      },
      {
        id: "l6.3",
        title: "6.3 Encryption, Masking, Row Access, and Tagging",
        href: "45-lesson-6-3-encryption-masking-row-access-and-tagging.html",
        concepts: [
          "Customer data is encrypted by default at rest and in transit",
          "Tri-Secret Secure is Business Critical or higher: a Snowflake key plus a customer-managed key; if the CMK is revoked, Snowflake cannot decrypt",
          "Dynamic masking is query-time protection and does not rewrite stored data",
          "Masking and row access policies require Enterprise Edition or higher; row access is evaluated first, then masking",
          "The same column cannot appear in both policy signatures; a row access policy does not block INSERT",
          "Tag-based masking and tag propagation require Enterprise Edition; a directly assigned masking policy wins",
        ],
      },
      {
        id: "l6.4",
        title: "6.4 Secure Data Sharing, Listings, and Replication",
        href: "47-lesson-6-4-secure-data-sharing-listings-and-replication.html",
        concepts: [
          "Secure Data Sharing does not copy data; consumers pay compute, not storage, and shared objects are read-only",
          "A consumer can create only one database per share; direct shares are same-region only",
          "Cross-region or cross-cloud sharing uses a listing with auto-fulfillment, or replication",
          "Reader accounts are created, owned, and paid for by the provider",
          "Database and share replication, and replication groups, are available on all editions; failover groups require Business Critical or higher",
          "A failover secondary is read-only until promoted; you cannot replicate a database created from a share",
        ],
      },
    ],
  },
  {
    id: "m7",
    title: "Module 7 — Connectivity and add-on topics",
    caption: "Establish Snowflake connectivity",
    lessons: [
      {
        id: "l7.1",
        title: "7.1 Drivers, Connectors, and Client Tools",
        href: "49-lesson-7-1-drivers-connectors-and-client-tools.html",
        concepts: [
          "Snowsight is the official web interface; the public sign-in URL is https://app.snowflake.com",
          "Snowflake CLI is the preferred command-line client; SnowSQL is legacy and supported in 1.5.x through 16 April 2028",
          "Official drivers include Go, JDBC, .NET, Node.js, ODBC, PHP PDO, and the Python connector, and they use TLS",
          "Drivers are for applications you write; connectors integrate third-party applications and databases",
        ],
      },
      {
        id: "l7.2",
        title: "7.2 Private Connectivity, Account Identifiers, and Connection URLs",
        href: "51-lesson-7-2-private-connectivity-account-identifiers-and-connection-urls.html",
        concepts: [
          "Preferred identifier: orgname-account_name (hyphen) in URLs and clients; orgname.account_name (period) in SQL",
          "The account locator still works but is discouraged for new work",
          "Private URLs insert privatelink before snowflakecomputing.com",
          "AWS PrivateLink, Azure Private Link, and Google Cloud Private Service Connect require Business Critical or higher",
          "PrivateLink is inbound to Snowflake, not outbound UDF egress; DNS must resolve private hostnames",
          "SYSTEM$ALLOWLIST is the public list; SYSTEM$ALLOWLIST_PRIVATELINK is the private list",
        ],
      },
      {
        id: "l7.3",
        title: "7.3 Partner Connect, Snowpark, and Developer Connectivity",
        href: "53-lesson-7-3-partner-connect-snowpark-and-developer-connectivity.html",
        concepts: [
          "Snowpark processes data in Snowflake and officially supports Java, Python, and Scala",
          "Snowpark DataFrames are lazy until an action such as collect or show runs",
          "The SQL API is a REST API at /api/v2/statements/; official authentication is OAuth or key-pair",
          "Integrated SaaS / Partner Connect trials create PC_ objects; the trial warehouse still consumes credits",
          "In Notebooks, SQL and Snowpark still run on a warehouse, even with Container Runtime; Streamlit apps are RBAC-secured objects",
        ],
      },
      {
        id: "l7.4",
        title: "7.4 Connectivity Review and Cross-Module Exam Traps",
        href: "55-lesson-7-4-connectivity-review-and-cross-module-exam-traps.html",
        concepts: [
          "Official COF-C03 domain weights: D1 31%, D2 20%, D3 18%, D4 21%, D5 10%",
          "The exam is 100 questions in 115 minutes, with a scaled passing score of 750/1000",
          "Multi-cluster warehouses require Enterprise Edition or higher",
          "Highest-yield traps: caches, pruning, Time Travel and Fail-safe, RBAC, sharing, and PrivateLink edition requirements",
          "Use the Final Mock Exam's per-domain breakdown to target weak areas",
        ],
      },
      {
        id: "l7.5",
        title: "7.5 (Add-on) Cortex AI, Data Clean Rooms, and Git Integration",
        href: "57-lesson-7-5-cortex-ai-data-clean-rooms-and-git-integration.html",
        concepts: [
          "Cortex runs AI against data inside Snowflake; prefer AI_COMPLETE and AI_SENTIMENT (legacy COMPLETE is deprecated by the end of 2026)",
          "Cortex Analyst answers natural-language questions on structured data; Cortex Search is hybrid search, including for RAG",
          "A clean room is not a share; data providers require Enterprise Edition, while owners and analysis runners can use Standard",
          "Git setup: secret, git_https_api API integration, CREATE GIT REPOSITORY, then ALTER GIT REPOSITORY ... FETCH",
          "USE SECONDARY ROLES ALL does not change the primary role that owns newly created objects",
          "Also at Core level: Trust Center, data classification, lineage, Snowflake ML, and Native Apps",
        ],
      },
    ],
  },
];

const ALL_TREE_IDS = [
  "root",
  ...COURSE_TREE.flatMap((mod) => [mod.id, ...mod.lessons.map((lesson) => lesson.id)]),
];

function CourseMindMap() {
  const theme = useGrokTheme();
  const [open, setOpen] = useState<Record<string, boolean>>({ root: true });

  function isOpen(id: string) {
    return Boolean(open[id]);
  }

  function toggle(id: string) {
    setOpen((current) => ({ ...current, [id]: !current[id] }));
  }

  function expandAll() {
    setOpen(Object.fromEntries(ALL_TREE_IDS.map((id) => [id, true])));
  }

  function collapseAll() {
    setOpen({ root: true });
  }

  const rowStyle = {
    display: "flex",
    alignItems: "baseline",
    gap: 8,
    width: "100%",
    boxSizing: "border-box" as const,
    textAlign: "left" as const,
    background: "transparent",
    border: "none",
    padding: "6px 8px",
    margin: 0,
    cursor: "pointer",
    borderRadius: theme.radius.md,
    color: theme.text.primary,
    fontFamily: theme.font.family,
  };

  const branchStyle = {
    marginLeft: 12,
    paddingLeft: 12,
    borderLeft: `1px solid ${theme.border.subtle}`,
  };

  return (
    <Section
      heading="Course mind map"
      caption="Exam-critical facts from lessons 1.1–7.5. Expand a branch to study it; each lesson title links to its Page. Progress checklists and scores below are unchanged."
      actions={
        <>
          <Button label="Expand all" onClick={expandAll} />
          <Button label="Collapse all" onClick={collapseAll} />
        </>
      }
    >
      <Text>
        Root is SnowPro Core COF-C03, then the seven teaching modules, then
        each lesson with three to six exam-critical facts pulled from that
        lesson's official-doc tips. This is a study map, not official exam
        domain weights.
      </Text>
      <div
        style={{
          border: `1px solid ${theme.border.default}`,
          borderRadius: theme.radius.lg,
          background: theme.bg.subtle,
          padding: 8,
        }}
      >
        <button type="button" onClick={() => toggle("root")} style={rowStyle}>
          <span style={{ width: 16, color: theme.text.tertiary }}>
            {isOpen("root") ? "▾" : "▸"}
          </span>
          <span
            style={{
              fontWeight: theme.weight.semibold,
              fontSize: theme.font.heading3.fontSize,
              lineHeight: theme.font.heading3.lineHeight,
              flex: 1,
            }}
          >
            SnowPro Core COF-C03
          </span>
          <span style={{ color: theme.text.tertiary, fontSize: theme.font.caption.fontSize }}>
            7 modules · 30 lessons
          </span>
        </button>
        {isOpen("root") ? (
          <div style={branchStyle}>
            {COURSE_TREE.map((mod) => (
              <div key={mod.id}>
                <button type="button" onClick={() => toggle(mod.id)} style={rowStyle}>
                  <span style={{ width: 16, color: theme.text.tertiary }}>
                    {isOpen(mod.id) ? "▾" : "▸"}
                  </span>
                  <span style={{ fontWeight: theme.weight.semibold, flex: 1 }}>
                    {mod.title}
                  </span>
                  <span style={{ color: theme.text.tertiary, fontSize: theme.font.caption.fontSize }}>
                    {mod.lessons.length} lessons
                  </span>
                </button>
                {isOpen(mod.id) ? (
                  <div style={branchStyle}>
                    <div
                      style={{
                        padding: "0 8px 6px 24px",
                        color: theme.text.secondary,
                        fontSize: theme.font.subtext.fontSize,
                        lineHeight: theme.font.subtext.lineHeight,
                      }}
                    >
                      {mod.caption}
                    </div>
                    {mod.lessons.map((lesson) => (
                      <div key={lesson.id}>
                        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                          <button
                            type="button"
                            onClick={() => toggle(lesson.id)}
                            style={{ ...rowStyle, flex: 1 }}
                          >
                            <span style={{ width: 16, color: theme.text.tertiary }}>
                              {isOpen(lesson.id) ? "▾" : "▸"}
                            </span>
                            <span style={{ fontWeight: theme.weight.medium, flex: 1 }}>
                              {lesson.title}
                            </span>
                          </button>
                          <a
                            href={lesson.href}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              color: theme.text.accent,
                              fontFamily: theme.font.family,
                              fontSize: theme.font.subtext.fontSize,
                              lineHeight: theme.font.subtext.lineHeight,
                              textDecoration: "none",
                              whiteSpace: "nowrap",
                              paddingRight: 8,
                            }}
                          >
                            Open lesson
                          </a>
                        </div>
                        {isOpen(lesson.id) ? (
                          <div style={{ ...branchStyle, paddingTop: 4, paddingBottom: 8 }}>
                            <BulletList items={lesson.concepts} />
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </Section>
  );
}

export default function CourseHub() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Course Hub"
      summary="Progress, scores, weak spots, and links for Juewei's SnowPro Core course. Learning happens on Pages so the chat can stay short."
      width="column"
    >
      <Callout tone="info" lead="How to use this hub">
        Open a lesson or quiz from the links below, then come back here for the
        overall picture. After you finish a quiz, reply in chat with your score
        and any misses so this page can be updated. {AS_OF}
      </Callout>

      <Section heading="Study pages and official resources">
        <LinkCards
          numbered
          links={[
            {
              title: "Lesson 1.1: Snowflake Architecture",
              site: "Course page",
              href: "01-lesson-1-1-snowflake-architecture.html",
            },
            {
              title: "Lesson 1.2: Storage and Micro-partitions",
              site: "Course page",
              href: "02-lesson-1-2-storage-and-micro-partitions.html",
            },
            {
              title: "Lesson 1.3: Virtual Warehouses",
              site: "Course page",
              href: "03-lesson-1-3-virtual-warehouses.html",
            },
            {
              title: "Lesson 1.3 quiz: Virtual Warehouses",
              site: "Course page",
              href: "04-quiz-1-3-virtual-warehouses.html",
            },
            {
              title: "Lesson 1.4: Cloud Services",
              site: "Course page",
              href: "05-lesson-1-4-cloud-services.html",
            },
            {
              title: "Lesson 1.4 quiz: Cloud Services",
              site: "Course page",
              href: "06-quiz-1-4-cloud-services.html",
            },
            {
              title: "Lesson 2.1: Account and Object Hierarchy",
              site: "Course page",
              href: "07-lesson-2-1-account-and-object-hierarchy.html",
            },
            {
              title: "Lesson 2.1 quiz: Account and Object Hierarchy",
              site: "Course page",
              href: "08-quiz-2-1-account-and-object-hierarchy.html",
            },
            {
              title: "Lesson 2.2: Users, Roles, and Access Control",
              site: "Course page",
              href: "09-lesson-2-2-users-roles-and-access-control.html",
            },
            {
              title: "Lesson 2.2 quiz: Users, Roles, and Access Control",
              site: "Course page",
              href: "10-quiz-2-2-users-roles-and-access-control.html",
            },
            {
              title: "Lesson 2.3: Warehouse Configuration",
              site: "Course page",
              href: "11-lesson-2-3-warehouse-configuration.html",
            },
            {
              title: "Lesson 2.3 quiz: Warehouse Configuration",
              site: "Course page",
              href: "12-quiz-2-3-warehouse-configuration.html",
            },
            {
              title: "Lesson 2.4: Credit Usage and Cost Management",
              site: "Course page",
              href: "13-lesson-2-4-credit-usage-and-cost-management.html",
            },
            {
              title: "Lesson 2.4 quiz: Credit Usage and Cost Management",
              site: "Course page",
              href: "14-quiz-2-4-credit-usage-and-cost-management.html",
            },
            {
              title: "Lesson 3.1: Stages",
              site: "Course page",
              href: "15-lesson-3-1-stages.html",
            },
            {
              title: "Lesson 3.1 quiz: Stages",
              site: "Course page",
              href: "16-quiz-3-1-stages.html",
            },
            {
              title: "Lesson 3.2: File Formats and Bulk Loading",
              site: "Course page",
              href: "17-lesson-3-2-file-formats-and-bulk-loading.html",
            },
            {
              title: "Lesson 3.2 quiz: File Formats and Bulk Loading",
              site: "Course page",
              href: "18-quiz-3-2-file-formats-and-bulk-loading.html",
            },
            {
              title: "Lesson 3.3: Snowpipe",
              site: "Course page",
              href: "19-lesson-3-3-snowpipe.html",
            },
            {
              title: "Lesson 3.3 quiz: Snowpipe",
              site: "Course page",
              href: "20-quiz-3-3-snowpipe.html",
            },
            {
              title: "Lesson 3.4: Unloading Data",
              site: "Course page",
              href: "21-lesson-3-4-unloading-data.html",
            },
            {
              title: "Lesson 3.4 quiz: Unloading Data",
              site: "Course page",
              href: "22-quiz-3-4-unloading-data.html",
            },
            {
              title: "Lesson 3.5: Data Transformation",
              site: "Course page",
              href: "23-lesson-3-5-data-transformation.html",
            },
            {
              title: "Lesson 3.5 quiz: Data Transformation",
              site: "Course page",
              href: "24-quiz-3-5-data-transformation.html",
            },
            {
              title: "Lesson 4.1: Snowflake Data Types",
              site: "Course page",
              href: "25-lesson-4-1-snowflake-data-types.html",
            },
            {
              title: "Lesson 4.1 quiz: Snowflake Data Types",
              site: "Course page",
              href: "26-quiz-4-1-snowflake-data-types.html",
            },
            {
              title: "Lesson 4.2: Semi-structured Data",
              site: "Course page",
              href: "27-lesson-4-2-semi-structured-data.html",
            },
            {
              title: "Lesson 4.2 quiz: Semi-structured Data",
              site: "Course page",
              href: "28-quiz-4-2-semi-structured-data.html",
            },
            {
              title: "Lesson 4.3: Unstructured Data and Directory Tables",
              site: "Course page",
              href: "29-lesson-4-3-unstructured-data-and-directory-tables.html",
            },
            {
              title: "Lesson 4.3 quiz: Unstructured Data and Directory Tables",
              site: "Course page",
              href: "30-quiz-4-3-unstructured-data-and-directory-tables.html",
            },
            {
              title: "Lesson 4.4: External Tables and Iceberg Tables",
              site: "Course page",
              href: "31-lesson-4-4-external-tables-and-iceberg-tables.html",
            },
            {
              title: "Lesson 4.4 quiz: External Tables and Iceberg Tables",
              site: "Course page",
              href: "32-quiz-4-4-external-tables-and-iceberg-tables.html",
            },
            {
              title: "Lesson 5.1: Query Profile and Query History",
              site: "Course page",
              href: "33-lesson-5-1-query-profile-and-query-history.html",
            },
            {
              title: "Lesson 5.1 quiz: Query Profile and Query History",
              site: "Course page",
              href: "34-quiz-5-1-query-profile-and-query-history.html",
            },
            {
              title: "Lesson 5.2: Caching, Pruning, and Clustering",
              site: "Course page",
              href: "35-lesson-5-2-caching-pruning-and-clustering.html",
            },
            {
              title: "Lesson 5.2 quiz: Caching, Pruning, and Clustering",
              site: "Course page",
              href: "36-quiz-5-2-caching-pruning-and-clustering.html",
            },
            {
              title: "Lesson 5.3: Search Optimization, QAS, and Materialized Views",
              site: "Course page",
              href: "37-lesson-5-3-search-optimization-qas-and-materialized-views.html",
            },
            {
              title: "Lesson 5.3 quiz: Search Optimization, QAS, and Materialized Views",
              site: "Course page",
              href: "38-quiz-5-3-search-optimization-qas-and-materialized-views.html",
            },
            {
              title: "Lesson 5.4: Performance Troubleshooting",
              site: "Course page",
              href: "39-lesson-5-4-performance-troubleshooting.html",
            },
            {
              title: "Lesson 5.4 quiz: Performance Troubleshooting",
              site: "Course page",
              href: "40-quiz-5-4-performance-troubleshooting.html",
            },
            {
              title: "Lesson 6.1: Time Travel, Fail-safe, Cloning, and UNDROP",
              site: "Course page",
              href: "41-lesson-6-1-time-travel-fail-safe-cloning-and-undrop.html",
            },
            {
              title: "Lesson 6.1 quiz: Time Travel, Fail-safe, Cloning, and UNDROP",
              site: "Course page",
              href: "42-quiz-6-1-time-travel-fail-safe-cloning-and-undrop.html",
            },
            {
              title: "Lesson 6.2: Network Policies and Authentication",
              site: "Course page",
              href: "43-lesson-6-2-network-policies-and-authentication.html",
            },
            {
              title: "Lesson 6.2 quiz: Network Policies and Authentication",
              site: "Course page",
              href: "44-quiz-6-2-network-policies-and-authentication.html",
            },
            {
              title: "Lesson 6.3: Encryption, Masking, Row Access, and Tagging",
              site: "Course page",
              href: "45-lesson-6-3-encryption-masking-row-access-and-tagging.html",
            },
            {
              title: "Lesson 6.3 quiz: Encryption, Masking, Row Access, and Tagging",
              site: "Course page",
              href: "46-quiz-6-3-encryption-masking-row-access-and-tagging.html",
            },
            {
              title: "Lesson 6.4: Secure Data Sharing, Listings, and Replication",
              site: "Course page",
              href: "47-lesson-6-4-secure-data-sharing-listings-and-replication.html",
            },
            {
              title: "Lesson 6.4 quiz: Secure Data Sharing, Listings, and Replication",
              site: "Course page",
              href: "48-quiz-6-4-secure-data-sharing-listings-and-replication.html",
            },
            {
              title: "Lesson 7.1: Drivers, Connectors, and Client Tools",
              site: "Course page",
              href: "49-lesson-7-1-drivers-connectors-and-client-tools.html",
            },
            {
              title: "Lesson 7.1 quiz: Drivers, Connectors, and Client Tools",
              site: "Course page",
              href: "50-quiz-7-1-drivers-connectors-and-client-tools.html",
            },
            {
              title: "Lesson 7.2: Private Connectivity, Account Identifiers, and Connection URLs",
              site: "Course page",
              href: "51-lesson-7-2-private-connectivity-account-identifiers-and-connection-urls.html",
            },
            {
              title: "Lesson 7.2 quiz: Private Connectivity, Account Identifiers, and Connection URLs",
              site: "Course page",
              href: "52-quiz-7-2-private-connectivity-account-identifiers-and-connection-urls.html",
            },
            {
              title: "Lesson 7.3: Partner Connect, Snowpark, and Developer Connectivity",
              site: "Course page",
              href: "53-lesson-7-3-partner-connect-snowpark-and-developer-connectivity.html",
            },
            {
              title: "Lesson 7.3 quiz: Partner Connect, Snowpark, and Developer Connectivity",
              site: "Course page",
              href: "54-quiz-7-3-partner-connect-snowpark-and-developer-connectivity.html",
            },
            {
              title: "Lesson 7.4: Connectivity Review and Cross-Module Exam Traps",
              site: "Course page",
              href: "55-lesson-7-4-connectivity-review-and-cross-module-exam-traps.html",
            },
            {
              title: "Lesson 7.4 quiz: Connectivity Review and Cross-Module Exam Traps",
              site: "Course page",
              href: "56-quiz-7-4-connectivity-review-and-cross-module-exam-traps.html",
            },
            {
              title: "Lesson 7.5 (Add-on): Cortex AI, Data Clean Rooms, and Git Integration",
              site: "Course page",
              href: "57-lesson-7-5-cortex-ai-data-clean-rooms-and-git-integration.html",
            },
            {
              title: "Lesson 7.5 quiz: Cortex AI, Data Clean Rooms, and Git Integration",
              site: "Course page",
              href: "58-quiz-7-5-cortex-ai-data-clean-rooms-and-git-integration.html",
            },
            {
              title: "Final Mock Exam",
              site: "Course page",
              href: "99-mock-exam.html",
            },
            {
              title: "SnowPro Core Certification (COF-C03)",
              site: "learn.snowflake.com",
              href: "https://learn.snowflake.com/en/certifications/snowpro-core-c03/",
            },
            {
              title: "Snowflake key concepts and architecture",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/intro-key-concepts",
            },
            {
              title: "Overview of warehouses",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/warehouses-overview",
            },
            {
              title: "Warehouse considerations",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/warehouses-considerations",
            },
            {
              title: "Multi-cluster warehouses",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/warehouses-multicluster",
            },
            {
              title: "Using persisted query results",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/querying-persisted-results",
            },
            {
              title: "Optimizing the warehouse cache",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-cache",
            },
            {
              title: "Working with resource monitors",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/resource-monitors",
            },
            {
              title: "Understanding compute cost",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cost-understanding-compute",
            },
            {
              title: "QUERY_HISTORY view",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/account-usage/query_history",
            },
          ]}
        />
      </Section>

      <CourseMindMap />

      <Divider />

      <Section heading="Overall progress" caption={AS_OF}>
        <Metrics
          metrics={[
            {
              value: "7 of 7",
              label: "Modules with lessons",
              detail: "All seven teaching modules are published, plus the Final Mock Exam",
            },
            {
              value: "2 of 4",
              label: "Module 1 lessons complete",
              detail: "1.3 quiz still pending",
              tone: "warning",
            },
            {
              value: "1.4",
              label: "Next lesson",
              detail: "Cloud Services",
            },
          ]}
        />
        <Text>
          Teaching modules follow Snowflake's seven published COF-C03 capability
          areas. They are a study map, not official exam domain weights.
        </Text>
        <Checklist
          items={[
            {
              text: "Use the Snowflake AI Data Cloud architecture",
              done: false,
              meta: "Module 1 · in progress",
            },
            {
              text: "Manage Snowflake accounts and virtual warehouses",
              done: false,
              meta: "Module 2 · lessons 2.1–2.4 available",
            },
            {
              text: "Perform data loading, unloading, and transformation",
              done: false,
              meta: "Module 3 · lessons 3.1–3.5 available",
            },
            {
              text: "Use structured, semi-structured, and unstructured data",
              done: false,
              meta: "Module 4 · lessons 4.1–4.4 available",
            },
            {
              text: "Monitor and optimize performance",
              done: false,
              meta: "Module 5 · lessons 5.1–5.4 available",
            },
            {
              text: "Enable data collaboration and protection",
              done: false,
              meta: "Module 6 · lessons 6.1–6.4 available",
            },
            {
              text: "Establish Snowflake connectivity",
              done: false,
              meta: "Module 7 · lessons 7.1–7.5 available",
            },
          ]}
        />
      </Section>

      <Section heading="Module 1 lessons" caption={AS_OF}>
        <Checklist
          items={[
            {
              text: "Lesson 1.1 — Snowflake Architecture",
              done: true,
              meta: "Complete · 5-question quiz taken, score not recorded",
            },
            {
              text: "Lesson 1.2 — Storage and micro-partitions",
              done: true,
              meta: "Complete · practice 8/10, advanced 9/10",
            },
            {
              text: "Lesson 1.3 — Virtual warehouses",
              done: false,
              meta: "Taught through labs · quiz not yet taken",
            },
            {
              text: "Lesson 1.4 — Cloud Services",
              done: false,
              meta: "Available · quiz not yet taken",
            },
          ]}
        />
      </Section>

      <Section heading="Module 2 lessons" caption={AS_OF}>
        <Checklist
          items={[
            {
              text: "Lesson 2.1 — Account and object hierarchy",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 2.2 — Users, roles, and access control",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 2.3 — Warehouse configuration",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 2.4 — Credit usage and cost management",
              done: false,
              meta: "Available · quiz not yet taken",
            },
          ]}
        />
      </Section>

      <Section heading="Module 3 lessons" caption={AS_OF}>
        <Checklist
          items={[
            {
              text: "Lesson 3.1 — Stages",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 3.2 — File formats and bulk loading",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 3.3 — Snowpipe",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 3.4 — Unloading data",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 3.5 — Data transformation",
              done: false,
              meta: "Available · quiz not yet taken",
            },
          ]}
        />
      </Section>

      <Section heading="Module 4 lessons" caption={AS_OF}>
        <Checklist
          items={[
            {
              text: "Lesson 4.1 — Snowflake data types",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 4.2 — Semi-structured data",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 4.3 — Unstructured data and directory tables",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 4.4 — External tables and Iceberg tables",
              done: false,
              meta: "Available · quiz not yet taken",
            },
          ]}
        />
      </Section>

      <Section heading="Module 5 lessons" caption={AS_OF}>
        <Checklist
          items={[
            {
              text: "Lesson 5.1 — Query Profile and Query History",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 5.2 — Caching, pruning, and clustering",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 5.3 — Search optimization, QAS, and materialized views",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 5.4 — Performance troubleshooting",
              done: false,
              meta: "Available · quiz not yet taken",
            },
          ]}
        />
      </Section>

      <Section heading="Module 6 lessons" caption={AS_OF}>
        <Checklist
          items={[
            {
              text: "Lesson 6.1 — Time Travel, Fail-safe, cloning, and UNDROP",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 6.2 — Network policies and authentication",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 6.3 — Encryption, masking, row access policies, and tagging",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 6.4 — Secure Data Sharing, listings, Marketplace, and replication",
              done: false,
              meta: "Available · quiz not yet taken",
            },
          ]}
        />
      </Section>

      <Section heading="Module 7 lessons" caption={AS_OF}>
        <Checklist
          items={[
            {
              text: "Lesson 7.1 — Drivers, connectors, and client tools",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 7.2 — Private connectivity, account identifiers, and connection URLs",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 7.3 — Partner Connect, Snowpark, and developer connectivity",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 7.4 — Connectivity review and cross-module exam traps",
              done: false,
              meta: "Available · quiz not yet taken",
            },
            {
              text: "Lesson 7.5 (Add-on) — Cortex AI, Data Clean Rooms, and Git integration",
              done: false,
              meta: "Available · quiz not yet taken",
            },
          ]}
        />
      </Section>

      <Section heading="Scores" caption={AS_OF}>
        <Table
          columns={["Assessment", "Score", "Status"]}
          align={["start", "start", "start"]}
          rows={[
            [
              "Lesson 1.1 quiz",
              "Not recorded",
              { text: "Taken", tone: "warning" },
            ],
            [
              "Lesson 1.2 practice exam",
              "8 / 10",
              { text: "Complete", tone: "success" },
            ],
            [
              "Lesson 1.2 advanced exam",
              "9 / 10",
              { text: "Complete", tone: "success" },
            ],
            [
              "Lesson 1.3 virtual warehouses quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 1.4 cloud services quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 2.1 object hierarchy quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 2.2 access control quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 2.3 warehouse configuration quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 2.4 cost management quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 3.1 stages quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 3.2 file formats and COPY INTO quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 3.3 Snowpipe quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 3.4 unloading quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 3.5 data transformation quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 4.1 data types quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 4.2 semi-structured data quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 4.3 unstructured data quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 4.4 external and Iceberg tables quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 5.1 Query Profile and Query History quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 5.2 caching, pruning, and clustering quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 5.3 search optimization, QAS, and materialized views quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 5.4 performance troubleshooting quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 6.1 Time Travel, Fail-safe, cloning, and UNDROP quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 6.2 network policies and authentication quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 6.3 encryption, masking, row access, and tagging quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 6.4 Secure Data Sharing, listings, and replication quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 7.1 drivers, connectors, and client tools quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 7.2 private connectivity and account identifiers quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 7.3 Partner Connect, Snowpark, and developer connectivity quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 7.4 connectivity review and exam traps quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Lesson 7.5 Cortex AI, Data Clean Rooms, and Git integration quiz",
              "—",
              { text: "Pending", tone: "warning" },
            ],
            [
              "Final Mock Exam (100 questions)",
              "—",
              { text: "Pending", tone: "warning" },
            ],
          ]}
        />
      </Section>

      <Section heading="Weak spots to revisit">
        <Rows
          rows={[
            {
              title: "Interpreting clustering depth",
              detail:
                "Missed on the Lesson 1.2 practice exam. Review how clustering depth describes average overlap of micro-partitions, not a simple yes-or-no clustered flag. Lesson 5.2 reviews this.",
              meta: "Lesson 1.2 · reviewed in 5.2",
              status: { label: "Revisit", tone: "warning" },
            },
            {
              title: "Partition pruning without an explicit clustering key",
              detail:
                "Missed on the Lesson 1.2 practice exam. Natural insertion order and metadata can still enable pruning; an explicit clustering key is not required for pruning to occur. Lesson 5.2 reviews this.",
              meta: "Lesson 1.2 · reviewed in 5.2",
              status: { label: "Revisit", tone: "warning" },
            },
          ]}
        />
      </Section>

      <Section heading="Upcoming">
        <Text>
          Recommended path: take the Lesson 1.3 quiz, then Lesson 1.4 Cloud
          Services, which completes Module 1. All seven teaching modules are now
          published, including the Lesson 7.5 official-guide add-on, and the Final
          Mock Exam is available. The course materials are complete; most quizzes,
          including the mock exam, have not been taken yet.
        </Text>
        <Rows
          rows={[
            {
              lead: "Next",
              title: "Lesson 1.4 — Cloud Services",
              detail:
                "Metadata, query compilation, authentication, metadata-only operations, result cache ownership, and the daily 10% cloud services billing adjustment.",
              status: { label: "Up next", tone: "warning" },
            },
            {
              title: "Lesson 2.1 — Account and object hierarchy",
              detail:
                "Organization, account, database, schema, fully qualified names, and SHOW versus Information Schema.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 2.2 — Users, roles, and access control",
              detail:
                "DAC and RBAC, system and custom roles, privilege inheritance, managed access schemas, and future grants.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 2.3 — Warehouse configuration",
              detail:
                "Warehouse privileges, statement timeouts, Standard versus Snowpark-optimized types, and resource monitors in operational depth.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 2.4 — Credit usage and cost management",
              detail:
                "Official total cost is compute plus storage plus data transfer, plus the views and controls used to manage it.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 3.1 — Stages",
              detail:
                "Internal and external stages, PUT and GET, table-stage limits, and stage privileges.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 3.2 — File formats and bulk loading",
              detail:
                "Named file formats, COPY INTO options, validation mode, load metadata, and load history.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 3.3 — Snowpipe",
              detail:
                "Continuous file loading with pipes, auto-ingest versus the REST API, serverless billing, and load metadata.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 3.4 — Unloading data",
              detail:
                "COPY INTO a location, unload file formats, file-size and overwrite options, GET, and data-transfer cost.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 3.5 — Data transformation",
              detail:
                "COPY transformations versus SQL DML, CTAS, MERGE, table streams, and tasks.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 4.1 — Snowflake data types",
              detail:
                "NUMBER and INTEGER synonyms, FLOAT versus DECFLOAT, VARCHAR and BINARY defaults, and the three TIMESTAMP variations.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 4.2 — Semi-structured data",
              detail:
                "VARIANT, OBJECT, and ARRAY, path syntax, CAST, FLATTEN, and official guidance on when to flatten into relational columns.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 4.3 — Unstructured data and directory tables",
              detail:
                "Directory tables, metadata refresh, and scoped, file, and pre-signed URLs.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 4.4 — External tables and Iceberg tables",
              detail:
                "Read-only external tables, partitions and refresh, and Core-relevant Iceberg catalog and storage options.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 5.1 — Query Profile and Query History",
              detail:
                "Snowsight Query History, the Query Profile, GET_QUERY_OPERATOR_STATS, pruning, spilling, and official history windows.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 5.2 — Caching, pruning, and clustering",
              detail:
                "Persisted query results, the warehouse table-data cache, pruning without a clustering key, and clustering depth.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 5.3 — Search optimization, QAS, and materialized views",
              detail:
                "Enterprise Edition options that complement clustering: search access paths, warehouse query acceleration, and automatically maintained materialized views.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 5.4 — Performance troubleshooting",
              detail:
                "Diagnose spilling, queuing, and warehouse load, then choose scale-up versus scale-out.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 6.1 — Time Travel, Fail-safe, cloning, and UNDROP",
              detail:
                "Retention by edition and table type, AT and BEFORE, zero-copy clones, restoring dropped objects, and the 7-day Fail-safe window.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 6.2 — Network policies and authentication",
              detail:
                "Network policies and rules, MFA, federated SSO, key-pair authentication, and SCIM, without repeating Lesson 2.2 RBAC.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 6.3 — Encryption, masking, row access policies, and tagging",
              detail:
                "Default encryption and Tri-Secret Secure, dynamic masking, row access policies, and object tags including tag-based masking.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 6.4 — Secure Data Sharing, listings, Marketplace, and replication",
              detail:
                "Direct shares, reader accounts, listings and Marketplace, auto-fulfillment, and replication versus failover groups.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 7.1 — Drivers, connectors, and client tools",
              detail:
                "Snowsight, Snowflake CLI versus legacy SnowSQL, official drivers, and connectors for third-party systems.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 7.2 — Private connectivity, account identifiers, and connection URLs",
              detail:
                "Preferred account identifiers, public and privatelink URLs, and inbound AWS PrivateLink, Azure Private Link, and Google Cloud Private Service Connect.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 7.3 — Partner Connect, Snowpark, and developer connectivity",
              detail:
                "Integrated SaaS trials, Snowpark, the SQL API, Notebooks, and Streamlit in Snowflake at Core level.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 7.4 — Connectivity review and cross-module exam traps",
              detail:
                "A Module 7 recap plus official-doc traps from architecture, security, loading, performance, sharing, and connectivity.",
              status: { label: "Available" },
            },
            {
              title: "Lesson 7.5 (Add-on) — Cortex AI, Data Clean Rooms, and Git integration",
              detail:
                "Conceptual Core-level coverage of official-guide items: Cortex AI Functions, Analyst, and Search; clean rooms versus shares; Git API integrations; plus secondary roles, Trust Center, classification, lineage, Snowflake ML, and Native Apps.",
              status: { label: "Available" },
            },
            {
              title: "Final Mock Exam",
              detail:
                "100 questions weighted to the official COF-C03 domain percentages, with an optional 115-minute timer and per-domain scoring.",
              status: { label: "Available" },
            },
          ]}
        />
      </Section>


    </Page>
  );
}
