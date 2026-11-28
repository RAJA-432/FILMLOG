process.env.NODE_ENV = "test";
process.env.DATABASE_URL ??= "mysql://root:root@127.0.0.1:3306/filmlog";
process.env.CORS_ORIGIN ??= "http://localhost:5173";
process.env.JWT_ACCESS_SECRET ??= "test-access-secret-at-least-32-characters";
process.env.JWT_REFRESH_SECRET ??= "test-refresh-secret-at-least-32-chars";
process.env.COOKIE_SECURE = "false";
process.env.LOG_LEVEL = "silent";
