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
const LESSON_74 =
  "55-lesson-7-4-connectivity-review-and-cross-module-exam-traps.html";
const QUIZ_74 =
  "56-quiz-7-4-connectivity-review-and-cross-module-exam-traps.html";
const MOCK =
  "99-mock-exam.html";
const QUIZ_75 =
  "58-quiz-7-5-cortex-ai-data-clean-rooms-and-git-integration.html";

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

export default function Lesson75() {
  return (
    <Page
      title="SnowPro Core COF-C03 · Lesson 7.5 (Add-on): Cortex AI, Data Clean Rooms, and Git Integration"
      summary="A short, conceptual Core-level add-on for official COF-C03 study-guide topics that earlier lessons did not cover in depth: Cortex AI, Data Clean Rooms, Git integration, and a few related guide items."
      width="column"
    >
      <TableOfContents
        items={[
          { label: "Why this add-on exists", id: "what" },
          { label: "Cortex AI", id: "cortex" },
          { label: "Data Clean Rooms", id: "cleanrooms" },
          { label: "Git integration", id: "git" },
          { label: "Other official-guide items still thin in this course", id: "other" },
          { label: "Exam tips and traps", id: "exam-tips" },
          { label: "Knowledge checklist", id: "checklist" },
          { label: "Labs (inspect or optional)", id: "labs" },
          { label: "Official documentation", id: "docs" },
        ]}
      />

      <Section heading="Why this add-on exists" id="what">
        <Text>
          The official SnowPro Core Exam Study Guide (COF-C03), last updated 19 January
          2026 and published through the official certification page, lists several AI
          Data Cloud and collaboration topics at a conceptual level. Lessons 1 through
          7.4 already cover Iceberg tables, Notebooks, Snowpark, Streamlit, sharing,
          listings, and connectivity. This short add-on fills the remaining official
          outline items that those lessons did not treat in depth.
        </Text>
        <Table
          columns={["Official outline item", "Depth the study guide describes", "This lesson"]}
          rows={[
            [
              "Snowflake Cortex: AI SQL functions, Cortex Search, Cortex Analyst",
              "What it is, where it fits, and what problems it solves. Official guidance for this exam is conceptual; it does not require syntax-level mastery of Cortex APIs.",
              "Covered here",
            ],
            [
              "Data clean rooms",
              "Under data collaboration, as a way for parties to analyze together without exposing raw records.",
              "Covered here",
            ],
            [
              "Git integration, with API integration",
              "Under connectors and integrations, including CREATE API INTEGRATION and CREATE GIT REPOSITORY.",
              "Covered here",
            ],
            [
              "Secondary roles, Trust Center, classification, lineage, Snowflake ML, Native Apps",
              "Listed or expanded on the official outline; earlier lessons only touched some of these lightly.",
              "Short official-fact recap below",
            ],
          ]}
        />
        <Callout tone="info" lead="Exam depth">
          Study these features at Core conceptual level: purpose, positioning, and how
          they differ from neighboring features. The labs are optional practice, not a
          requirement of the official exam outline.
        </Callout>
      </Section>

      <Section heading="Cortex AI" id="cortex">
        <Text>
          Official documentation describes Snowflake Cortex as Snowflake's managed AI
          service. Cortex AI Functions let you run unstructured analytics on text and
          images with industry-leading LLMs. Official documentation states that the LLMs
          Snowflake provides through these AI features are deployed within the Snowflake
          Service perimeter. The Core idea is that AI comes to governed data in Snowflake;
          you do not have to move the data to a separate AI service first.
        </Text>
        <RankedDiagram
          nodes={[
            {
              id: "data",
              label: "Governed data in Snowflake",
              series: 0,
            },
            {
              id: "fn",
              label: "AI_COMPLETE, AI_SENTIMENT, and other AI Functions",
              detail: "LLM inference inside the Snowflake service perimeter",
              series: 1,
            },
            {
              id: "an",
              label: "Cortex Analyst",
              detail: "Structured questions over a semantic model",
              series: 2,
            },
            {
              id: "se",
              label: "Cortex Search",
              detail: "Retrieval over text",
              series: 2,
            },
          ]}
          edges={[
            { from: "data", to: "fn" },
            { from: "data", to: "an" },
            { from: "data", to: "se" },
          ]}
        />
        <Text>
          Official documentation groups the exam-relevant Cortex surfaces like this:
        </Text>
        <Table
          columns={["Official surface", "What it is for"]}
          rows={[
            [
              "Cortex AI Functions (AI SQL)",
              "SQL (and Python) functions for tasks such as completion, sentiment, translation, summarization, classification, extraction, embeddings, and document parsing. Official examples include AI_COMPLETE for generative tasks and AI_SENTIMENT for sentiment.",
            ],
            [
              "Cortex Analyst",
              "A fully managed, LLM-powered feature for applications that answer business questions on structured Snowflake data in natural language, without the business user writing SQL. It is available as a REST API and uses a semantic model, typically a YAML file, to describe business meaning that a raw schema does not provide.",
            ],
            [
              "Cortex Search",
              "A managed hybrid search engine over Snowflake text data: vector search, keyword search, and semantic reranking. Official use cases include RAG for LLM chat applications and enterprise search. You do not have to manage embeddings, infrastructure, or index refreshes yourself.",
            ],
          ]}
        />
        <Text>
          Current official function names use the AI_ prefix, for example AI_COMPLETE and
          AI_SENTIMENT. Official documentation still documents the legacy names
          SNOWFLAKE.CORTEX.COMPLETE and SNOWFLAKE.CORTEX.SENTIMENT for backward
          compatibility, and states that the legacy COMPLETE function will be deprecated
          by the end of 2026. For new work, official documentation tells you to start
          with AI_COMPLETE and AI_SENTIMENT. Calling AI Functions requires the USE AI
          FUNCTIONS account-level privilege and one of the CORTEX_USER or
          AI_FUNCTIONS_USER database roles, and availability depends on region.
        </Text>
        <Text>
          Official documentation distinguishes Cortex, which provides managed AI
          functions and services, from Snowflake ML, which is the official path for
          building, training, managing, deploying, and monitoring custom machine-learning
          models on governed Snowflake data.
        </Text>
      </Section>

      <Section heading="Data Clean Rooms" id="cleanrooms">
        <Text>
          Official documentation describes a Snowflake Data Clean Room as a secure,
          multi-party environment where collaborators can combine and analyze each
          other's data without exposing the underlying raw data. Analyses run only
          through templates that collaborators approve. Results can be returned as
          aggregated insights or, at the discretion of the collaborators, activated to
          a collaborator's Snowflake account.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "prov",
              label: "Clean-room provider",
              detail: "Enterprise Edition or higher; not the same as a share",
              series: 0,
            },
            {
              id: "room",
              label: "Data Clean Room",
              detail: "Approved templates only; raw data is not exposed",
              series: 1,
            },
            {
              id: "cons",
              label: "Collaborator results",
              detail: "Aggregated insights or activated output",
              series: 2,
            },
          ]}
          edges={[
            { from: "prov", to: "room" },
            { from: "room", to: "cons" },
          ]}
        />
        <Callout lead="Clean room versus a share or listing">
          Official documentation draws this distinction clearly: with a share or a
          listing, the consumer can directly query the shared data. With a clean room,
          the data provider controls which analyses can be run against their data, so
          other collaborators gain insights without unrestricted access to the data.
        </Callout>
        <Text>
          Official documentation is introducing Collaboration Data Clean Rooms, a
          symmetric multi-party architecture. Collaboration roles are:
        </Text>
        <BulletList
          items={[
            "Owner: creates the collaboration and assigns roles.",
            "Data Provider: provides data to selected participants and specifies Snowflake policies that apply to the data in the collaboration.",
            "Analysis Runner: runs templates provided by collaborators, using specified data.",
          ]}
        />
        <Text>
          A collaborator can have more than one role. Official edition requirements:
          data providers must use Enterprise Edition; owners and analysis runners can
          use Standard Edition; activating results to another Snowflake account also
          requires Enterprise Edition. You can work in the DCR UI in Snowsight or with
          developer APIs. Official documentation states that this feature is not
          available in government and VPS deployments, and not in the People's Republic
          of China.
        </Text>
      </Section>

      <Section heading="Git integration" id="git">
        <Text>
          Official documentation lets you integrate a remote Git repository with
          Snowflake so that files are synchronized to a Git repository clone in
          Snowflake. The clone includes branches, tags, and commits from the remote
          repository. Official supported platforms are GitHub, GitLab, BitBucket, Azure
          DevOps, and AWS CodeCommit, including repositories on those platforms at
          custom URLs. The remote origin URL must use HTTPS.
        </Text>
        <Diagram
          direction="vertical"
          nodes={[
            {
              id: "sec",
              label: "Secret for Git credentials",
              series: 0,
            },
            {
              id: "api",
              label: "API integration (git_https_api)",
              series: 1,
            },
            {
              id: "repo",
              label: "CREATE GIT REPOSITORY",
              series: 1,
            },
            {
              id: "fetch",
              label: "FETCH the clone in Snowflake",
              detail: "Branches, tags, and commits from the HTTPS remote",
              series: 2,
            },
          ]}
          edges={[
            { from: "sec", to: "api" },
            { from: "api", to: "repo" },
            { from: "repo", to: "fetch" },
          ]}
        />
        <Callout tone="warning" lead="Git in Snowflake is not required for CI/CD">
          Official documentation states that a Git repository in Snowflake is not
          required for CI/CD. In a typical CI/CD pipeline, the CI runner checks out the
          repository and deploys directly to Snowflake. Create a Git repository in
          Snowflake when Snowflake services such as Workspaces need access to repository
          files.
        </Callout>
        <Text>
          Setup, at official Core level, uses an API integration and then a Git
          repository clone. For a repository that needs credentials, you also create a
          Snowflake secret, often a personal access token, and allow that secret on the
          API integration. The API integration for Git must set API_PROVIDER to
          git_https_api and should restrict API_ALLOWED_PREFIXES as narrowly as practical.
        </Text>
        <SqlBlock>
          {"-- Syntax reference only. Do not create these objects in a shared lab.\n-- CREATE SECRET my_git_secret ...;\n\n-- CREATE OR REPLACE API INTEGRATION my_git_api_integration\n--   API_PROVIDER = git_https_api\n--   API_ALLOWED_PREFIXES = ('https://github.com/example')\n--   ALLOWED_AUTHENTICATION_SECRETS = (my_git_secret)\n--   ENABLED = TRUE;\n\n-- CREATE OR REPLACE GIT REPOSITORY my_repo\n--   API_INTEGRATION = my_git_api_integration\n--   GIT_CREDENTIALS = my_git_secret\n--   ORIGIN = 'https://github.com/example/my-repo.git';\n\n-- ALTER GIT REPOSITORY my_repo FETCH;\n-- EXECUTE IMMEDIATE FROM @my_repo/branches/main/setup.sql;"}
        </SqlBlock>
        <Text>
          After the clone exists, official documentation describes fetching the latest
          branches, tags, and commits from the remote, browsing files, executing SQL
          immediately from a .sql file in the clone, and importing repository files into
          procedures or UDFs. An existing clone does not refresh itself; you fetch when
          you want an update. Official documentation also notes that you can commit and
          push from Workspaces, Streamlit apps, and Snowflake Notebooks.
        </Text>
      </Section>

      <Section heading="Other official-guide items still thin in this course" id="other">
        <Text>
          These items also appear on the official COF-C03 outline or were expanded for
          this exam version. Learn them conceptually from the official docs linked below.
        </Text>
        <BulletList
          items={[
            "Secondary roles: a session has one primary role, set with USE ROLE, that is the context for creating and owning objects. USE SECONDARY ROLES ALL activates every role granted to the current user as secondary roles so the session can use the union of those privileges. USE SECONDARY ROLES NONE leaves only the primary role active. Official documentation also documents CURRENT_SECONDARY_ROLES and the user property DEFAULT_SECONDARY_ROLES, including a behavior change that set the default for new users to ('ALL').",
            "Trust Center: official documentation describes a Snowsight interface for account security posture, including scanner findings. Scanner packages group related checks. Official documentation states that the Security Essentials package is enabled by default.",
            "Data classification: official documentation describes classifying column data and applying system semantic-category and privacy-category tags. You can start and review classification from the Trust Center Data Security experience, or use official SQL classification features.",
            "Data lineage: official documentation provides a Snowsight lineage view of upstream and downstream relationships, with ACCESS_HISTORY and OBJECT_DEPENDENCIES in Account Usage as the related audit and dependency views.",
            "Snowflake ML: official documentation is the path for end-to-end custom machine learning on Snowflake data, distinct from the managed Cortex AI Functions.",
            "Snowflake Native App Framework: official documentation lets a provider package application logic and data and distribute it to consumer accounts, including through Marketplace or private listings.",
          ]}
        />
      </Section>

      <Section heading="Exam tips and traps" id="exam-tips">
        <BulletList
          items={[
            "Cortex brings AI to data inside Snowflake's perimeter. It is not the same thing as exporting a table to an external LLM service.",
            "Cortex Analyst answers natural-language questions on structured data and uses a semantic model. Cortex Search is hybrid search over text, including for RAG. Do not swap those two names.",
            "For new SQL, official documentation prefers AI_COMPLETE and AI_SENTIMENT. SNOWFLAKE.CORTEX.COMPLETE and SNOWFLAKE.CORTEX.SENTIMENT are legacy names; official docs say legacy COMPLETE will be deprecated by the end of 2026.",
            "The official exam outline is conceptual for Cortex. Do not spend Core study time memorizing every model parameter.",
            "A clean room is not a share. Collaborators do not get unrestricted query access to the raw data.",
            "Clean-room data providers require Enterprise Edition. Owners and analysis runners can use Standard Edition.",
            "A Git repository clone in Snowflake is not a requirement for every CI/CD pipeline.",
            "CREATE GIT REPOSITORY needs an API integration whose API_PROVIDER is git_https_api. Fetch updates with ALTER GIT REPOSITORY ... FETCH.",
            "USE SECONDARY ROLES ALL does not change the primary role that owns newly created objects.",
          ]}
        />
      </Section>

      <Section heading="Knowledge checklist" id="checklist">
        <BulletList
          items={[
            "I can explain why Cortex runs AI against data inside Snowflake, and I can distinguish AI Functions, Cortex Analyst, and Cortex Search.",
            "I know that current official SQL names use the AI_ prefix, and that SNOWFLAKE.CORTEX.COMPLETE and SENTIMENT are legacy.",
            "I can contrast a data clean room with a share or listing, and I can name the Owner, Data Provider, and Analysis Runner roles plus the Enterprise Edition requirement for data providers.",
            "I can describe Git setup (secret, git_https_api API integration, CREATE GIT REPOSITORY, FETCH) and the official statement that a Snowflake Git clone is not required for CI/CD.",
            "I can state the Core idea of secondary roles, Trust Center, classification, lineage, Snowflake ML, and Native Apps.",
          ]}
        />
      </Section>

      <Section heading="Labs (inspect or optional)" id="labs">
        <Callout tone="warning" lead="Shared-lab safety">
          Do not create API integrations, secrets, or Git repository clones in a shared
          training account, and do not store personal access tokens in a worksheet.
          Cortex calls may fail if your role, region, or account does not have AI
          Functions enabled. Treat a privilege or region error as information, not as a
          problem to work around by changing account settings.
        </Callout>
        <Section heading="Lab 1: Optional Cortex AI Functions">
          <Text>
            If your role can call Cortex AI Functions, try sentiment on a short literal
            string first. If you have a taxi or trip table with a free-text comment
            column, you can repeat the call on a few rows. Use a model name from the
            official AI_COMPLETE documentation for your region; do not invent one.
          </Text>
          <SqlBlock>
            {"-- Optional. Requires USE AI FUNCTIONS and CORTEX_USER or AI_FUNCTIONS_USER.\n-- Availability depends on region and account.\n\nSELECT AI_SENTIMENT('The ride was late, but the driver was helpful.') AS sentiment;\n\n-- Official current completion function. Replace <model> from official docs.\n-- SELECT AI_COMPLETE('<model>',\n--   'Summarize in one sentence: The passenger waited 12 minutes at the airport.');\n\n-- Legacy names still appear in older materials. Official docs tell you to use\n-- AI_COMPLETE and AI_SENTIMENT for new work:\n-- SELECT SNOWFLAKE.CORTEX.SENTIMENT('The ride was late, but the driver was helpful.');\n\nSHOW TABLES LIKE '%TAXI%';"}
          </SqlBlock>
        </Section>
        <Section heading="Lab 2: Inspect Git objects, but do not create them">
          <Text>
            See whether this account already has API integrations or Git repository
            clones. Then read the commented setup and FETCH syntax above as reference
            only.
          </Text>
          <SqlBlock>
            {"SHOW API INTEGRATIONS;\nSHOW GIT REPOSITORIES;\n\nSELECT CURRENT_ROLE() AS primary_role,\n       CURRENT_SECONDARY_ROLES() AS secondary_roles;\n\n-- Optional session check. Do not leave a shared lab in an unexpected role state:\n-- USE SECONDARY ROLES ALL;\n-- SELECT CURRENT_SECONDARY_ROLES();\n-- USE SECONDARY ROLES NONE;"}
          </SqlBlock>
        </Section>
      </Section>

      <Section heading="Read more in the Snowflake docs" id="docs">
        <LinkCards
          links={[
            {
              title: "Snowflake AI and ML",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/guides-overview-ai-features",
            },
            {
              title: "Snowflake Cortex AI Functions",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/snowflake-cortex/aisql",
            },
            {
              title: "Migrate legacy SNOWFLAKE.CORTEX functions to AI Functions",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/snowflake-cortex/aisql-migrate-legacy-functions",
            },
            {
              title: "Cortex Analyst",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-analyst",
            },
            {
              title: "Cortex Search",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-search/cortex-search-overview",
            },
            {
              title: "About Snowflake Data Clean Rooms",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/cleanrooms/about",
            },
            {
              title: "Using a Git repository in Snowflake",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/developer-guide/git/git-overview",
            },
            {
              title: "Setting up Snowflake to use Git",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/developer-guide/git/git-setting-up",
            },
            {
              title: "CREATE API INTEGRATION",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-api-integration",
            },
            {
              title: "CREATE GIT REPOSITORY",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/create-git-repository",
            },
            {
              title: "USE SECONDARY ROLES",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/sql-reference/sql/use-secondary-roles",
            },
            {
              title: "Trust Center",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/trust-center/overview",
            },
            {
              title: "Getting started with sensitive data classification",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/classify-intro",
            },
            {
              title: "Data Lineage",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/user-guide/ui-snowsight-lineage",
            },
            {
              title: "Snowflake ML",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/developer-guide/snowflake-ml/overview",
            },
            {
              title: "About the Snowflake Native App Framework",
              site: "docs.snowflake.com",
              href: "https://docs.snowflake.com/en/developer-guide/native-apps/native-apps-about",
            },
            {
              title: "SnowPro Core Certification (COF-C03)",
              site: "learn.snowflake.com",
              href: "https://learn.snowflake.com/en/certifications/snowpro-core-c03/",
            },
          ]}
        />
      </Section>

      <Section heading="Continue">
        <Text>
          Recommended next step: take the Lesson 7.5 quiz, then take the Final Mock Exam.
        </Text>
        <LinkCards
          links={[
            {
              title: "Lesson 7.5 quiz: Cortex AI, Data Clean Rooms, and Git Integration",
              site: "Course page",
              href: QUIZ_75,
            },
            {
              title: "Final Mock Exam",
              site: "Course page",
              href: MOCK,
            },
            {
              title: "Lesson 7.4 quiz: Connectivity Review and Cross-Module Exam Traps",
              site: "Course page",
              href: QUIZ_74,
            },
            {
              title: "Lesson 7.4: Connectivity Review and Cross-Module Exam Traps",
              site: "Course page",
              href: LESSON_74,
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
