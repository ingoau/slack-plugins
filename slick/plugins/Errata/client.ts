// What a note says about the Slack client it was written in.

type PluginInfo = { id: string; running: boolean; startError: string | null; runtimeError: string | null };
type Manager = { bridge?: { loaderVersion?: string }; info?(): PluginInfo[] };

export function clientInfo(
  loader: string,
  manager = (globalThis as { __slickPluginManager?: Manager }).__slickPluginManager,
  page: DOMStringMap = document.documentElement.dataset,
) {
  const plugins = manager?.info?.() ?? [];
  const errors = plugins.flatMap(({ id, startError, runtimeError }) => {
    const error = startError || runtimeError;
    return error ? [[id, error]] : [];
  });
  return {
    client: `Slick ${manager?.bridge?.loaderVersion ?? ''}`.trim(),
    loader,
    slackBuild: page.buildNumber,
    slackCommit: page.versionHash,
    plugins: plugins.filter(({ running }) => running).map(({ id }) => id),
    pluginErrors: Object.fromEntries(errors) as Record<string, string>,
  };
}
