import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function resolveGitCommitSha(): string {
  const envSha = (process.env.GITHUB_SHA || '').trim();
  if (envSha) return envSha.slice(0, 12);
  try {
    return execSync('git rev-parse --short=12 HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return 'local-dev';
  }
}

const buildInfo = {
  app: 'guild-base',
  version: '1.0.0',
  commitSha: resolveGitCommitSha(),
  buildTimestamp: new Date().toISOString(),
  expectedMigration: '019_idempotency_payload_binding',
};

function guildBuildIdentityPlugin(): Plugin {
  return {
    name: 'guild-build-identity',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      if (fs.existsSync(distDir)) {
        fs.writeFileSync(
          path.join(distDir, 'build-info.json'),
          JSON.stringify(buildInfo, null, 2) + '\n',
          'utf8',
        );
      }
    },
  };
}

export default defineConfig({
  base: './',
  define: {
    __GUILD_BUILD_INFO__: JSON.stringify(buildInfo),
  },
  plugins: [react(), tailwindcss(), guildBuildIdentityPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-supabase': ['@supabase/supabase-js'],
        },
      },
    },
  },
});
