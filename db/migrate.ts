import nextEnv from '@next/env';
nextEnv.loadEnvConfig(process.cwd());
const { getDb, getClient } = await import('./index');
const { migrate } = await import('drizzle-orm/libsql/migrator');
await migrate(getDb(), { migrationsFolder: './drizzle' });
console.log('Migrations appliquées.');
getClient().close();
