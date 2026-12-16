import {
  Page,
  Section,
  Text,
  Callout,
  Button,
  Select,
  Toggle,
  Status,
  Metrics,
  LinkCards,
  Floating,
  useEffect,
  useMemo,
  useState,
} from "grok/canvas";

const HUB =
  "00-hub.html";
const LESSON_74 =
  "55-lesson-7-4-connectivity-review-and-cross-module-exam-traps.html";
const QUIZ_74 =
  "56-quiz-7-4-connectivity-review-and-cross-module-exam-traps.html";
const LESSON_75 =
  "57-lesson-7-5-cortex-ai-data-clean-rooms-and-git-integration.html";
const QUIZ_75 =
  "58-quiz-7-5-cortex-ai-data-clean-rooms-and-git-integration.html";

const EXAM_MS = 115 * 60 * 1000;

type Kind = "single" | "multi" | "tf";
type Option = { value: string; label: string };
type Question = {
  id: string;
  domain: "D1" | "D2" | "D3" | "D4" | "D5";
  kind: Kind;
  prompt: string;
  options: Option[];
  correct: string[];
  choose?: number;
  explanation: string;
  doc: string;
};

const DOMAINS = [
  { id: "D1" as const, label: "Snowflake AI Data Cloud Features and Architecture", weight: "31%", count: 31 },
  { id: "D2" as const, label: "Account Management and Data Governance", weight: "20%", count: 20 },
  { id: "D3" as const, label: "Data Loading, Unloading, and Connectivity", weight: "18%", count: 18 },
  { id: "D4" as const, label: "Performance Optimization, Querying, and Transformation", weight: "21%", count: 21 },
  { id: "D5" as const, label: "Data Collaboration", weight: "10%", count: 10 },
];

