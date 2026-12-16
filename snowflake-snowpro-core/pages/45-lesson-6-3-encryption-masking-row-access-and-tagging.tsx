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
const LESSON_62 =
  "43-lesson-6-2-network-policies-and-authentication.html";
const QUIZ_62 =
  "44-quiz-6-2-network-policies-and-authentication.html";
const QUIZ_63 =
  "46-quiz-6-3-encryption-masking-row-access-and-tagging.html";
const LESSON_64 =
  "47-lesson-6-4-secure-data-sharing-listings-and-replication.html";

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

export default function Lesson63() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 6.3: Encryption, Masking, Row Access, and Tagging"
      summary="Module 6, Lesson 3. Intermediate, about 90–120 minutes including labs. Default encryption and Tri-Secret Secure, Dynamic Data Masking, row access policies, object tags, and tag-based masking."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "Protecting data in place", id: "what" },
          { label: "Encryption and Tri-Secret Secure", id: "encryption" },
          { label: "Dynamic Data Masking", id: "masking" },
          { label: "Row access policies", id: "rap" },
          { label: "Object tagging and tag-based masking", id: "tags" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 6 · Lesson 3 · Encryption, masking, row access, and tagging">
        Lesson 6.2 controlled how users reach Snowflake. This lesson is about how
        data is protected after they are connected: encryption by default, optional
        customer-managed keys, column masking, row-level filters, and tags. Official
        documentation is the primary source. Masking and row access policies require
        Enterprise Edition (or higher).
      </Callout>

      <Section heading="Protecting data in place" id="what">
        <Text>
          Official security overview documentation states that Snowflake encrypts data
          at rest and in transit by default. On top of that baseline, Enterprise Edition
          (or higher) adds Column-level Security and row access policies, which evaluate
          at query time and do not rewrite the stored table. Tags help you classify
          objects and, on Enterprise Edition, can carry masking policies.
        </Text>
        <Table
          columns={["Control", "What official docs emphasize", "Edition note"]}
          rows={[
            [
              "Default encryption",
              "Data at rest and in transit; hierarchical keys; automatic rotation",
              "Provided by default",
            ],
            [
              "Tri-Secret Secure",
              "Composite master key from a Snowflake-managed key plus a customer-managed key",
              "Business Critical (or higher)",
            ],
            [
              "Dynamic Data Masking",
              "Schema-level masking policy applied to columns at query time; stored data is not statically rewritten",
              "Enterprise (or higher)",
            ],
            [
              "Row access policies",
              "Schema-level policy that decides which rows a query can see",
              "Enterprise (or higher)",
            ],
            [
              "Object tags",
              "Schema-level key-value labels; inheritance; optional tag-based masking",
              "Create and set tags on all accounts; tag-based masking and tag propagation require Enterprise (or higher)",
            ],
          ]}
        />
      </Section>

      <Section heading="Encryption and Tri-Secret Secure" id="encryption">
        <Text>
          Official key-management documentation states that all Snowflake customer data
          is encrypted by default. Snowflake uses strong AES encryption with a
          hierarchical key model rooted in a cloud-provider-hosted hardware security
          module. Customer data encryption and key management require no configuration
          for this default behavior.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "def",
              label: "Default encryption",
              detail: "At rest and in transit; no customer configuration required",
              series: 0,
            },
            {
              id: "tss",
              label: "Tri-Secret Secure",
              detail: "Business Critical+: Snowflake key plus a customer-managed key",
              series: 1,
            },
            {
              id: "rev",
              label: "If the CMK is revoked",
              detail: "Snowflake can no longer decrypt the data",
              series: 2,
            },
          ]}
          edges={[
            { from: "def", to: "tss" },
            { from: "tss", to: "rev", label: "revoke CMK" },
          ]}
        />
        <Text>
          Keys in the Snowflake-managed hierarchy are automatically rotated when they
          are more than 30 days old. Active keys are retired and new keys are created.
          An active key encrypts customer data; a retired key is used only to decrypt.
          When Snowflake determines a retired key is no longer needed, the key is
          automatically destroyed. Official documentation also states that customer data
          can be automatically re-encrypted (\"rekeyed\") on a regular basis.
        </Text>
        <Text>
          Customers can add a key from the key management service on the cloud platform
          that hosts the account. Official documentation calls the combination of a
          Snowflake-maintained key and a customer-managed key (CMK) Tri-Secret Secure.
          The two keys create a composite master key that wraps keys in the account
          hierarchy. That composite master key is not used to encrypt raw data
          directly. Official documentation warns that if the CMK is revoked, your data
          can no longer be decrypted by Snowflake. The official replication feature
          matrix lists Tri-Secret Secure as a Business Critical (or VPS) capability.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Understanding Encryption Key Management in Snowflake",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-encryption-manage",
              },
              {
                title: "Tri-Secret Secure in Snowflake",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-encryption-tss",
              },
              {
                title: "Understanding end-to-end encryption in Snowflake",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-encryption",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Dynamic Data Masking" id="masking">
        <Text>
          Column-level Security requires Enterprise Edition (or higher). It includes
          Dynamic Data Masking and External Tokenization. A masking policy is a
          schema-level object that you apply to a column in a table or view. Official
          documentation is explicit: sensitive data in the existing table is not
          modified. This is not static masking. At query time, the policy conditions
          decide whether a user sees unmasked, partially masked, obfuscated, or
          tokenized values.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "rap",
              label: "Row access policy first",
              detail: "Decides which rows are visible; does not block INSERT",
              series: 0,
            },
            {
              id: "mask",
              label: "Then masking policy",
              detail: "Query-time only; does not rewrite stored data",
              series: 1,
            },
            {
              id: "direct",
              label: "Direct column mask wins",
              detail: "Over a tag-based masking policy",
              series: 2,
            },
          ]}
          edges={[
            { from: "rap", to: "mask" },
            { from: "mask", to: "direct" },
          ]}
        />
        <Text>
          The policy-driven approach supports segregation of duties. Security teams can
          limit exposure even for the role that has OWNERSHIP on the table or view.
          By default, object owners do not have the privilege to unset masking policies
          and cannot view column data when a masking policy applies. You write a policy
          once for a data type and can apply it to many matching columns. Snowflake
          rewrites the query so the policy applies wherever the column is referenced,
          including projections, JOIN predicates, WHERE clauses, and ORDER BY or GROUP BY.
        </Text>
        <SqlBlock>
          {`-- Example syntax. Requires Enterprise Edition and CREATE MASKING POLICY.

CREATE MASKING POLICY employee_ssn_mask AS (val STRING) RETURNS STRING ->
  CASE
    WHEN CURRENT_ROLE() IN ('PAYROLL') THEN val
    ELSE '******'
  END;

ALTER TABLE user_info
  MODIFY COLUMN ssn_number
  SET MASKING POLICY employee_ssn_mask;`}
        </SqlBlock>
        <Text>
          External Tokenization uses a masking policy with an external function so a
          third-party provider can tokenize data before load and detokenize it at query
          time. A masking policy that is assigned directly to a column takes precedence
          over a tag-based masking policy. Official documentation also states that the
          same column cannot appear in both a masking policy signature and a row access
          policy signature at the same time, including as a conditional column in a
          masking policy.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Understanding Column-level Security",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-column-intro",
              },
              {
                title: "CREATE MASKING POLICY",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-masking-policy",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Row access policies" id="rap">
        <Text>
          Official row access documentation describes row-level security through a
          schema-level row access policy that determines which rows are returned. The
          policy applies to SELECT statements and to rows selected by UPDATE, DELETE,
          and MERGE. A policy can be simple, such as allowing one role to see rows, or
          it can use a mapping table. A single policy can be set on different tables and
          views at the same time. Like masking, this supports segregation of duties,
          including limiting the object owner.
        </Text>
        <Callout tone="warning" lead="What a row access policy does not do">
          Official documentation currently states that row access policies do not
          prevent rows from being inserted, and do not prevent visible rows from being
          updated or deleted.
        </Callout>
        <Text>
          When a database object has both a row access policy and one or more masking
          policies, Snowflake evaluates the row access policy first. That order is a
          common exam item: decide which rows are in the result, then mask columns in
          those rows.
        </Text>
        <SqlBlock>
          {`-- Example syntax. Requires Enterprise Edition and CREATE ROW ACCESS POLICY.

CREATE ROW ACCESS POLICY rap_sales AS (region STRING) RETURNS BOOLEAN ->
  CURRENT_ROLE() IN ('SALES_ADMIN')
  OR region = 'PUBLIC';

ALTER TABLE sales
  ADD ROW ACCESS POLICY rap_sales ON (region);`}
        </SqlBlock>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Understanding row access policies",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-row-intro",
              },
              {
                title: "CREATE ROW ACCESS POLICY",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-row-access-policy",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Object tagging and tag-based masking" id="tags">
        <Text>
          A tag is a schema-level object that you assign to another Snowflake object
          together with a string value, stored as a key-value pair. Official
          documentation states that creating and setting tags is available to all
          accounts. An object can have multiple tags, and one tag can be assigned to
          different object types at the same time, including warehouses as well as tables.
          Tags are inherited down the securable-object hierarchy. For example, a tag set
          on a table is inherited by the columns in that table.
        </Text>
        <Text>
          Tags help you discover sensitive objects and monitor resource usage, such as
          grouping warehouses by cost center. Official documentation also describes
          combining tags with masking: you assign a masking policy to a tag, then assign
          that tag to a table or column. When the column data type matches the policy
          signature, the column is automatically protected. Tag-based masking policies
          and tag propagation require Enterprise Edition (or higher). A masking policy
          assigned directly to a column takes precedence over a tag-based masking policy.
        </Text>
        <Text>
          Official quotas include a maximum of 50 tags on a single object, and a separate
          maximum of 50 different tags across the columns of a single table.
        </Text>
        <SqlBlock>
          {`CREATE TAG cost_center;

ALTER TABLE sales SET TAG cost_center = 'finance';

-- Enterprise Edition: assign a masking policy to a tag, then tag a column or table.
-- ALTER TAG pii_tag SET MASKING POLICY employee_ssn_mask;
-- ALTER TABLE user_info MODIFY COLUMN ssn_number SET TAG pii_tag = 'ssn';

SELECT *
  FROM TABLE(INFORMATION_SCHEMA.TAG_REFERENCES('SALES', 'TABLE'));`}
        </SqlBlock>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Introduction to object tagging",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/object-tagging/introduction",
              },
              {
                title: "Tag-based masking policies",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/tag-based-masking-policies",
              },
              {
                title: "CREATE TAG",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-tag",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Callout tone="info" lead="What you need">
          These labs are inspect-first. Creating a tag is often possible in a schema
          you own. Creating masking or row access policies requires Enterprise Edition
          and the right privileges. If you create temporary policies, drop them when
          you finish and do not leave them on shared tables.
        </Callout>

        <Section heading="Lab 1 — Inspect existing policies and tags">
          <SqlBlock>
            {`SHOW MASKING POLICIES;

SHOW ROW ACCESS POLICIES;

SHOW TAGS;`}
          </SqlBlock>
        </Section>

        <Section heading="Lab 2 — Optional: create a tag and, if allowed, a sample mask">
          <Text>
            Create a tag on a table you own. Add a masking policy only if you have
            Enterprise Edition, CREATE MASKING POLICY, and a throwaway table.
          </Text>
          <SqlBlock>
            {`CREATE TAG IF NOT EXISTS lab_cost_center;

-- ALTER TABLE my_lab_table SET TAG lab_cost_center = 'training';

-- Optional Enterprise Edition example on a table you own:
-- CREATE OR REPLACE MASKING POLICY lab_string_mask AS (val STRING) RETURNS STRING ->
--   CASE WHEN CURRENT_ROLE() IN (CURRENT_ROLE()) THEN val ELSE '******' END;
-- ALTER TABLE my_lab_table MODIFY COLUMN some_col SET MASKING POLICY lab_string_mask;
-- ALTER TABLE my_lab_table MODIFY COLUMN some_col UNSET MASKING POLICY;
-- DROP MASKING POLICY lab_string_mask;

-- DROP TAG IF EXISTS lab_cost_center;`}
          </SqlBlock>
        </Section>
      </Section>

      <Section heading="Exam tips and traps" id="exam-tips">
        <BulletList
          items={[
            "All customer data is encrypted by default at rest and in transit. Default key management requires no customer configuration.",
            "Snowflake-managed keys are rotated automatically when they are more than 30 days old. Retired keys decrypt only; destroyed keys are used for neither encryption nor decryption.",
            "Tri-Secret Secure combines a Snowflake-managed key and a customer-managed key. If the CMK is revoked, Snowflake can no longer decrypt the data. Official feature availability is Business Critical (or higher).",
            "Dynamic Data Masking is query-time protection. It does not statically rewrite stored data.",
            "Masking and row access policies require Enterprise Edition (or higher) and can restrict even the object owner.",
            "If both apply, Snowflake evaluates the row access policy first, then masking policies.",
            "The same column cannot be in both a masking policy signature and a row access policy signature at the same time.",
            "Row access policies do not prevent INSERT, and they do not prevent visible rows from being updated or deleted.",
            "Creating and setting tags is available to all accounts. Tag-based masking and tag propagation require Enterprise Edition. A directly assigned masking policy wins over a tag-based policy.",
          ]}
        />
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          links={[
            {
              title: "Securing Snowflake",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/guides-overview-secure",
            },
            {
              title: "Understanding Encryption Key Management in Snowflake",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/security-encryption-manage",
            },
            {
              title: "Tri-Secret Secure in Snowflake",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/security-encryption-tss",
            },
            {
              title: "Understanding end-to-end encryption in Snowflake",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/security-encryption",
            },
            {
              title: "Understanding Column-level Security",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/security-column-intro",
            },
            {
              title: "CREATE MASKING POLICY",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-masking-policy",
            },
            {
              title: "Understanding row access policies",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/security-row-intro",
            },
            {
              title: "CREATE ROW ACCESS POLICY",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-row-access-policy",
            },
            {
              title: "Introduction to object tagging",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/object-tagging/introduction",
            },
            {
              title: "Tag-based masking policies",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/tag-based-masking-policies",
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
            "Describe default encryption, automatic key rotation after 30 days, and optional rekeying.",
            "Explain Tri-Secret Secure, the composite master key, the effect of revoking a CMK, and the Business Critical edition requirement.",
            "Write or recognize a masking policy, and recall that masking is query-time, schema-level, and Enterprise Edition.",
            "Describe row access policy scope (SELECT, and rows selected by UPDATE, DELETE, and MERGE) and the official insert/update/delete limitation.",
            "State that a row access policy is evaluated before masking, and that the same column cannot be in both policy signatures.",
            "Use tags for classification, recall inheritance and edition differences, and know that a direct masking policy overrides tag-based masking.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 6.3 quiz, then continue with Lesson
          6.4 on Secure Data Sharing, listings, Marketplace, and replication or failover.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 6.3 quiz: Encryption, Masking, Row Access, and Tagging",
              site: "Course page",
              href: QUIZ_63,
            },
            {
              title: "Lesson 6.4: Secure Data Sharing, Listings, and Replication",
              site: "Course page",
              href: LESSON_64,
            },
            {
              title: "Lesson 6.2 quiz: Network Policies and Authentication",
              site: "Course page",
              href: QUIZ_62,
            },
            {
              title: "Lesson 6.2: Network Policies and Authentication",
              site: "Course page",
              href: LESSON_62,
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
