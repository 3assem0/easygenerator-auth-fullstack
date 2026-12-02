import { MongoMemoryServer } from 'mongodb-memory-server';

/**
 * Runs before any test file is loaded. The environment must be set here, not in
 * `beforeAll`: `ConfigModule.forRoot()` reads it as soon as AppModule is imported.
 */
export default async function globalSetup(): Promise<void> {
  const mongo = await MongoMemoryServer.create();
  (globalThis as { __MONGO__?: MongoMemoryServer }).__MONGO__ = mongo;

  process.env.NODE_ENV = 'test';
  process.env.MONGODB_URI = mongo.getUri('auth-e2e');
  process.env.JWT_SECRET = 'e2e-secret-that-is-at-least-32-characters-long';
  process.env.JWT_EXPIRES_IN = '3600';
  process.env.CORS_ORIGIN = 'http://localhost:5173';
}
