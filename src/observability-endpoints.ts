export interface ObservabilityEnv {
  OTLP_METRICS_ENDPOINT?: string;
  OTLP_TRACES_ENDPOINT?: string;
  OTLP_ENDPOINT?: string;
  DD_AGENT_HOST?: string;
  APP_NAME?: string;
  API_VERSION?: string;
  DD_ENV?: string;
  [key: string]: string | undefined;
}

export interface ServiceMetadata {
  serviceName: string;
  version: string;
  deploymentEnvironment?: string;
}

const ddAgentGrpcEndpoint = (host: string): string => `http://${host}:4317`;

export function resolveMetricsEndpoint(
  env: ObservabilityEnv,
): string | undefined {
  return (
    env.OTLP_METRICS_ENDPOINT ??
    (env.DD_AGENT_HOST ? ddAgentGrpcEndpoint(env.DD_AGENT_HOST) : undefined) ??
    env.OTLP_ENDPOINT
  );
}

export function resolveTracesEndpoint(
  env: ObservabilityEnv,
): string | undefined {
  return (
    env.OTLP_TRACES_ENDPOINT ??
    (env.DD_AGENT_HOST ? ddAgentGrpcEndpoint(env.DD_AGENT_HOST) : undefined) ??
    env.OTLP_ENDPOINT
  );
}

export function resolveServiceMetadata(
  env: ObservabilityEnv,
  defaultServiceName: string,
): ServiceMetadata {
  const metadata: ServiceMetadata = {
    serviceName: env.APP_NAME ?? defaultServiceName,
    version: env.API_VERSION ?? 'v0.0.1',
  };
  if (env.DD_ENV) {
    metadata.deploymentEnvironment = env.DD_ENV;
  }
  return metadata;
}

export function buildResourceAttributes(
  metadata: ServiceMetadata,
): Record<string, string> {
  const attrs: Record<string, string> = {
    'service.name': metadata.serviceName,
    'service.version': metadata.version,
  };
  if (metadata.deploymentEnvironment) {
    attrs['deployment.environment'] = metadata.deploymentEnvironment;
  }
  return attrs;
}

export function resolveGrpcCredentials(
  endpoint: string | undefined,
): 'insecure' | 'ssl' {
  return endpoint?.startsWith('https://') ? 'ssl' : 'insecure';
}
