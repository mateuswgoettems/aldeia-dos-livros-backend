import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-grpc';
import * as grpc from '@grpc/grpc-js';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-grpc';
import {
  AggregationTemporality,
  MeterProvider,
  MetricReader,
  PeriodicExportingMetricReader,
} from '@opentelemetry/sdk-metrics';
import { PrometheusExporter } from '@opentelemetry/exporter-prometheus';
import { HostMetrics } from '@opentelemetry/host-metrics';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { NestInstrumentation } from '@opentelemetry/instrumentation-nestjs-core';
import { PrismaInstrumentation } from '@prisma/instrumentation';
import { GraphQLInstrumentation } from '@opentelemetry/instrumentation-graphql';
import { Resource } from '@opentelemetry/resources';
import {
  diag,
  DiagConsoleLogger,
  DiagLogLevel,
  metrics,
} from '@opentelemetry/api';
import {
  buildResourceAttributes,
  resolveGrpcCredentials,
  resolveMetricsEndpoint,
  resolveServiceMetadata,
  resolveTracesEndpoint,
} from './observability-endpoints';

const diagLevel =
  process.env.OTEL_LOG_LEVEL === 'debug'
    ? DiagLogLevel.DEBUG
    : DiagLogLevel.NONE;
diag.setLogger(new DiagConsoleLogger(), diagLevel);

const { serviceName, version, deploymentEnvironment } = resolveServiceMetadata(
  process.env,
  'aldeia-dos-livros',
);

const tracesEndpoint = resolveTracesEndpoint(process.env);
const metricsEndpoint = resolveMetricsEndpoint(process.env);

const prometheusEnabled = process.env.PROMETHEUS_METRICS_ENABLED === 'true';
const otlpMetricsEnabled = process.env.OTLP_METRICS_ENABLED === 'true';

const resource = new Resource(
  buildResourceAttributes({ serviceName, version, deploymentEnvironment }),
);

export let prometheusExporter: PrometheusExporter | null = null;

const readers: MetricReader[] = [];

if (prometheusEnabled) {
  prometheusExporter = new PrometheusExporter({ preventServerStart: true });
  readers.push(prometheusExporter as unknown as MetricReader);
}

if (otlpMetricsEnabled && metricsEndpoint) {
  readers.push(
    new PeriodicExportingMetricReader({
      exporter: new OTLPMetricExporter({
        url: metricsEndpoint,
        temporalityPreference: AggregationTemporality.DELTA,
      }),
      exportIntervalMillis: 15_000,
    }),
  );
}

export const meterProvider = new MeterProvider({ resource, readers });
metrics.setGlobalMeterProvider(meterProvider);

try {
  new HostMetrics({ meterProvider, name: serviceName }).start();
} catch {
  // HostMetrics failing must never prevent the service from starting
}

process.env.OTEL_METRICS_EXPORTER = 'none';

const grpcCredentials =
  resolveGrpcCredentials(tracesEndpoint) === 'ssl'
    ? grpc.credentials.createSsl()
    : grpc.credentials.createInsecure();

const sdk = new NodeSDK({
  traceExporter: new OTLPTraceExporter({
    url: tracesEndpoint,
    credentials: grpcCredentials,
  }),
  instrumentations: [
    new HttpInstrumentation({
      ignoreIncomingRequestHook: (req) => {
        const url = req.url || '';
        return url.includes('/health') || url.includes('/metrics');
      },
    }),
    new ExpressInstrumentation(),
    new NestInstrumentation(),
    new PrismaInstrumentation(),
    new GraphQLInstrumentation({ mergeItems: true }),
  ],
  resource,
});

sdk.start();

export const shutdownAll = async (): Promise<void> => {
  await Promise.all([sdk.shutdown(), meterProvider.shutdown()]);
};
