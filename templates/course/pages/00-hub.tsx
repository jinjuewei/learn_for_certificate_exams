import { Page, Section, Text, Callout } from "grok/canvas";

export default function CourseHub() {
  return (
    <Page
      title="New Course Hub"
      summary="Replace this page and add lessons under pages/. Register the course in courses.json."
      width="column"
    >
      <Section heading="Getting started">
        <Text>
          Import shared UI from <code>grok/canvas</code>. For course-only
          widgets, put them in <code>components/</code> and import with{" "}
          <code>course-local/…</code> or a relative path.
        </Text>
        <Callout tone="info" lead="Next">
          Add more pages under <code>pages/</code>, list them in{" "}
          <code>manifest.json</code>, then run <code>npm run build</code>.
        </Callout>
      </Section>
    </Page>
  );
}
