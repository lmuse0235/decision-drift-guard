// Decision Drift Guard — Jira issue panel (UI Kit, render: native).
import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconciler, {
  Badge,
  Button,
  Heading,
  Inline,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Strong,
  Text,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const VERDICT = {
  ready: { label: 'READY', appearance: 'success' },
  'ready-with-warnings': { label: 'READY WITH WARNINGS', appearance: 'inprogress' },
  'not-ready': { label: 'NOT READY', appearance: 'removed' },
  done: { label: 'DONE', appearance: 'success' },
};

const SEVERITY_APPEARANCE = {
  critical: 'removed',
  warning: 'inprogress',
  info: 'default',
};

const App = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await invoke('getDriftReport'));
    } catch (err) {
      setData({ error: err.message || 'Could not run the drift check.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) {
    return (
      <Stack space="space.100">
        <Inline space="space.100" alignBlock="center">
          <Spinner />
          <Text>Checking this issue against its decision documents…</Text>
        </Inline>
      </Stack>
    );
  }

  if (!data || data.error) {
    return (
      <Stack space="space.100">
        <SectionMessage appearance="error">
          <Text>{data?.error || 'Something went wrong.'}</Text>
        </SectionMessage>
        <Button onClick={load}>Retry</Button>
      </Stack>
    );
  }

  const { report, documents } = data;
  const verdict = VERDICT[report.verdict] || VERDICT['not-ready'];

  return (
    <Stack space="space.150">
      <Inline space="space.100" alignBlock="center">
        <Heading as="h3">Release readiness</Heading>
        <Badge max={100}>{report.score}</Badge>
        <Text>/ 100 · grade {report.grade}</Text>
        <Lozenge appearance={verdict.appearance}>{verdict.label}</Lozenge>
      </Inline>

      <Text>
        {report.metrics.readableDocumentCount} of {report.metrics.documentCount}{' '}
        linked decision document(s) readable ·{' '}
        {report.metrics.acceptanceCriteriaCount} acceptance criteria
        {report.metrics.termCoverage !== null
          ? ` · ${report.metrics.termCoverage}% scope-term coverage`
          : ''}
        {report.metrics.daysSinceDocUpdate !== null
          ? ` · decision updated ${report.metrics.daysSinceDocUpdate} day(s) ago`
          : ''}
      </Text>

      {documents.length > 0 && (
        <Stack space="space.050">
          <Heading as="h4">Linked decision documents</Heading>
          {documents.map((doc) => (
            <Text key={doc.url || doc.title}>
              {doc.readable ? '✓' : '⚠'} {doc.title}
              {doc.readable ? '' : ' (could not be read — connect the app to Confluence)'}
            </Text>
          ))}
        </Stack>
      )}

      {report.findings.length === 0 ? (
        <SectionMessage appearance="success">
          <Text>
            No drift found. This issue and its decision document agree — ship
            with confidence.
          </Text>
        </SectionMessage>
      ) : (
        <Stack space="space.100">
          <Heading as="h4">Drift findings</Heading>
          {report.findings.map((finding) => (
            <Stack key={finding.code + finding.title} space="space.050">
              <Inline space="space.075" alignBlock="center">
                <Lozenge appearance={SEVERITY_APPEARANCE[finding.severity]}>
                  {finding.severity.toUpperCase()}
                </Lozenge>
                <Text>
                  <Strong>{finding.title}</Strong> (−{finding.deduction})
                </Text>
              </Inline>
              <Text>{finding.detail}</Text>
              <Text>Fix: {finding.recommendation}</Text>
            </Stack>
          ))}
        </Stack>
      )}

      {report.positives.length > 0 && (
        <Stack space="space.050">
          <Heading as="h4">What looks good</Heading>
          {report.positives.map((positive) => (
            <Text key={positive}>✓ {positive}</Text>
          ))}
        </Stack>
      )}

      <Inline space="space.100" alignBlock="center">
        <Button onClick={load} isDisabled={loading}>
          {loading ? 'Re-checking…' : 'Re-run check'}
        </Button>
        <Text>Checked {new Date(report.checkedAt).toLocaleString()}</Text>
      </Inline>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