const QUESTIONS: Question[] = [
  { id: "q1", domain: "D1", kind: "single", prompt: "Official documentation describes Snowflake's architecture as which three independent layers?", options: [{ value: "A", label: "On-premises storage, a Spark cluster, and a VPN gateway" }, { value: "B", label: "Fail-safe, a reader account, and a listing" }, { value: "C", label: "Database storage, compute (virtual warehouses), and cloud services" }, { value: "D", label: "Only a single combined storage-and-compute node" }], correct: ["C"], explanation: "Official key-concepts documentation describes Snowflake as a hybrid of traditional shared-disk and shared-nothing architectures with three independently scalable layers: database storage, compute (virtual warehouses), and cloud services.", doc: "https://docs.snowflake.com/en/user-guide/intro-key-concepts" },
  { id: "q2", domain: "D1", kind: "tf", prompt: "True or false: Official documentation states that virtual warehouses store the canonical copy of table data.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["false"], explanation: "Table data is stored in the storage layer. Virtual warehouses are compute clusters that run queries and DML. They do not hold the durable copy of the table.", doc: "https://docs.snowflake.com/en/user-guide/intro-key-concepts" },
  { id: "q3", domain: "D1", kind: "single", prompt: "When a virtual warehouse starts or resumes, official billing documentation states that compute is billed:", options: [{ value: "A", label: "With a 60-second minimum, then per second" }, { value: "B", label: "Only in one-hour increments" }, { value: "C", label: "Only after Fail-safe begins" }, { value: "D", label: "Never, because warehouses are included in storage charges" }], correct: ["A"], explanation: "Official compute-cost documentation states that warehouse credit usage is billed with a 60-second minimum each time the warehouse starts or resumes, then per second after that.", doc: "https://docs.snowflake.com/en/user-guide/cost-understanding-compute" },
  { id: "q4", domain: "D1", kind: "multi", choose: 2, prompt: "Which two official edition statements are correct?", options: [{ value: "A", label: "Multi-cluster warehouses are available on Standard Edition" }, { value: "B", label: "Multi-cluster warehouses require Enterprise Edition or higher" }, { value: "C", label: "Time Travel retention can be set up to 90 days on Standard Edition only" }, { value: "D", label: "Enterprise Edition or higher can set DATA_RETENTION_TIME_IN_DAYS up to 90" }], correct: ["B", "D"], explanation: "Official editions and Time Travel documentation place multi-cluster warehouses on Enterprise Edition or higher, default Time Travel at 1 day on Standard Edition, and a maximum 90-day Time Travel retention on Enterprise Edition or higher.", doc: "https://docs.snowflake.com/en/user-guide/intro-editions" },
  { id: "q5", domain: "D1", kind: "single", prompt: "Persisted query results (the result cache) are official documentation's term for:", options: [{ value: "A", label: "A 7-day Fail-safe copy of every query" }, { value: "B", label: "The warehouse local-disk cache of table micro-partitions" }, { value: "C", label: "A reader-account catalog" }, { value: "D", label: "Query results that cloud services can reuse for 24 hours if the underlying data has not changed" }], correct: ["D"], explanation: "Official persisted-results documentation describes a 24-hour result cache. It is a cloud services feature, not the warehouse's local table-data cache, and it is not Fail-safe.", doc: "https://docs.snowflake.com/en/user-guide/querying-persisted-results" },
  { id: "q6", domain: "D1", kind: "tf", prompt: "True or false: Official documentation stores the 24-hour result cache on the warehouse's local disks, so suspending the warehouse immediately deletes persisted query results for the account.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["false"], explanation: "Persisted query results are a cloud services feature and survive warehouse suspend. The warehouse cache of table data on local disk is what is lost when the warehouse is suspended.", doc: "https://docs.snowflake.com/en/user-guide/querying-persisted-results" },
  { id: "q7", domain: "D1", kind: "single", prompt: "How are micro-partitions created for a standard Snowflake table?", options: [{ value: "A", label: "They are created automatically as data is loaded or inserted" }, { value: "B", label: "You must define every micro-partition by hand before the first INSERT" }, { value: "C", label: "They exist only after you enable Fail-safe" }, { value: "D", label: "They are created only if you also create a reader account" }], correct: ["A"], explanation: "Official storage documentation states that Snowflake automatically divides tables into micro-partitions. You do not create them manually. An explicit clustering key is optional and is not required for micro-partitions to exist.", doc: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions" },
  { id: "q8", domain: "D1", kind: "multi", choose: 2, prompt: "Which two official statements about zero-copy cloning are correct?", options: [{ value: "A", label: "A clone is a full physical rewrite of every micro-partition at the moment you run CREATE ... CLONE" }, { value: "B", label: "Cloning is zero-copy at creation; storage charges grow as the clone and the source diverge" }, { value: "C", label: "Clones can be used for development, testing, and backup-style copies without immediately duplicating storage" }, { value: "D", label: "Cloning is available only inside Fail-safe and never during Time Travel" }], correct: ["B", "C"], explanation: "Official cloning documentation describes zero-copy clones that initially point at the same micro-partitions. Additional storage accrues as the objects change independently. Common uses include development, testing, and backup-style copies.", doc: "https://docs.snowflake.com/en/user-guide/object-clone" },
  { id: "q9", domain: "D1", kind: "single", prompt: "Which official statement about Fail-safe is correct?", options: [{ value: "A", label: "Fail-safe is a user-queryable 90-day window that starts at INSERT time" }, { value: "B", label: "UNDROP restores objects from Fail-safe after Time Travel has expired" }, { value: "C", label: "You can SELECT from Fail-safe with AT (OFFSET => -7)" }, { value: "D", label: "Fail-safe is a fixed 7-day period after Time Travel ends, and Snowflake support historically performs recovery; you cannot query Fail-safe yourself" }], correct: ["D"], explanation: "Official continuous data protection documentation places Fail-safe after Time Travel, for a fixed 7 days, and states that it is not user-queryable. UNDROP works only within Time Travel.", doc: "https://docs.snowflake.com/en/user-guide/data-availability" },
  { id: "q10", domain: "D1", kind: "tf", prompt: "True or false: Official documentation gives Standard Edition a default Time Travel retention of 1 day.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["true"], explanation: "Standard Edition Time Travel defaults to 1 day. Enterprise Edition and higher can increase DATA_RETENTION_TIME_IN_DAYS up to 90.", doc: "https://docs.snowflake.com/en/user-guide/data-availability" },
  { id: "q11", domain: "D1", kind: "single", prompt: "Official documentation states that temporary tables:", options: [{ value: "A", label: "Have a 7-day Fail-safe period and persist across sessions" }, { value: "B", label: "Exist only for the session and have no Fail-safe" }, { value: "C", label: "Are the only table type that can be shared" }, { value: "D", label: "Require Business Critical Edition" }], correct: ["B"], explanation: "Temporary tables are session-scoped. Official documentation states that temporary and transient tables have no Fail-safe. Permanent tables are the type that include Fail-safe after Time Travel.", doc: "https://docs.snowflake.com/en/user-guide/tables-temp-transient" },
  { id: "q12", domain: "D1", kind: "multi", choose: 2, prompt: "Which two official statements about Time Travel recovery are correct?", options: [{ value: "A", label: "UNDROP can restore an object after Fail-safe has started" }, { value: "B", label: "UNDROP is limited to the object's Time Travel retention window" }, { value: "C", label: "Transient tables have the same 7-day Fail-safe period as permanent tables" }, { value: "D", label: "Transient tables have no Fail-safe" }], correct: ["B", "D"], explanation: "UNDROP works only while Time Travel still retains the object. Transient and temporary tables have no Fail-safe.", doc: "https://docs.snowflake.com/en/sql-reference/sql/undrop" },
  { id: "q13", domain: "D1", kind: "single", prompt: "Query compilation, authentication, and metadata management are official responsibilities of:", options: [{ value: "A", label: "The storage layer only" }, { value: "B", label: "A suspended warehouse's local cache" }, { value: "C", label: "The cloud services layer" }, { value: "D", label: "Fail-safe" }], correct: ["C"], explanation: "Official architecture documentation assigns authentication, metadata management, query parsing and optimization, and access control to the cloud services layer.", doc: "https://docs.snowflake.com/en/user-guide/intro-key-concepts" },
  { id: "q14", domain: "D1", kind: "tf", prompt: "True or false: Official documentation lets any ACCOUNTADMIN run SELECT statements directly against Fail-safe storage.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["false"], explanation: "Fail-safe is not user-queryable. Recovery from Fail-safe is a Snowflake-assisted process after Time Travel has ended.", doc: "https://docs.snowflake.com/en/user-guide/data-availability" },
  { id: "q15", domain: "D1", kind: "single", prompt: "To sign in to Snowsight over the public internet, official documentation tells you to go to:", options: [{ value: "A", label: "https://snowsql.local" }, { value: "B", label: "https://app.snowflake.com, then provide an account identifier or account URL" }, { value: "C", label: "A Fail-safe endpoint only" }, { value: "D", label: "https://privatelink.snowflakecomputing.com with no account identifier" }], correct: ["B"], explanation: "Official sign-in documentation uses https://app.snowflake.com and then an account identifier or account URL. Private connectivity is an alternative path, not the public sign-in host.", doc: "https://docs.snowflake.com/en/user-guide/connecting" },
  { id: "q16", domain: "D1", kind: "multi", choose: 2, prompt: "Which two official statements about Snowpark are correct?", options: [{ value: "A", label: "Snowpark libraries are currently provided for Java, Python, and Scala" }, { value: "B", label: "Snowpark requires you to move table data to a separate cluster outside Snowflake before any transformation" }, { value: "C", label: "Official documentation requires a separate Spark cluster for every Snowpark job" }, { value: "D", label: "Snowpark lets you process data in Snowflake without moving the data to the system where the application code runs" }], correct: ["A", "D"], explanation: "Official Snowpark documentation lists Java, Python, and Scala, and states that computations run in Snowflake without requiring a separate external cluster or moving the data to the client system first.", doc: "https://docs.snowflake.com/en/developer-guide/snowpark" },
  { id: "q17", domain: "D1", kind: "single", prompt: "Official Notebooks documentation states that for both Warehouse Runtime and Container Runtime:", options: [{ value: "A", label: "SQL and Snowpark queries are always executed on a warehouse" }, { value: "B", label: "SQL can run only if you disable the warehouse" }, { value: "C", label: "Notebooks support Markdown cells and nothing else" }, { value: "D", label: "Ownership is never required to edit a notebook" }], correct: ["A"], explanation: "Official documentation says that for both runtimes, SQL and Snowpark queries always execute on the warehouse. Notebooks support Python, SQL, and Markdown, and ownership is required to access and edit notebooks.", doc: "https://docs.snowflake.com/en/user-guide/ui-snowsight/notebooks" },
  { id: "q18", domain: "D1", kind: "tf", prompt: "True or false: Official documentation states that compute and storage in Snowflake can scale independently.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["true"], explanation: "Independent scaling of storage and compute is a central official architecture fact. You can change warehouse size without rewriting stored table data.", doc: "https://docs.snowflake.com/en/user-guide/intro-key-concepts" },
  { id: "q19", domain: "D1", kind: "single", prompt: "If AUTO_SUSPEND is set to 60 seconds and a warehouse is idle, official documentation says the warehouse:", options: [{ value: "A", label: "Never suspends, because 60 seconds is an invalid value" }, { value: "B", label: "Can automatically suspend after the idle period, and can automatically resume when a query is submitted if AUTO_RESUME is enabled" }, { value: "C", label: "Deletes the database after 60 seconds" }, { value: "D", label: "Moves the table into Fail-safe" }], correct: ["B"], explanation: "Official warehouse documentation describes auto-suspend after an idle period and auto-resume when a query arrives, if those settings are enabled. That does not remove the 60-second billing minimum when the warehouse starts or resumes.", doc: "https://docs.snowflake.com/en/user-guide/warehouses-considerations" },
  { id: "q20", domain: "D1", kind: "multi", choose: 2, prompt: "Which two official table-type statements are correct?", options: [{ value: "A", label: "Permanent tables have Time Travel and Fail-safe" }, { value: "B", label: "Temporary tables persist in Fail-safe for 7 days after the session ends" }, { value: "C", label: "Transient tables have no Fail-safe" }, { value: "D", label: "Every temporary table is automatically replicated to a secondary region" }], correct: ["A", "C"], explanation: "Permanent tables include Time Travel and Fail-safe. Transient tables can have Time Travel (with limits) but no Fail-safe. Temporary tables are session-scoped and have no Fail-safe.", doc: "https://docs.snowflake.com/en/user-guide/tables-temp-transient" },
  { id: "q21", domain: "D1", kind: "single", prompt: "Official documentation states that data in Snowflake is encrypted:", options: [{ value: "A", label: "Only if you buy a third-party appliance" }, { value: "B", label: "Only in Fail-safe" }, { value: "C", label: "By default, at rest and in transit" }, { value: "D", label: "Never at rest on Standard Edition" }], correct: ["C"], explanation: "Official security documentation states that Snowflake encrypts data at rest and in transit by default. Tri-Secret Secure is an additional Business Critical (or higher) customer-managed-key option, not the default requirement for basic encryption.", doc: "https://docs.snowflake.com/en/user-guide/security-encryption" },
  { id: "q22", domain: "D1", kind: "tf", prompt: "True or false: Official documentation lists Virtual Private Snowflake (VPS) as a Standard Edition feature that is enabled on every trial account.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["false"], explanation: "Virtual Private Snowflake is the dedicated, single-tenant edition at the top of the official edition family, not a Standard Edition default.", doc: "https://docs.snowflake.com/en/user-guide/intro-editions" },
  { id: "q23", domain: "D1", kind: "single", prompt: "CURRENT_REGION and SHOW REGIONS help you identify:", options: [{ value: "A", label: "The Fail-safe window of a reader account" }, { value: "B", label: "The clustering depth of every table" }, { value: "C", label: "Only the SnowSQL version" }, { value: "D", label: "The Snowflake region, and from SHOW REGIONS the corresponding cloud and cloud-region names for the account" }], correct: ["D"], explanation: "Official account-identifier and PrivateLink documentation use CURRENT_REGION and SHOW REGIONS to map a Snowflake region to the cloud provider's region name, which matters for connectivity and account locator formats.", doc: "https://docs.snowflake.com/en/sql-reference/sql/show-regions" },
  { id: "q24", domain: "D1", kind: "multi", choose: 2, prompt: "Which two official statements about database replication are correct?", options: [{ value: "A", label: "A secondary replica is read-only until it is promoted" }, { value: "B", label: "You can replicate a database that was created from a share" }, { value: "C", label: "Failover groups and failover of many account objects require Business Critical or higher" }, { value: "D", label: "Failover groups are included on every Standard Edition account" }], correct: ["A", "C"], explanation: "Official account-replication documentation states that secondaries are read-only until promoted, that databases created from shares cannot be replicated, that database and share replication and replication groups are available on all editions, and that failover groups require Business Critical or higher.", doc: "https://docs.snowflake.com/en/user-guide/account-replication-intro" },
  { id: "q25", domain: "D1", kind: "single", prompt: "The preferred account identifier in a client configuration file is official documentation's:", options: [{ value: "A", label: "orgname-account_name" }, { value: "B", label: "account name only, because organization names are never used" }, { value: "C", label: "The Fail-safe locator" }, { value: "D", label: "orgname.account_name, because official documentation uses a period in every client configuration file" }], correct: ["A"], explanation: "Official documentation prefers orgname-account_name (hyphen) for URLs and clients. Use a period (orgname.account_name) in SQL and for data-sharing identifiers. The locator is supported but discouraged for new work.", doc: "https://docs.snowflake.com/en/user-guide/admin-account-identifier" },
  { id: "q26", domain: "D1", kind: "tf", prompt: "True or false: Official documentation states that database and share replication, and replication groups, are available on all editions.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["true"], explanation: "That is official. Failover groups and failover of other account objects are the capabilities that require Business Critical or higher.", doc: "https://docs.snowflake.com/en/user-guide/account-replication-intro" },
  { id: "q27", domain: "D1", kind: "single", prompt: "Streamlit in Snowflake, at the official Core conceptual level, is:", options: [{ value: "A", label: "A way to build Streamlit apps where Snowflake manages compute and storage, and access is controlled with RBAC on a Snowflake object" }, { value: "B", label: "A replacement for Fail-safe" }, { value: "C", label: "An external Spark cluster required for every query" }, { value: "D", label: "A network policy type" }], correct: ["A"], explanation: "Official Streamlit in Snowflake documentation states that Snowflake manages underlying compute and storage, stores source and environment configuration in a Snowflake object, and uses RBAC to manage access.", doc: "https://docs.snowflake.com/en/developer-guide/streamlit/about-streamlit" },
  { id: "q28", domain: "D1", kind: "multi", choose: 2, prompt: "Which two official statements about the object hierarchy are correct?", options: [{ value: "A", label: "An organization can contain multiple accounts" }, { value: "B", label: "Tables, views, and stages exist in a schema, which exists in a database" }, { value: "C", label: "A table cannot belong to a schema" }, { value: "D", label: "Warehouses are stored inside each micro-partition" }], correct: ["A", "B"], explanation: "Official object-hierarchy documentation places accounts under an organization, and databases, schemas, and schema-level objects such as tables, views, and stages in that order. Warehouses are account-level compute, not storage inside micro-partitions.", doc: "https://docs.snowflake.com/en/user-guide/admin-account-identifier" },
  { id: "q29", domain: "D1", kind: "single", prompt: "Larger warehouse sizes officially consume:", options: [{ value: "A", label: "No additional credits, because size is only a label" }, { value: "B", label: "Storage credits instead of compute credits" }, { value: "C", label: "Fewer credits than a smaller warehouse for the same runtime" }, { value: "D", label: "More credits per unit of time than a smaller warehouse, while also providing more compute resources" }], correct: ["D"], explanation: "Official warehouse and cost documentation ties warehouse size to credit consumption and available compute. Scaling up costs more per second (after the 60-second minimum) and provides more resources for a query.", doc: "https://docs.snowflake.com/en/user-guide/warehouses-overview" },
  { id: "q30", domain: "D1", kind: "tf", prompt: "True or false: Official documentation states that cloud services compute is always free, with no billing adjustment of any kind.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["false"], explanation: "Official cost documentation describes cloud services usage and a daily adjustment that can make cloud services charges $0 when they stay at or below 10% of the day's warehouse compute (the official 10% adjustment). Cloud services are not described as universally free in all cases.", doc: "https://docs.snowflake.com/en/user-guide/cost-understanding-compute" },
  { id: "q31", domain: "D1", kind: "single", prompt: "AT and BEFORE clauses are official Time Travel syntax used to:", options: [{ value: "A", label: "Query or clone historical data within the Time Travel retention window" }, { value: "B", label: "Query Fail-safe after Time Travel expires" }, { value: "C", label: "Disable encryption" }, { value: "D", label: "Create a reader account" }], correct: ["A"], explanation: "Official Time Travel syntax uses AT and BEFORE with a timestamp, statement ID, or offset to query or clone historical data still inside the retention window.", doc: "https://docs.snowflake.com/en/user-guide/data-time-travel" },
  { id: "q32", domain: "D2", kind: "single", prompt: "In Snowflake's official access-control model, privileges are granted to:", options: [{ value: "A", label: "Roles, and roles are granted to users or other roles" }, { value: "B", label: "Micro-partitions only" }, { value: "C", label: "Fail-safe only" }, { value: "D", label: "The result cache only" }], correct: ["A"], explanation: "Official access-control documentation describes RBAC: privileges go to roles, and roles are granted to users or to other roles. That is the standard pattern, together with discretionary control on objects.", doc: "https://docs.snowflake.com/en/user-guide/security-access-control-overview" },
  { id: "q33", domain: "D2", kind: "tf", prompt: "True or false: Official documentation lists ACCOUNTADMIN, SECURITYADMIN, SYSADMIN, USERADMIN, and PUBLIC among the system-defined roles.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["true"], explanation: "Those are official system-defined roles. ORGADMIN is an additional organization-level role in official documentation, but the five listed roles are the core account roles taught throughout the course.", doc: "https://docs.snowflake.com/en/user-guide/security-access-control-overview" },
  { id: "q34", domain: "D2", kind: "single", prompt: "A newly created network policy officially has:", options: [{ value: "A", label: "An immediate account-wide effect as soon as CREATE NETWORK POLICY succeeds" }, { value: "B", label: "No effect until it is activated on the account, a user, or a security integration" }, { value: "C", label: "The ability to disable encryption" }, { value: "D", label: "Automatic PrivateLink authorization" }], correct: ["B"], explanation: "Official network-policy documentation states that a policy does not take effect until it is activated on the account, a user, or a security integration. Precedence is security integration, then user, then account.", doc: "https://docs.snowflake.com/en/user-guide/network-policies" },
  { id: "q35", domain: "D2", kind: "multi", choose: 2, prompt: "Which two official network-policy statements are correct?", options: [{ value: "A", label: "An allow list entry always overrides a blocked list entry for the same IP" }, { value: "B", label: "The blocked list always wins over the allow list" }, { value: "C", label: "A user-level policy is ignored if an account policy exists" }, { value: "D", label: "Activation precedence is security integration, then user, then account" }], correct: ["B", "D"], explanation: "Official documentation is explicit: blocked lists win, and the more specific activation (security integration, then user, then account) takes precedence.", doc: "https://docs.snowflake.com/en/user-guide/network-policies" },
  { id: "q36", domain: "D2", kind: "single", prompt: "By default, official documentation says users who authenticate with federated SSO are:", options: [{ value: "A", label: "Required to use Snowflake MFA, with no policy needed" }, { value: "B", label: "Unable to sign in unless they also use a reader account" }, { value: "C", label: "Not required to use Snowflake MFA unless an authentication policy requires enrollment and enforcement on external authentication" }, { value: "D", label: "Exempt from all network policies" }], correct: ["C"], explanation: "Official MFA documentation states that, by default, SSO users are not required to use Snowflake MFA because the identity provider is trusted, unless an authentication policy sets MFA enrollment to required and enforces MFA on external authentication.", doc: "https://docs.snowflake.com/en/user-guide/security-mfa" },
  { id: "q37", domain: "D2", kind: "tf", prompt: "True or false: Official documentation states that creating a SCIM security integration automatically enables federated SSO.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["false"], explanation: "SCIM provisions users and groups. Federated SSO uses a separate SAML 2 or OIDC security integration, with Snowflake as the service provider.", doc: "https://docs.snowflake.com/en/user-guide/scim" },
  { id: "q38", domain: "D2", kind: "single", prompt: "Official key-pair authentication documentation requires at least:", options: [{ value: "A", label: "A 512-bit DSA key with no rotation option" }, { value: "B", label: "A 2048-bit RSA key, with rotation through RSA_PUBLIC_KEY and RSA_PUBLIC_KEY_2" }, { value: "C", label: "A password stored in a share" }, { value: "D", label: "Fail-safe enrollment" }], correct: ["B"], explanation: "Official key-pair documentation specifies a minimum 2048-bit RSA key. The public key is assigned on the user, and RSA_PUBLIC_KEY_2 supports rotation.", doc: "https://docs.snowflake.com/en/user-guide/key-pair-auth" },
  { id: "q39", domain: "D2", kind: "multi", choose: 2, prompt: "Which two official statements about dynamic masking and row access policies are correct?", options: [{ value: "A", label: "They are Enterprise Edition or higher features and are evaluated at query time" }, { value: "B", label: "Applying either policy immediately rewrites stored table values on disk" }, { value: "C", label: "Row access is evaluated first, then masking" }, { value: "D", label: "The same column must appear in both a row access policy signature and a masking policy signature" }], correct: ["A", "C"], explanation: "Official documentation places column-level security and row access policies on Enterprise Edition or higher, evaluates them at query time without rewriting stored data, evaluates row access first, and forbids using the same column in both policy signatures.", doc: "https://docs.snowflake.com/en/user-guide/security-row-intro" },
  { id: "q40", domain: "D2", kind: "single", prompt: "If a column has both a direct masking policy and a tag-based masking policy, official documentation says:", options: [{ value: "A", label: "The tag-based policy always wins" }, { value: "B", label: "Snowflake rejects the query" }, { value: "C", label: "Direct column masking wins over tag-based masking" }, { value: "D", label: "Both rewrite the stored data twice" }], correct: ["C"], explanation: "Official tag-based masking documentation states that a masking policy assigned directly to a column takes precedence over a tag-based masking policy.", doc: "https://docs.snowflake.com/en/user-guide/tag-based-masking-policies" },
  { id: "q41", domain: "D2", kind: "tf", prompt: "True or false: Official documentation states that a row access policy prevents INSERT, and also prevents UPDATE and DELETE on rows the policy makes visible.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["false"], explanation: "Official row-access documentation states that a row access policy does not prevent INSERT, and it does not prevent UPDATE or DELETE on visible rows.", doc: "https://docs.snowflake.com/en/user-guide/security-row-intro" },
  { id: "q42", domain: "D2", kind: "single", prompt: "Tri-Secret Secure officially requires Business Critical or higher and:", options: [{ value: "A", label: "Combines a Snowflake-managed key with a customer-managed key; if the CMK is revoked, Snowflake cannot decrypt the data" }, { value: "B", label: "Disables all encryption" }, { value: "C", label: "Is the default on Standard Edition" }, { value: "D", label: "Is another name for the result cache" }], correct: ["A"], explanation: "Official encryption documentation describes Tri-Secret Secure as a composite master key that includes a customer-managed key. Revoking that CMK means Snowflake cannot decrypt the data.", doc: "https://docs.snowflake.com/en/user-guide/security-encryption-tss" },
  { id: "q43", domain: "D2", kind: "multi", choose: 2, prompt: "Which two official cost-management statements are correct?", options: [{ value: "A", label: "Official total cost is compute only; storage and data transfer are never billed" }, { value: "B", label: "Official total cost is compute plus storage plus data transfer" }, { value: "C", label: "Resource monitors can only watch storage bytes, not warehouse credits" }, { value: "D", label: "Resource monitors can track credit usage and trigger actions such as notify or suspend" }], correct: ["B", "D"], explanation: "Official cost documentation defines total cost as compute, storage, and data transfer. Resource monitors track credit usage and can notify or suspend when thresholds are reached.", doc: "https://docs.snowflake.com/en/user-guide/cost-understanding-overall" },
  { id: "q44", domain: "D2", kind: "single", prompt: "In SQL, and when a provider asks for a data-sharing account identifier, official documentation uses:", options: [{ value: "A", label: "orgname.account_name, with a period" }, { value: "B", label: "orgname-account_name only, and a period is never valid" }, { value: "C", label: "The warehouse name" }, { value: "D", label: "The Fail-safe ID" }], correct: ["A"], explanation: "Official account-identifier documentation uses a period between organization and account name in SQL and for data-sharing identifiers, and a hyphen in URLs and client configurations.", doc: "https://docs.snowflake.com/en/user-guide/admin-account-identifier" },
  { id: "q45", domain: "D2", kind: "tf", prompt: "True or false: Official documentation states that inbound private connectivity to the Snowflake service requires Business Critical or higher.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["true"], explanation: "The official inbound private-connectivity topic, and the AWS PrivateLink, Azure Private Link, and Google Cloud Private Service Connect topics, all require Business Critical or higher.", doc: "https://docs.snowflake.com/en/user-guide/private-connectivity-inbound" },
  { id: "q46", domain: "D2", kind: "single", prompt: "The official private-connectivity form of a preferred account URL is:", options: [{ value: "A", label: "https://orgname-account_name.snowflakecomputing.com, with no additional hostname segment" }, { value: "B", label: "https://orgname-account_name.privatelink.snowflakecomputing.com" }, { value: "C", label: "https://privatelink.snowflakecomputing.com/orgname" }, { value: "D", label: "https://orgname-account_name.snowflakecomputing.com.privatelink" }], correct: ["B"], explanation: "Official connecting documentation requires the string privatelink in the account hostname: https://orgname-account_name.privatelink.snowflakecomputing.com. DNS must resolve that hostname to a private IP.", doc: "https://docs.snowflake.com/en/user-guide/organizations-connect" },
  { id: "q47", domain: "D2", kind: "multi", choose: 2, prompt: "Which two official tagging statements are correct?", options: [{ value: "A", label: "A tag set on a table can be inherited by its columns" }, { value: "B", label: "Tag-based masking is available on every Standard Edition account" }, { value: "C", label: "An object can have an unlimited number of tags" }, { value: "D", label: "Tag-based masking and tag propagation require Enterprise Edition or higher" }], correct: ["A", "D"], explanation: "Official tagging documentation describes inheritance, including table-to-column inheritance, a maximum of 50 tags per object, and that tag-based masking and tag propagation require Enterprise Edition or higher. Creating and setting tags is available on all accounts.", doc: "https://docs.snowflake.com/en/user-guide/object-tagging" },
  { id: "q48", domain: "D2", kind: "single", prompt: "Authorizing AWS PrivateLink, Azure Private Link, or Google Cloud Private Service Connect officially:", options: [{ value: "A", label: "Automatically blocks all public-internet access, with no network policy required" }, { value: "B", label: "Upgrades the account to Standard Edition" }, { value: "C", label: "Does not by itself block public access; official documentation recommends optionally activating a network policy after you test private connectivity" }, { value: "D", label: "Deletes all users" }], correct: ["C"], explanation: "Official PrivateLink documentation recommends optionally blocking public access with a network policy after testing. Authorization alone does not close the public URL.", doc: "https://docs.snowflake.com/en/user-guide/admin-security-privatelink" },
  { id: "q49", domain: "D2", kind: "tf", prompt: "True or false: Official documentation treats SYSTEM$ALLOWLIST and SYSTEM$ALLOWLIST_PRIVATELINK as identical synonyms that always return the same public hostnames.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["false"], explanation: "SYSTEM$ALLOWLIST is the public-connectivity hostname and port list. SYSTEM$ALLOWLIST_PRIVATELINK is the corresponding list for private connectivity.", doc: "https://docs.snowflake.com/en/user-guide/hostname-allowlist" },
  { id: "q50", domain: "D2", kind: "single", prompt: "If an account name contains underscores and you are configuring Okta SSO, official documentation tells you to:", options: [{ value: "A", label: "Use the hyphenated account-name form Snowflake already accepts; do not rename the account just to remove underscores" }, { value: "B", label: "Leave the underscores, because Okta accepts underscores in account URLs" }, { value: "C", label: "Disable SSO" }, { value: "D", label: "Convert the organization name into a locator" }], correct: ["A"], explanation: "Official documentation states that account names can include underscores but not hyphens, and that Snowflake automatically accepts a hyphen-substituted form for features such as Okta SSO and SCIM that do not accept underscores.", doc: "https://docs.snowflake.com/en/user-guide/admin-account-identifier" },
  { id: "q51", domain: "D2", kind: "multi", choose: 2, prompt: "Which two official inbound private-connectivity mappings are correct?", options: [{ value: "A", label: "An AWS-hosted Snowflake account uses AWS PrivateLink" }, { value: "B", label: "An Azure-hosted Snowflake account uses Google Cloud Private Service Connect only" }, { value: "C", label: "A Google Cloud-hosted Snowflake account uses Google Cloud Private Service Connect" }, { value: "D", label: "Every account uses AWS PrivateLink regardless of the host cloud" }], correct: ["A", "C"], explanation: "Official documentation uses the private-connectivity service that matches the cloud hosting the Snowflake account: AWS PrivateLink, Azure Private Link, or Google Cloud Private Service Connect.", doc: "https://docs.snowflake.com/en/user-guide/private-connectivity-inbound" },
  { id: "q52", domain: "D3", kind: "single", prompt: "PUT and GET are official commands for moving files to and from:", options: [{ value: "A", label: "Fail-safe only" }, { value: "B", label: "Internal stages" }, { value: "C", label: "An external stage, as the only documented location for PUT" }, { value: "D", label: "A reader account catalog" }], correct: ["B"], explanation: "Official stage documentation uses PUT and GET with internal stages (named, user, or table). External stages are in cloud storage and are not the PUT/GET internal-stage path.", doc: "https://docs.snowflake.com/en/user-guide/data-load-local-file-system" },
  { id: "q53", domain: "D3", kind: "tf", prompt: "True or false: Official documentation distinguishes internal named, user, and table stages from external stages that point at cloud storage.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["true"], explanation: "That three-way internal stage model plus external stages is official. Each type has different paths, privileges, and limits.", doc: "https://docs.snowflake.com/en/user-guide/data-load-overview" },
  { id: "q54", domain: "D3", kind: "single", prompt: "Bulk loading from staged files into a table is officially performed with:", options: [{ value: "A", label: "UNDROP FILE" }, { value: "B", label: "ALTER WAREHOUSE RESUME only" }, { value: "C", label: "SYSTEM$REMOVE_ETL_INTEGRATION" }, { value: "D", label: "COPY INTO <table>" }], correct: ["D"], explanation: "Official loading documentation uses COPY INTO <table> for bulk loading from a stage. Snowpipe is the continuous ingestion path, not the classic bulk-load command.", doc: "https://docs.snowflake.com/en/sql-reference/sql/copy-into-table" },
  { id: "q55", domain: "D3", kind: "multi", choose: 2, prompt: "Which two official Snowpipe statements are correct?", options: [{ value: "A", label: "Snowpipe is designed for continuous file ingestion" }, { value: "B", label: "Snowpipe can be triggered by auto-ingest notifications or by a REST API" }, { value: "C", label: "Snowpipe is only a manual COPY INTO you run once a year" }, { value: "D", label: "Snowpipe requires you to keep a dedicated 6XL warehouse running 24 hours a day" }], correct: ["A", "B"], explanation: "Official Snowpipe documentation describes continuous loading, auto-ingest or REST API, and serverless compute rather than a warehouse you size and leave running for the pipe itself.", doc: "https://docs.snowflake.com/en/user-guide/data-load-snowpipe-intro" },
  { id: "q56", domain: "D3", kind: "single", prompt: "VALIDATION_MODE in an official COPY INTO statement is used to:", options: [{ value: "A", label: "Disable encryption" }, { value: "B", label: "Promote a secondary account" }, { value: "C", label: "Validate files and return errors without loading the data" }, { value: "D", label: "Create a share" }], correct: ["C"], explanation: "Official COPY options include VALIDATION_MODE to check files without loading them, and ON_ERROR to control behavior when a load hits bad records.", doc: "https://docs.snowflake.com/en/sql-reference/sql/copy-into-table" },
  { id: "q57", domain: "D3", kind: "tf", prompt: "True or false: Official documentation bills Snowpipe as a serverless feature rather than as a virtual warehouse you size for the pipe itself.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["true"], explanation: "Snowpipe compute is serverless. You still pay official Snowpipe charges, but you do not keep a user-managed warehouse running just to operate the pipe.", doc: "https://docs.snowflake.com/en/user-guide/data-load-snowpipe-billing" },
  { id: "q58", domain: "D3", kind: "single", prompt: "Unloading table data to a stage is officially performed with:", options: [{ value: "A", label: "COPY INTO <location>" }, { value: "B", label: "UNDROP STAGE" }, { value: "C", label: "CREATE READER ACCOUNT" }, { value: "D", label: "SELECT SYSTEM$AUTHORIZE_PRIVATELINK" }], correct: ["A"], explanation: "Official unloading documentation uses COPY INTO a location (internal or external stage). GET can then retrieve files from an internal stage. Data-transfer costs can apply when data leaves the region or cloud.", doc: "https://docs.snowflake.com/en/user-guide/data-unload-overview" },
  { id: "q59", domain: "D3", kind: "multi", choose: 2, prompt: "Which two official statements about file formats and loading are correct?", options: [{ value: "A", label: "Named file format objects can encapsulate CSV, JSON, Parquet, and other official format options" }, { value: "B", label: "Snowflake can load only comma-delimited text and no other file type" }, { value: "C", label: "A COPY INTO statement can also specify file format options inline" }, { value: "D", label: "File format objects can be used only for unloading, never for loading" }], correct: ["A", "C"], explanation: "Official documentation supports named file formats and inline FILE_FORMAT options for both loading and unloading, including CSV, JSON, Avro, ORC, Parquet, and XML.", doc: "https://docs.snowflake.com/en/sql-reference/sql/create-file-format" },
  { id: "q60", domain: "D3", kind: "single", prompt: "Official documentation identifies which command-line client as preferred for new installs and new work?", options: [{ value: "A", label: "JDBC, which official documentation classifies as a command-line shell" }, { value: "B", label: "SnowSQL only, because Snowflake CLI has been withdrawn" }, { value: "C", label: "The classic web console only" }, { value: "D", label: "Snowflake CLI" }], correct: ["D"], explanation: "Snowflake CLI is the preferred command-line client for new work. SnowSQL is legacy, with version 1.5.x supported through 16 April 2028.", doc: "https://docs.snowflake.com/en/developer-guide/snowflake-cli" },
  { id: "q61", domain: "D3", kind: "tf", prompt: "True or false: Official documentation states that Snowflake will only add new features and enhancements to Snowflake CLI, and that SnowSQL 1.5.x is supported through 16 April 2028.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["true"], explanation: "That wording is official on the Snowflake CLI and SnowSQL documentation pages.", doc: "https://docs.snowflake.com/en/user-guide/snowsql-start" },
  { id: "q62", domain: "D3", kind: "single", prompt: "Official driver documentation states that all Snowflake drivers:", options: [{ value: "A", label: "Do not support TLS" }, { value: "B", label: "Support TLS to secure communications between the client and Snowflake" }, { value: "C", label: "Are command-line shells rather than language libraries" }, { value: "D", label: "Can be used only from a reader account" }], correct: ["B"], explanation: "Official driver documentation lists Go, JDBC, .NET, Node.js, ODBC, PHP PDO, and the Python connector, and states that all Snowflake drivers support TLS.", doc: "https://docs.snowflake.com/en/developer-guide/drivers" },
  { id: "q63", domain: "D3", kind: "multi", choose: 2, prompt: "Which two official client-type statements are correct?", options: [{ value: "A", label: "Drivers are language libraries you use when writing an application" }, { value: "B", label: "Snowflake Connectors are the same thing as SnowSQL configuration files" }, { value: "C", label: "Snowflake Connectors integrate third-party applications and database systems with Snowflake" }, { value: "D", label: "A failover group is classified as a Python driver" }], correct: ["A", "C"], explanation: "Official connecting documentation distinguishes drivers, used to write applications, from Snowflake Connectors, which integrate third-party applications and database systems.", doc: "https://docs.snowflake.com/en/user-guide/connectors" },
  { id: "q64", domain: "D3", kind: "single", prompt: "The official Snowflake SQL API resource for submitting SQL, beginning with version 6.3, is:", options: [{ value: "A", label: "/api/v2/statements/, authenticated with OAuth or key-pair" }, { value: "B", label: "/failsafe/query" }, { value: "C", label: "A SnowSQL-only pipe on port 23" }, { value: "D", label: "/undrop" }], correct: ["A"], explanation: "Official SQL API documentation places the API at https://account_identifier.snowflakecomputing.com/api, uses /api/v2/statements/ plus status and cancel endpoints, and authenticates with OAuth or key-pair.", doc: "https://docs.snowflake.com/en/developer-guide/sql-api/about-endpoints" },
  { id: "q65", domain: "D3", kind: "tf", prompt: "True or false: Official Snowpark documentation requires a separate compute cluster outside Snowflake for all computations.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["false"], explanation: "Official Snowpark documentation states there is no requirement for a separate cluster outside Snowflake. Computations run in Snowflake, and DataFrames are evaluated lazily until an action such as collect runs.", doc: "https://docs.snowflake.com/en/developer-guide/snowpark" },
  { id: "q66", domain: "D3", kind: "single", prompt: "When you start an Integrated SaaS (Partner Connect-style) trial from a listing, official documentation says Snowflake creates:", options: [{ value: "A", label: "PC_<PROVIDER>_DB, PC_<PROVIDER>_WH, PC_<PROVIDER>_USER, and PC_<PROVIDER>_ROLE" }, { value: "B", label: "Only a failover group" }, { value: "C", label: "Only a share named FAILSAFE" }, { value: "D", label: "A second organization" }], correct: ["A"], explanation: "Official trial-SaaS documentation creates a database, warehouse (default X-Small), system user, and role with a PC_ prefix. Compute charges still apply to the warehouse. SYSTEM$REMOVE_ETL_INTEGRATION removes those objects.", doc: "https://docs.snowflake.com/en/collaboration/consumer-saas-trials" },
  { id: "q67", domain: "D3", kind: "multi", choose: 2, prompt: "Which two official statements about streams and tasks are correct?", options: [{ value: "A", label: "A table stream records change data for a table" }, { value: "B", label: "A task can schedule SQL, including a stream-based process, to run on a schedule or after a predecessor task" }, { value: "C", label: "A stream is another name for Fail-safe" }, { value: "D", label: "Tasks can only run on reader accounts and cannot use a warehouse" }], correct: ["A", "B"], explanation: "Official stream documentation captures row-level changes. Official task documentation schedules SQL statements and can be chained into trees or DAGs, including serverless or warehouse compute options.", doc: "https://docs.snowflake.com/en/user-guide/streams-intro" },
  { id: "q68", domain: "D3", kind: "single", prompt: "A COPY INTO <table> statement that includes a SELECT:", options: [{ value: "A", label: "Cannot change column order or omit columns" }, { value: "B", label: "Is the only official way to run MERGE" }, { value: "C", label: "Replaces streams and tasks for all ongoing change processing" }, { value: "D", label: "Can transform or reorder columns at load time, but is not a substitute for ongoing MERGE, stream, or task pipelines" }], correct: ["D"], explanation: "Official loading documentation allows transforming data during COPY by querying the staged files. Ongoing change processing still uses SQL DML, streams, tasks, or related pipeline features.", doc: "https://docs.snowflake.com/en/user-guide/data-load-transform" },
  { id: "q69", domain: "D3", kind: "tf", prompt: "True or false: Official documentation says the SQL API can execute standard queries and most DDL and DML statements.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["true"], explanation: "That is official. The API can submit SQL, check status, and cancel execution. A small set of statement types is unsupported, as listed in the SQL API documentation.", doc: "https://docs.snowflake.com/en/developer-guide/sql-api/index" },
  { id: "q70", domain: "D4", kind: "single", prompt: "Which official cache is lost when a warehouse is suspended?", options: [{ value: "A", label: "The 24-hour persisted query result cache in cloud services" }, { value: "B", label: "Fail-safe" }, { value: "C", label: "The warehouse's local disk cache of table data" }, { value: "D", label: "Time Travel metadata" }], correct: ["C"], explanation: "Official warehouse-cache documentation describes a local disk cache of table data on the warehouse compute nodes. That cache is dropped when the warehouse suspends. Persisted query results live in cloud services for 24 hours.", doc: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-cache" },
  { id: "q71", domain: "D4", kind: "tf", prompt: "True or false: Official documentation states that an explicit clustering key is required before Snowflake can prune micro-partitions.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["false"], explanation: "Pruning can use micro-partition metadata even when no clustering key is defined. Natural insertion order can still enable pruning. A clustering key is an optional way to improve pruning for some access patterns.", doc: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions" },
  { id: "q72", domain: "D4", kind: "single", prompt: "Clustering depth officially describes:", options: [{ value: "A", label: "The average overlap of micro-partitions, not a simple yes-or-no clustered flag" }, { value: "B", label: "The Fail-safe window" }, { value: "C", label: "The number of reader accounts" }, { value: "D", label: "The size of the result cache in days" }], correct: ["A"], explanation: "Official clustering documentation uses clustering depth as a measure of average micro-partition overlap. Lower is generally better. It is not a boolean clustered flag.", doc: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions" },
  { id: "q73", domain: "D4", kind: "multi", choose: 2, prompt: "Which two official scaling statements are correct?", options: [{ value: "A", label: "Scale up (a larger warehouse) is the first official answer to concurrency queuing" }, { value: "B", label: "Scale up gives a single query more resources" }, { value: "C", label: "Scale out (multi-cluster, Enterprise Edition or higher) adds clusters to serve concurrent queries" }, { value: "D", label: "Multi-cluster warehouses are a Standard Edition feature" }], correct: ["B", "C"], explanation: "Official warehouse documentation distinguishes scale-up for a heavier single query from scale-out for concurrency. Multi-cluster warehouses require Enterprise Edition or higher.", doc: "https://docs.snowflake.com/en/user-guide/warehouses-multicluster" },
  { id: "q74", domain: "D4", kind: "single", prompt: "Bytes spilled to local or remote storage in Query Profile officially indicate:", options: [{ value: "A", label: "That Time Travel is disabled" }, { value: "B", label: "That the result cache failed and must be dropped" }, { value: "C", label: "That the warehouse ran short of memory for the query and spilled intermediate results, so you should consider a larger warehouse or a better query shape" }, { value: "D", label: "That you must create a reader account" }], correct: ["C"], explanation: "Official Query Profile documentation treats spilling as a performance warning: the warehouse needed more memory than it had. Scaling up or reducing the query's memory demand are the usual next steps.", doc: "https://docs.snowflake.com/en/user-guide/ui-query-profile" },
  { id: "q75", domain: "D4", kind: "tf", prompt: "True or false: Official documentation places Search Optimization Service on Enterprise Edition or higher.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["true"], explanation: "Search optimization, Query Acceleration Service, and materialized views are official Enterprise Edition (or higher) performance features that complement clustering; they do not replace pruning or warehouse sizing.", doc: "https://docs.snowflake.com/en/user-guide/search-optimization-service" },
  { id: "q76", domain: "D4", kind: "single", prompt: "Query Acceleration Service officially:", options: [{ value: "A", label: "Rewrites stored micro-partitions into Fail-safe" }, { value: "B", label: "Can offload portions of eligible queries to serverless compute to accelerate them" }, { value: "C", label: "Replaces virtual warehouses entirely" }, { value: "D", label: "Is a Standard Edition stream type" }], correct: ["B"], explanation: "Official QAS documentation describes enterprise, serverless acceleration of eligible portions of a query. It works with a warehouse; it does not replace the warehouse.", doc: "https://docs.snowflake.com/en/user-guide/query-acceleration-service" },
  { id: "q77", domain: "D4", kind: "multi", choose: 2, prompt: "Which two official materialized-view statements are correct?", options: [{ value: "A", label: "Materialized views are Enterprise Edition or higher and are automatically maintained" }, { value: "B", label: "A materialized view is just a regular view with no stored results" }, { value: "C", label: "Materialized views can improve performance for a subset of query patterns at the cost of additional storage and maintenance" }, { value: "D", label: "Materialized views replace the need for any warehouse" }], correct: ["A", "C"], explanation: "Official materialized-view documentation places the feature on Enterprise Edition or higher, maintains results automatically, and describes a storage and maintenance trade-off for faster access to a subset of queries.", doc: "https://docs.snowflake.com/en/user-guide/views-materialized" },
  { id: "q78", domain: "D4", kind: "single", prompt: "To turn nested semi-structured elements into rows, official SQL uses:", options: [{ value: "A", label: "UNDROP VARIANT" }, { value: "B", label: "FAILSAFE()" }, { value: "C", label: "FLATTEN (often with LATERAL)" }, { value: "D", label: "SYSTEM$AUTHORIZE_PRIVATELINK" }], correct: ["C"], explanation: "Official semi-structured documentation uses FLATTEN, often as a lateral flattened table, to produce rows from ARRAY, OBJECT, or VARIANT data.", doc: "https://docs.snowflake.com/en/sql-reference/functions/flatten" },
  { id: "q79", domain: "D4", kind: "tf", prompt: "True or false: Official documentation states that VARIANT, OBJECT, and ARRAY are the Snowflake data types used to store semi-structured data.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["true"], explanation: "That is official. Unstructured data (files on a stage, directory tables, file URLs) is a different official topic from these semi-structured types.", doc: "https://docs.snowflake.com/en/sql-reference/data-types-semistructured" },
  { id: "q80", domain: "D4", kind: "single", prompt: "INTEGER in official Snowflake type documentation is:", options: [{ value: "A", label: "A synonym of NUMBER, with the documented INTEGER/NUMBER(38,0) behavior" }, { value: "B", label: "A 16-bit type with no relationship to NUMBER" }, { value: "C", label: "The only type allowed in a share" }, { value: "D", label: "A transient schema" }], correct: ["A"], explanation: "Official data-type documentation treats INTEGER as a synonym of NUMBER, specifically NUMBER(38,0). It is not a separate 16-bit integer storage class.", doc: "https://docs.snowflake.com/en/sql-reference/data-types-numeric" },
  { id: "q81", domain: "D4", kind: "multi", choose: 2, prompt: "Which two official cache statements are correct?", options: [{ value: "A", label: "Persisted query results can be reused for 24 hours if the underlying data has not changed" }, { value: "B", label: "The warehouse local disk cache survives warehouse suspend indefinitely" }, { value: "C", label: "The warehouse local disk cache is dropped when the warehouse is suspended" }, { value: "D", label: "The result cache is stored only in Fail-safe" }], correct: ["A", "C"], explanation: "Official documentation separates the 24-hour cloud-services result cache from the warehouse local disk cache, which is lost when the warehouse suspends.", doc: "https://docs.snowflake.com/en/user-guide/querying-persisted-results" },
  { id: "q82", domain: "D4", kind: "single", prompt: "Queries are well sized individually but are queuing behind other concurrent queries. Official documentation's first scaling direction is:", options: [{ value: "A", label: "Disable auto-resume" }, { value: "B", label: "Drop Time Travel" }, { value: "C", label: "Scale up only, because multi-cluster warehouses cannot help concurrency" }, { value: "D", label: "Scale out with a multi-cluster warehouse (Enterprise Edition or higher)" }], correct: ["D"], explanation: "Queuing from concurrency is the classic official use case for multi-cluster warehouses (scale out). Scale up is for a single query that needs more resources, including to reduce spilling.", doc: "https://docs.snowflake.com/en/user-guide/warehouses-multicluster" },
  { id: "q83", domain: "D4", kind: "tf", prompt: "True or false: Official documentation describes search optimization as a complement to clustering, not a replacement for understanding pruning and warehouse sizing.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["true"], explanation: "Search optimization builds a search access path for highly selective lookups and is an Enterprise Edition feature. Clustering, pruning, and warehouse sizing remain relevant.", doc: "https://docs.snowflake.com/en/user-guide/search-optimization-service" },
  { id: "q84", domain: "D4", kind: "single", prompt: "A directory table officially provides:", options: [{ value: "A", label: "A Fail-safe copy of every Snowflake user" }, { value: "B", label: "File-level metadata on a stage, which can be refreshed and queried, including for unstructured files" }, { value: "C", label: "A replacement for micro-partitions on permanent tables" }, { value: "D", label: "A type of network policy" }], correct: ["B"], explanation: "Official unstructured-data documentation uses directory tables to catalog files on a stage. Related official features include scoped, file, and pre-signed URLs.", doc: "https://docs.snowflake.com/en/user-guide/data-load-dirtables" },
  { id: "q85", domain: "D4", kind: "multi", choose: 2, prompt: "Which two official timestamp statements are correct?", options: [{ value: "A", label: "Snowflake provides TIMESTAMP_LTZ, TIMESTAMP_NTZ, and TIMESTAMP_TZ variations" }, { value: "B", label: "TIMESTAMP_NTZ stores a time zone offset with every value" }, { value: "C", label: "TIMESTAMP_LTZ is a timestamp associated with the local time zone of the session" }, { value: "D", label: "Snowflake documents only a single timestamp type with no NTZ, LTZ, or TZ variations" }], correct: ["A", "C"], explanation: "Official data-type documentation defines three timestamp variations. TIMESTAMP_NTZ has no time zone. TIMESTAMP_LTZ is tied to the session time zone. TIMESTAMP_TZ includes a time zone offset.", doc: "https://docs.snowflake.com/en/sql-reference/data-types-datetime" },
  { id: "q86", domain: "D4", kind: "single", prompt: "Official documentation describes external tables as:", options: [{ value: "A", label: "Writable Snowflake-managed tables with Fail-safe" }, { value: "B", label: "A synonym for temporary tables" }, { value: "C", label: "Read-only tables that query data in an external stage" }, { value: "D", label: "The only way to create a share" }], correct: ["C"], explanation: "Official external-table documentation describes read-only tables over data in external cloud storage, with partition and refresh options. They are distinct from Iceberg tables, which have their own catalog and storage options.", doc: "https://docs.snowflake.com/en/user-guide/tables-external" },
  { id: "q87", domain: "D4", kind: "tf", prompt: "True or false: Official documentation lets you query Query History and inspect a Query Profile in Snowsight to diagnose pruning, spilling, and operator costs.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["true"], explanation: "Official monitoring documentation uses Snowsight Query History, the Query Profile, and related views or functions such as GET_QUERY_OPERATOR_STATS and ACCOUNT_USAGE.QUERY_HISTORY.", doc: "https://docs.snowflake.com/en/user-guide/ui-snowsight-activity" },
  { id: "q88", domain: "D4", kind: "single", prompt: "Automatic clustering officially:", options: [{ value: "A", label: "Is a serverless service that consumes credits to maintain clustering on a table with a clustering key" }, { value: "B", label: "Is always free and never uses credits" }, { value: "C", label: "Deletes Time Travel history" }, { value: "D", label: "Can be used only on reader accounts" }], correct: ["A"], explanation: "Official automatic-clustering documentation describes a serverless service that uses credits to maintain clustering for tables that have a clustering key defined.", doc: "https://docs.snowflake.com/en/user-guide/tables-auto-reclustering" },
  { id: "q89", domain: "D4", kind: "multi", choose: 2, prompt: "Which two official semi-structured querying statements are correct?", options: [{ value: "A", label: "You can use path syntax and CAST or conversion functions to extract VARIANT values" }, { value: "B", label: "FLATTEN is never used with ARRAY or OBJECT data" }, { value: "C", label: "Official guidance includes flattening semi-structured data into relational columns when that access pattern is stable and frequent" }, { value: "D", label: "VARIANT columns cannot be queried at all" }], correct: ["A", "C"], explanation: "Official semi-structured documentation covers path syntax, conversion, FLATTEN, and the choice to flatten frequently accessed attributes into relational columns.", doc: "https://docs.snowflake.com/en/user-guide/querying-semistructured" },
  { id: "q90", domain: "D4", kind: "single", prompt: "QUALIFY in official Snowflake SQL is used to:", options: [{ value: "A", label: "Filter rows after window functions, similar to how HAVING filters after aggregates" }, { value: "B", label: "Authorize PrivateLink" }, { value: "C", label: "Create a network policy" }, { value: "D", label: "Disable the result cache permanently" }], correct: ["A"], explanation: "Official SQL documentation describes QUALIFY as a filter on the results of window functions. HAVING remains the filter on aggregate groups.", doc: "https://docs.snowflake.com/en/sql-reference/constructs/qualify" },
  { id: "q91", domain: "D5", kind: "single", prompt: "Secure Data Sharing officially:", options: [{ value: "A", label: "Copies the provider's database into the consumer's storage at share-creation time" }, { value: "B", label: "Requires the consumer to pay for a second full copy of the provider's storage" }, { value: "C", label: "Shares data through the metadata and services layer with no copy of the data; the consumer pays for the compute used to query the share" }, { value: "D", label: "Always includes write access for the consumer" }], correct: ["C"], explanation: "Official sharing documentation states that no data is copied. The consumer pays for compute used to query the share, not for a copied copy of that storage. The share is read-only to the consumer.", doc: "https://docs.snowflake.com/en/user-guide/data-sharing-intro" },
  { id: "q92", domain: "D5", kind: "tf", prompt: "True or false: Official documentation states that a direct share works automatically across regions and clouds with no listing, auto-fulfillment, or replication.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["false"], explanation: "Direct shares are same-region. Official documentation uses listings with auto-fulfillment, or replication, to deliver data across regions or clouds.", doc: "https://docs.snowflake.com/en/user-guide/data-sharing-intro" },
  { id: "q93", domain: "D5", kind: "single", prompt: "Reader accounts are officially:", options: [{ value: "A", label: "Owned and paid for by the provider, and they consume only that provider's shares" }, { value: "B", label: "Full Snowflake accounts that can load data from any provider and run arbitrary DML as a normal account would" }, { value: "C", label: "Created automatically for every Standard Edition user" }, { value: "D", label: "The only way to query a materialized view" }], correct: ["A"], explanation: "Official reader-account documentation states that the provider owns and pays for the reader account. Readers consume only that provider's data and do not support general loading and DML the way a full account does.", doc: "https://docs.snowflake.com/en/user-guide/data-sharing-reader-create" },
  { id: "q94", domain: "D5", kind: "multi", choose: 2, prompt: "Which two official share statements are correct?", options: [{ value: "A", label: "A consumer can run INSERT into a shared table" }, { value: "B", label: "A share is read-only to the consumer" }, { value: "C", label: "A single share can contain any number of databases, with no official one-database limit" }, { value: "D", label: "Official documentation describes one database per share" }], correct: ["B", "D"], explanation: "Official sharing documentation describes read-only consumer access and one database per share. Objects such as tables, secure views, and secure UDFs can be included in that database.", doc: "https://docs.snowflake.com/en/user-guide/data-sharing-intro" },
  { id: "q95", domain: "D5", kind: "single", prompt: "To offer data across regions or on Snowflake Marketplace, official documentation points to:", options: [{ value: "A", label: "A same-region direct share only, with no other official option" }, { value: "B", label: "Fail-safe transfer" }, { value: "C", label: "Dropping the provider account" }, { value: "D", label: "Listings, including auto-fulfillment or replication where official documentation requires them for cross-region or cross-cloud delivery" }], correct: ["D"], explanation: "Official listings and Marketplace documentation use listings to publish or privately offer data. Cross-region or cross-cloud delivery uses auto-fulfillment or replication, not a same-region direct share alone.", doc: "https://docs.snowflake.com/en/collaboration/collaboration-listings-about" },
  { id: "q96", domain: "D5", kind: "tf", prompt: "True or false: Official documentation states that reader accounts do not support general data loading and DML the way a full Snowflake account does.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["true"], explanation: "Reader accounts are limited consumers of a provider's shares. They are not general-purpose accounts for loading arbitrary data or running unrestricted DML.", doc: "https://docs.snowflake.com/en/user-guide/data-sharing-reader-create" },
  { id: "q97", domain: "D5", kind: "single", prompt: "Official replication documentation states that you cannot replicate:", options: [{ value: "A", label: "A local database you own, on any edition, as a replication group" }, { value: "B", label: "A database created from a share, or an inbound share" }, { value: "C", label: "Any database, even one you own, on Business Critical" }, { value: "D", label: "A replication group of databases you own on Enterprise Edition" }], correct: ["B"], explanation: "Official documentation forbids replicating databases created from shares and inbound shares. Database and share replication and replication groups are otherwise available on all editions.", doc: "https://docs.snowflake.com/en/user-guide/account-replication-intro" },
  { id: "q98", domain: "D5", kind: "multi", choose: 2, prompt: "Which two official statements about objects in a share are correct?", options: [{ value: "A", label: "Providers often expose data through secure views so consumers cannot see the underlying tables directly" }, { value: "B", label: "A consumer of a share can be granted write privileges on the provider's tables through the share" }, { value: "C", label: "Secure UDFs can be included among the objects a provider shares" }, { value: "D", label: "Sharing always physically copies those objects into the consumer account" }], correct: ["A", "C"], explanation: "Official sharing documentation includes tables, secure views, and secure UDFs among shareable objects, and emphasizes that the consumer gets read-only access without a copied database.", doc: "https://docs.snowflake.com/en/user-guide/data-sharing-secure-views" },
  { id: "q99", domain: "D5", kind: "single", prompt: "Until it is promoted, a secondary replica is officially:", options: [{ value: "A", label: "Writable by any consumer" }, { value: "B", label: "The new primary as soon as replication is enabled" }, { value: "C", label: "Read-only" }, { value: "D", label: "Stored only in Fail-safe" }], correct: ["C"], explanation: "Official replication documentation states that secondary objects are read-only until you promote them, which is a failover-group capability on Business Critical or higher for account failover.", doc: "https://docs.snowflake.com/en/user-guide/account-replication-intro" },
  { id: "q100", domain: "D5", kind: "tf", prompt: "True or false: Official documentation states that a consumer of a share is billed for a second copy of the provider's storage of that shared data.", options: [{ value: "true", label: "True" }, { value: "false", label: "False" }], correct: ["false"], explanation: "Because sharing does not copy the data, the consumer is not billed for a second copy of that provider storage. The consumer pays for the compute used to query the share.", doc: "https://docs.snowflake.com/en/user-guide/data-sharing-intro" },
];

function kindCaption(question: Question): string {
  if (question.kind === "multi") return `Choose ${question.choose ?? 2}`;
  if (question.kind === "tf") return "True or false";
  return "Choose one";
}

function formatCorrect(question: Question): string {
  return question.correct
    .map((value) => {
      const option = question.options.find((item) => item.value === value);
      if (question.kind === "tf") return option?.label ?? value;
      return option ? `${option.value}. ${option.label}` : value;
    })
    .join("; ");
}

function isCorrect(question: Question, given: string[]): boolean {
  return [...question.correct].sort().join(",") === [...given].sort().join(",");
}

function formatTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

export default function FinalMockExam() {
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [submitted, setSubmitted] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [timerEnabled, setTimerEnabled] = useState(false);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  const remaining = startAt === null ? EXAM_MS : Math.max(0, EXAM_MS - (now - startAt));
  const timerRunning = timerEnabled && startAt !== null && !submitted;

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (timerEnabled && startAt !== null && remaining <= 0 && !submitted) {
      setTimedOut(true);
      setSubmitted(true);
    }
  }, [remaining, timerEnabled, startAt, submitted]);

  const answeredCount = QUESTIONS.filter((question) => {
    const selected = answers[question.id] ?? [];
    if (question.kind === "multi") return selected.length === (question.choose ?? 2);
    return selected.length === 1;
  }).length;

  const score = useMemo(() => {
    if (!submitted) return 0;
    return QUESTIONS.filter((question) => isCorrect(question, answers[question.id] ?? [])).length;
  }, [submitted, answers]);

  const domainStats = useMemo(() => {
    if (!submitted) return [];
    return DOMAINS.map((domain) => {
      const items = QUESTIONS.filter((question) => question.domain === domain.id);
      const correct = items.filter((question) => isCorrect(question, answers[question.id] ?? [])).length;
      const missed = items
        .map((question, indexIgnored) => QUESTIONS.indexOf(question) + 1)
        .filter((number) => {
          const question = QUESTIONS[number - 1];
          return !isCorrect(question, answers[question.id] ?? []);
        });
      return { ...domain, correct, total: items.length, missed };
    });
  }, [submitted, answers]);

  function setSingle(id: string, value: string) {
    if (!submitted) setAnswers((previous) => ({ ...previous, [id]: [value] }));
  }

  function setMulti(id: string, value: string, on: boolean) {
    if (submitted) return;
    setAnswers((previous) => {
      const current = previous[id] ?? [];
      const next = on
        ? current.includes(value) ? current : [...current, value]
        : current.filter((item) => item !== value);
      return { ...previous, [id]: next };
    });
  }

  function reset() {
    setAnswers({});
    setSubmitted(false);
    setTimedOut(false);
    setTimerEnabled(false);
    setStartAt(null);
    setNow(Date.now());
  }

  const percent = Math.round((score / QUESTIONS.length) * 100);
  const scoreTone = percent >= 80 ? "success" : percent >= 70 ? "warning" : "danger";

  return (
    <Page
      title="SnowPro Core COF-C03 · Final Mock Exam"
      summary="A 100-question practice exam weighted to the official COF-C03 domain percentages, with an optional 115-minute timer, per-domain scoring, and official-doc explanations. This is not the live Snowflake exam."
      width="column"
    >
      <Callout tone="info" lead="Official exam weights used here">
        Question counts follow the official SnowPro Core Exam Study Guide (COF-C03),
        last updated 19 January 2026, as published through the SnowPro Core
        certification page: Architecture 31%, Account Management and Data Governance
        20%, Data Loading, Unloading, and Connectivity 18%, Performance Optimization,
        Querying, and Transformation 21%, and Data Collaboration 10%. The same guide
        describes a 100-question, 115-minute exam with mixed single-select and
        multi-select items and a scaled passing score of 750 on a 0 to 1000 scale. A
        scaled score is not a raw percentage, so this page reports raw totals only.
      </Callout>
      <Callout tone="warning" lead="How scoring works">
        Answers and explanations stay hidden until you press Submit. Manual submit
        requires an answer on every question. If you start the optional 115-minute
        timer and time expires, the exam is submitted automatically and unanswered
        questions count as incorrect. Press Reset to clear answers, the score, and
        the timer. After you finish, reply in this chat with your score and weak
        domains so the course hub can be updated.
      </Callout>
      {!submitted ? (
        <Section heading="Timer and progress">
          <Toggle
            label="Use the optional 115-minute timer"
            value={timerEnabled}
            disabled={startAt !== null}
            onChange={(on) => {
              setTimerEnabled(on);
              if (!on) setStartAt(null);
            }}
          />
          {timerEnabled && startAt === null ? (
            <Button
              label="Start 115-minute timer"
              variant="primary"
              onClick={() => {
                setNow(Date.now());
                setStartAt(Date.now());
              }}
            />
          ) : null}
          <Metrics
            metrics={[
              {
                value: `${answeredCount} / 100`,
                label: "Answered",
                detail: "Submit unlocks when all 100 are answered",
              },
              {
                value: timerRunning ? formatTime(remaining) : timerEnabled && startAt === null ? "115:00" : "Untimed",
                label: "Time remaining",
                tone: timerRunning && remaining <= 5 * 60 * 1000 ? "warning" : undefined,
                detail: timedOut ? "Time expired" : timerRunning ? "Timer is running" : "Optional timer",
              },
            ]}
          />
        </Section>
      ) : (
        <Section heading="Your score" caption="Results stay on this page until you press Reset.">
          {timedOut ? (
            <Callout tone="warning" lead="Time expired">
              The optional 115-minute timer ended, so the exam was submitted
              automatically. Unanswered questions were scored as incorrect.
            </Callout>
          ) : null}
          <Metrics
            metrics={[
              {
                value: `${score} / 100`,
                label: "Correct",
                tone: scoreTone,
                detail: `${percent}% raw; official passing is a scaled 750/1000, not this raw percent`,
              },
            ]}
          />
          {domainStats.map((domain) => (
            <Metrics
              key={domain.id}
              metrics={[
                {
                  value: `${domain.correct} / ${domain.total}`,
                  label: `${domain.id} · ${domain.weight}`,
                  tone: domain.correct / domain.total >= 0.8 ? "success" : domain.correct / domain.total >= 0.7 ? "warning" : "danger",
                  detail: `${domain.label}${domain.missed.length ? ` · missed ${domain.missed.join(", ")}` : " · no misses"}`,
                },
              ]}
            />
          ))}
          <Callout lead="Record this attempt">
            Reply in this chat with your raw score and any weak domains so the
            course hub can be updated.
          </Callout>
        </Section>
      )}
      {QUESTIONS.map((question, index) => {
        const selected = answers[question.id] ?? [];
        const correct = submitted && isCorrect(question, selected);
        const domain = DOMAINS.find((item) => item.id === question.domain);
        return (
          <Section
            key={question.id}
            heading={`Question ${index + 1}`}
            caption={`${question.domain} · ${domain?.weight} · ${kindCaption(question)}`}
          >
            <Text>{question.prompt}</Text>
            {question.kind === "multi"
              ? question.options.map((option) => (
                  <Toggle
                    key={option.value}
                    label={`${option.value}. ${option.label}`}
                    value={selected.includes(option.value)}
                    onChange={(on) => setMulti(question.id, option.value, on)}
                    disabled={submitted}
                  />
                ))
              : (
                <Select
                  label="Your answer"
                  placeholder="Choose an answer"
                  options={question.options.map((option) => ({
                    value: option.value,
                    label: question.kind === "tf" ? option.label : `${option.value}. ${option.label}`,
                  }))}
                  value={selected[0] ?? ""}
                  onChange={(value) => setSingle(question.id, value)}
                  disabled={submitted}
                />
              )}
            {submitted ? (
              <>
                <Status tone={correct ? "success" : "danger"}>
                  {correct ? "Correct" : "Incorrect"}
                </Status>
                <Text>{`Correct answer: ${formatCorrect(question)}`}</Text>
                <Text>{question.explanation}</Text>
                <LinkCards
                  links={[{ title: "Official documentation", site: "docs.snowflake.com", href: question.doc }]}
                />
              </>
            ) : null}
          </Section>
        );
      })}
      <Section heading="Related pages">
        <LinkCards
          links={[
            { title: "Lesson 7.5 quiz: Cortex AI, Data Clean Rooms, and Git Integration", site: "Course page", href: QUIZ_75 },
            { title: "Lesson 7.5 (Add-on): Cortex AI, Data Clean Rooms, and Git Integration", site: "Course page", href: LESSON_75 },
            { title: "Lesson 7.4 quiz: Connectivity Review and Cross-Module Exam Traps", site: "Course page", href: QUIZ_74 },
            { title: "Lesson 7.4: Connectivity Review and Cross-Module Exam Traps", site: "Course page", href: LESSON_74 },
            { title: "SnowPro Core COF-C03 · Course Hub", site: "Course page", href: HUB },
            { title: "SnowPro Core Certification (COF-C03)", site: "learn.snowflake.com", href: "https://learn.snowflake.com/en/certifications/snowpro-core-c03/" },
          ]}
        />
      </Section>
      <Floating edge="bottom" align="end" bar>
        <Button
          label="Submit"
          variant="primary"
          disabled={submitted || answeredCount < 100}
          onClick={() => setSubmitted(true)}
        />
        <Button label="Reset" onClick={reset} />
      </Floating>
    </Page>
  );
}
