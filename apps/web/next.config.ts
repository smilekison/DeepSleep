import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';

const { version } = JSON.parse(readFileSync(path.join(__dirname, 'package.json'), 'utf8')) as { version: string };

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Small self-contained server output for the Docker image; the repo root is the tracing root
  // because the dashboard imports the shared @deepsleep/domain workspace package.
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '../..'),
  env: { NEXT_PUBLIC_APP_VERSION: version },
};

export default nextConfig;
