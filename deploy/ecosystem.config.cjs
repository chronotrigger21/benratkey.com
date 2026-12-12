// PM2 processes for benratkey.com's API on the VPS (deploy/DEPLOY.md, "The API"). A copy sits at
// <tree>/ecosystem.config.cjs; the first CI deploy starts the process from it (bin/receive-api) and
// later deploys restart it. Settings and secrets live in <tree>/shared/.env, readable only by ubuntu.
module.exports = {
  apps: [
    {
      name: 'benratkey-api-next',
      cwd: '/var/www/benratkey-api-next/current',
      script: 'server.js',
      interpreter: 'node',
      node_args: '--disable-warning=ExperimentalWarning',
      env: { NODE_ENV: 'production', BR_ENV_FILE: '/var/www/benratkey-api-next/shared/.env' },
      max_memory_restart: '150M',
    },
    // Production ('benratkey-api', /var/www/benratkey-api, port 3007) arrives at launch (step 7).
  ],
};
