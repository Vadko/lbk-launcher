import { execSync } from 'node:child_process';
import { sentryVitePlugin } from '@sentry/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'electron-vite';
import path from 'path';
import { normalizePath } from 'vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import { version } from './package.json';
import { settings } from './src/lib/electron-router-dom';

function getRelease(): string {
  try {
    const sha = execSync('git rev-parse --short HEAD', { encoding: 'utf-8' }).trim();
    return `${version}-${sha}`;
  } catch {
    return version;
  }
}

const release = getRelease();

const sentryPlugin = () =>
  sentryVitePlugin({
    authToken: process.env.SENTRY_AUTH_TOKEN,
    org: process.env.SENTRY_ORG,
    project: process.env.SENTRY_PROJECT,
    url: process.env.SENTRY_URL,
    release: {
      name: release,
    },
    silent: !process.env.CI,
  });

export default defineConfig({
  main: {
    define: {
      __SENTRY_RELEASE__: JSON.stringify(release),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    build: {
      sourcemap: true,
      // The licences of what is bundled; the packages themselves stay out of app.asar.
      license: { fileName: 'licenses.md' },
      externalizeDeps: {
        // binarykvparser bundles `long`, which electron-builder drops from app.asar; the rest are ESM-only (bundled-dependencies.test.ts).
        exclude: [
          'got',
          'electron-store',
          'binarykvparser',
          'fast-vdf',
          'resedit',
          'p-timeout',
          'p-memoize',
          'p-limit',
          'p-wait-for',
          'pbf',
        ],
      },
      rollupOptions: {
        input: {
          index: path.resolve(__dirname, 'src/main/index.ts'),
          'db-worker': path.resolve(__dirname, 'src/main/db/db-worker.ts'),
        },
        external: ['better-sqlite3', 'electron-liquid-glass'],
      },
    },
    plugins: [sentryPlugin()],
  },
  preload: {
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    build: {
      sourcemap: true,
      rollupOptions: {
        input: {
          index: path.resolve(__dirname, 'src/preload/index.ts'),
        },
      },
    },
    plugins: [sentryPlugin()],
  },
  renderer: {
    define: {
      __SENTRY_RELEASE__: JSON.stringify(release),
    },
    root: 'src/renderer',
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        '@resources': path.resolve(__dirname, './resources'),
        '@renderer': path.resolve(__dirname, './src/renderer'),
        '@components': path.resolve(__dirname, './src/renderer/components'),
        '@store': path.resolve(__dirname, './src/renderer/store'),
      },
    },
    plugins: [
      react({ compiler: true }),
      nodePolyfills({
        include: ['path', 'stream', 'crypto', 'buffer', 'process'],
        globals: {
          Buffer: true,
          global: true,
          process: true,
        },
      }),
      sentryPlugin(),
    ],
    build: {
      sourcemap: true,
      license: { fileName: 'licenses.md' },
      outDir: path.resolve(__dirname, 'out/renderer'),
      rollupOptions: {
        input: {
          // knip takes a posix dirname here; backslashes hide the renderer on Windows.
          index: normalizePath(path.resolve(__dirname, 'src/renderer/index.html')),
        },
      },
    },
    server: {
      port: settings.port,
      hmr: {
        overlay: true,
      },
    },
  },
});
