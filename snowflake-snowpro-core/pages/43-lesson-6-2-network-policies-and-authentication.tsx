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
const LESSON_61 =
  "41-lesson-6-1-time-travel-fail-safe-cloning-and-undrop.html";
const QUIZ_61 =
  "42-quiz-6-1-time-travel-fail-safe-cloning-and-undrop.html";
const QUIZ_62 =
  "44-quiz-6-2-network-policies-and-authentication.html";
const LESSON_63 =
  "45-lesson-6-3-encryption-masking-row-access-and-tagging.html";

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

export default function Lesson62() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 6.2: Network Policies and Authentication"
      summary="Module 6, Lesson 2. Intermediate, about 90–120 minutes including labs. A protection-focused look at network policies and network rules, MFA, federated SSO, key-pair authentication, SCIM, and authentication policies. This lesson does not repeat the Role-Based Access Control material from Lesson 2.2."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "How this lesson fits Module 6", id: "what" },
          { label: "Network rules and network policies", id: "network" },
          { label: "MFA and authentication policies", id: "mfa" },
          { label: "Federated authentication and SSO", id: "sso" },
          { label: "Key-pair authentication", id: "keypair" },
          { label: "SCIM provisioning", id: "scim" },
          { label: "Hands-on SQL labs", id: "labs" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Official documentation", id: "docs" },
          { label: "Knowledge checklist", id: "checklist" },
        ]}
      />

      <Callout tone="info" lead="Module 6 · Lesson 2 · Network policies and authentication">
        Lesson 2.2 already covered users, roles, DAC, and RBAC. This lesson is about
        who is allowed to reach Snowflake and how they prove their identity: network
        origin, MFA, SSO, key pairs, and SCIM. Official documentation is the primary
        source. Do not activate a network policy in a shared lab account.
      </Callout>

      <Section heading="How this lesson fits Module 6" id="what">
        <Text>
          Official documentation describes a security policy evaluation order that is
          worth memorizing for the exam. Network policies are checked first and can
          allow or deny IP addresses, VPC IDs, and VPCE IDs. If the request is blocked
          there, evaluation stops. Next come authentication policies, which control
          clients, authentication methods, and security integrations. Password policies
          apply only to local password authentication. Session policies then require
          re-authentication after inactivity.
        </Text>
        <Table
          columns={["Evaluation order", "Official role"]}
          rows={[
            [
              "1. Network policies",
              "Allow or deny a request based on its origin. If the origin is blocked, later policies are not checked.",
            ],
            [
              "2. Authentication policies",
              "Allow or deny clients, authentication methods, and security integrations, including MFA enrollment rules.",
            ],
            [
              "3. Password policies",
              "Local authentication only: length, characters, age, retries, and lockout.",
            ],
            [
              "4. Session policies",
              "Require users to re-authenticate after a period of inactivity.",
            ],
          ]}
        />
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Authentication policies",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/authentication-policies",
              },
              {
                title: "Controlling network traffic with network policies",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/network-policies",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Network rules and network policies" id="network">
        <Text>
          By default, Snowflake allows users to connect to the service and internal stage
          from any computer or device. A security administrator or higher can use a
          network policy to allow or deny a request based on its origin. Official
          documentation now recommends that new network policies use network rules,
          not the older ALLOWED_IP_LIST and BLOCKED_IP_LIST parameters. A network rule
          is a schema-level object that groups related identifiers, such as IPv4
          addresses or private endpoint IDs. The rule does not itself allow or block;
          the network policy places that rule on an allowed list or a blocked list.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "net",
              label: "1. Network policy",
              detail: "Must be activated; blocked list wins; precedence is integration, then user, then account",
              series: 0,
            },
            {
              id: "auth",
              label: "2. Authentication policy",
              series: 1,
            },
            {
              id: "pw",
              label: "3. Password policy",
              series: 1,
            },
            {
              id: "sess",
              label: "4. Session policy",
              detail: "A blocked network origin stops later checks",
              series: 2,
            },
          ]}
          edges={[
            { from: "net", to: "auth" },
            { from: "auth", to: "pw" },
            { from: "pw", to: "sess" },
          ]}
        />
        <Text>
          A network policy does not restrict traffic until it is activated for an
          account, a user, or a security integration. Official precedence is: a policy
          on a security integration is the most specific and overrides user and account
          policies; a user-level policy overrides the account policy; the account policy
          is the most general. Only one network policy can be associated with an account
          at a time. Your current IP address or private endpoint identifier must be on
          the allowed list when you activate an account policy, or Snowflake returns an
          error.
        </Text>
        <Text>
          If you add a network rule to the allowed list, you do not have to use the
          blocked list to block other identifiers of the same type: only the allowed
          identifiers have access. If the same identifier or overlapping identifiers
          appear in both lists, official documentation states that the blocked values
          always take precedence. To allow a CIDR range except one address, put the
          range on the allowed list and the exception on the blocked list.
        </Text>
        <SqlBlock>
          {`-- Example syntax only. Do not activate this on a shared lab account.

CREATE NETWORK RULE allow_office
  MODE = INGRESS
  TYPE = IPV4
  VALUE_LIST = ('203.0.113.0/24');

CREATE NETWORK RULE block_one_host
  MODE = INGRESS
  TYPE = IPV4
  VALUE_LIST = ('203.0.113.99');

CREATE NETWORK POLICY office_policy
  ALLOWED_NETWORK_RULE_LIST = ('allow_office')
  BLOCKED_NETWORK_RULE_LIST = ('block_one_host');

-- Activation is what enforces the policy:
-- ALTER ACCOUNT SET NETWORK_POLICY = office_policy;
-- ALTER USER some_user SET NETWORK_POLICY = office_policy;`}
        </SqlBlock>
        <Text>
          ALLOWED_IP_LIST and BLOCKED_IP_LIST still work on older policies, but they
          support IPv4 only. Official documentation says to use network rules with
          TYPE = IPV4 or TYPE = IPV6 for new work. IPv4 and IPv6 rules are evaluated
          independently. SECURITYADMIN or higher, or a role with the global CREATE
          NETWORK POLICY privilege, can create policies.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Controlling network traffic with network policies",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/network-policies",
              },
              {
                title: "CREATE NETWORK POLICY",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-network-policy",
              },
              {
                title: "CREATE NETWORK RULE",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/sql-reference/sql/create-network-rule",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="MFA and authentication policies" id="mfa">
        <Text>
          Official MFA documentation states that multi-factor authentication reduces the
          risk of password authentication. When a password user is enrolled in MFA, they
          enter their password and then use a second factor. Official methods include
          authenticating with a passkey, or with an authenticator app that generates a
          time-based one-time passcode (TOTP). Snowflake is deprecating single-factor
          password logins.
        </Text>
        <Text>
          By default, Snowflake does not require MFA for users who authenticate with
          single sign-on. Official documentation says Snowflake relies on the identity
          provider to enforce MFA or another strong method. If you want SSO users to use
          Snowflake MFA after authenticating with the IdP, you use an authentication
          policy, including MFA_ENROLLMENT = 'REQUIRED' and
          MFA_POLICY=(ENFORCE_MFA_ON_EXTERNAL_AUTHENTICATION='ALL').
        </Text>
        <Text>
          Authentication policies also control the allowed authentication methods, such
          as SAML, OIDC, passwords, OAuth, key-pair authentication, and programmatic
          access tokens, and which SAML2 or OIDC security integrations are available at
          login. The CLIENT_TYPES property is a best-effort way to restrict clients such
          as Snowsight, Snowflake CLI, drivers, or SnowSQL. Official documentation
          warns that it should not be the sole security boundary, and that it does not
          restrict access to the Snowflake REST APIs.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Multi-factor authentication (MFA)",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/security-mfa",
              },
              {
                title: "Authentication policies",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/authentication-policies",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Federated authentication and SSO" id="sso">
        <Text>
          In a federated environment, user authentication is separated from user access.
          An external identity provider (IdP) authenticates the user, and that result is
          passed to one or more services so the user can sign in with SSO. Official
          documentation states that in a Snowflake federated environment, Snowflake is
          the service provider (SP). The IdP creates and maintains credentials and
          authenticates users for SSO access to Snowflake.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "user",
              label: "User signs in",
              kind: "terminal",
            },
            {
              id: "idp",
              label: "Identity provider",
              detail: "Authenticates the user and holds credentials",
              series: 0,
            },
            {
              id: "sf",
              label: "Snowflake as service provider",
              detail: "SSO users are not required to enroll in Snowflake MFA by default",
              series: 1,
            },
          ]}
          edges={[
            { from: "user", to: "idp" },
            { from: "idp", to: "sf" },
          ]}
        />
        <Text>
          Snowflake supports federated authentication through SAML 2.0 and OpenID Connect
          (OIDC) security integrations. For SAML, official documentation lists native
          Snowflake support from Okta and Microsoft Entra ID, and support for most
          SAML 2.0-compliant vendors, including Google Workspace, Microsoft Entra ID, and
          OneLogin. OIDC can use managed providers (Google and Microsoft Entra ID) or a
          custom OpenID Connect-compliant IdP. You configure these as security
          integrations with TYPE = SAML2 or TYPE = OIDC.
        </Text>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Overview of federated authentication and SSO",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/admin-security-fed-auth-overview",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Key-pair authentication" id="keypair">
        <Text>
          Official documentation describes key-pair authentication as an alternative to
          basic username and password authentication. The minimum requirement is a
          2048-bit RSA key pair. You generate a PEM private-public key pair, typically
          with OpenSSL, and assign the public key to the Snowflake user that will connect
          with a client. Some supported clients also allow encrypted private keys.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "pair",
              label: "2048-bit RSA key pair",
              series: 0,
            },
            {
              id: "pub",
              label: "Assign public key to the Snowflake user",
              detail: "Rotate with RSA_PUBLIC_KEY and RSA_PUBLIC_KEY_2",
              series: 1,
            },
            {
              id: "client",
              label: "Client uses the private key",
              series: 2,
            },
          ]}
          edges={[
            { from: "pair", to: "pub" },
            { from: "pub", to: "client" },
          ]}
        />
        <Text>
          Snowflake supports rotating public keys. You can set RSA_PUBLIC_KEY and
          RSA_PUBLIC_KEY_2 on the user so a new key can be introduced without immediately
          invalidating the old one. Official client documentation lists key-pair support
          for Snowflake CLI, SnowSQL, the Python connector, JDBC, ODBC, and several other
          drivers.
        </Text>
        <SqlBlock>
          {`-- Example: assign a public key to a user after generating a 2048-bit RSA pair.
-- Do not paste a real private key into a worksheet.

ALTER USER svc_ingest SET RSA_PUBLIC_KEY = 'MIIBIjANBgkqh...';

-- Rotation uses a second property, then you can unset the first.
-- ALTER USER svc_ingest SET RSA_PUBLIC_KEY_2 = 'MIIBIjANBgkqh...';

DESCRIBE USER svc_ingest;`}
        </SqlBlock>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Key-pair authentication and key-pair rotation",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/key-pair-auth",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="SCIM provisioning" id="scim">
        <Text>
          SCIM is how an identity provider provisions and synchronizes users and groups
          into Snowflake. Official documentation describes Snowflake SCIM support with
          Okta, Microsoft Entra ID, and custom SCIM integrations. Groups typically map to
          Snowflake roles. This is user and role lifecycle automation, not a replacement
          for the RBAC model you learned in Lesson 2.2.
        </Text>
        <Callout tone="warning" lead="SCIM does not turn on SSO by itself">
          Official custom SCIM documentation states that the SCIM provisioning process
          does not automatically enable single sign-on. After provisioning is complete,
          you still configure federated authentication if you want SSO.
        </Callout>
        <Text>
          You can apply a network policy to a SCIM security integration so the SCIM
          provider can call Snowflake without opening those IP addresses to every user.
          Official documentation states that a network policy applied to a SCIM
          integration is distinct from the account-level policy and overrides a network
          policy applied to the entire Snowflake account. That matches the general rule
          that a security-integration policy is more specific than an account policy.
        </Text>
        <SqlBlock>
          {`-- Example: attach a dedicated policy to a SCIM security integration.
-- ALTER SECURITY INTEGRATION generic_scim_provisioning
--   SET NETWORK_POLICY = scim_network_policy;`}
        </SqlBlock>
        <Section heading="Read more in the Snowflake docs">
          <LinkCards
            links={[
              {
                title: "Snowflake SCIM support",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/scim-intro",
              },
              {
                title: "Custom SCIM integration with Snowflake",
                site: "docs.snowflake.com",
                href: "https://docs.snowflake.com/en/user-guide/scim-custom",
              },
            ]}
          />
        </Section>
      </Section>

      <Section heading="Hands-on SQL labs" id="labs">
        <Callout tone="warning" lead="Do not activate a network policy in a shared lab">
          Inspect existing objects. Creating a rule or policy in a schema you own is
          optional. Activating a policy on the account or on your user can lock you out
          if your current IP is not allowed. Leave ALTER ACCOUNT SET NETWORK_POLICY as
          syntax reference only.
        </Callout>

        <Section heading="Lab 1 — Inspect network policies and rules">
          <Text>
            List any existing policies and rules, and check whether a policy is already
            set on the account. If CREATE is allowed in a schema you own, you may create
            a rule and a policy and then drop them without activating them.
          </Text>
          <SqlBlock>
            {`SHOW NETWORK POLICIES;

SHOW NETWORK RULES;

SHOW PARAMETERS LIKE 'network_policy' IN ACCOUNT;`}
          </SqlBlock>
        </Section>

        <Section heading="Lab 2 — Inspect authentication-related integrations and user keys">
          <Text>
            Look for SAML, OIDC, or SCIM security integrations, and inspect whether any
            user already has a public key set. Do not change another user's MFA or keys.
          </Text>
          <SqlBlock>
            {`SHOW SECURITY INTEGRATIONS;

-- If you have a service user you own, inspect key-pair properties:
-- DESCRIBE USER svc_ingest;`}
          </SqlBlock>
        </Section>
      </Section>

      <Section heading="Exam tips and traps" id="exam-tips">
        <BulletList
          items={[
            "Security policies are evaluated in this official order: network, authentication, password, then session. A blocked network origin stops later checks.",
            "A network policy does nothing until it is activated. Precedence is security integration, then user, then account.",
            "New policies should use network rules. A rule groups identifiers; the policy decides allow or block. If an identifier is on both lists, the blocked list wins.",
            "An allowed list of one type blocks other identifiers of that same type. You do not have to list every other IP on the blocked list.",
            "By default, Snowflake does not require Snowflake MFA for SSO users; it relies on the IdP unless an authentication policy enforces MFA after external authentication.",
            "In federated SSO, Snowflake is the service provider. The IdP authenticates the user.",
            "Key-pair authentication requires at least a 2048-bit RSA key. The public key is assigned to the Snowflake user. Rotation uses RSA_PUBLIC_KEY and RSA_PUBLIC_KEY_2.",
            "SCIM provisions users and groups. It does not automatically enable SSO. A SCIM integration network policy overrides the account network policy.",
            "CLIENT_TYPES on an authentication policy is best-effort and does not restrict Snowflake REST APIs.",
            "This lesson is not a repeat of Lesson 2.2. Privileges and role hierarchy remain there; this lesson is about network origin and authentication methods.",
          ]}
        />
      </Section>

      <Section heading="Official documentation" id="docs">
        <LinkCards
          links={[
            {
              title: "Controlling network traffic with network policies",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/network-policies",
            },
            {
              title: "CREATE NETWORK POLICY",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-network-policy",
            },
            {
              title: "CREATE NETWORK RULE",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-network-rule",
            },
            {
              title: "Multi-factor authentication (MFA)",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/security-mfa",
            },
            {
              title: "Authentication policies",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/authentication-policies",
            },
            {
              title: "Overview of federated authentication and SSO",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/admin-security-fed-auth-overview",
            },
            {
              title: "Key-pair authentication and key-pair rotation",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/key-pair-auth",
            },
            {
              title: "Snowflake SCIM support",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/scim-intro",
            },
            {
              title: "Custom SCIM integration with Snowflake",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/scim-custom",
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
            "State the official evaluation order of network, authentication, password, and session policies.",
            "Create network rules and a network policy, explain allow versus block precedence, and name the activation levels and their override order.",
            "Contrast default SSO MFA behavior with an authentication policy that enforces Snowflake MFA after external authentication.",
            "Identify Snowflake as the service provider in federated SSO, and recall SAML2 and OIDC security integrations.",
            "Describe 2048-bit RSA key-pair authentication and public-key rotation on a user.",
            "Explain that SCIM provisions users and groups, does not enable SSO by itself, and can use an integration-level network policy that overrides the account policy.",
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 6.2 quiz, then continue with Lesson
          6.3 on encryption, masking, row access policies, and tagging.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 6.2 quiz: Network Policies and Authentication",
              site: "Course page",
              href: QUIZ_62,
            },
            {
              title: "Lesson 6.3: Encryption, Masking, Row Access, and Tagging",
              site: "Course page",
              href: LESSON_63,
            },
            {
              title: "Lesson 6.1 quiz: Time Travel, Fail-safe, Cloning, and UNDROP",
              site: "Course page",
              href: QUIZ_61,
            },
            {
              title: "Lesson 6.1: Time Travel, Fail-safe, Cloning, and UNDROP",
              site: "Course page",
              href: LESSON_61,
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
