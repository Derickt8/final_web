export interface IEnvironment {
  api: {
    port: number;
    timeout: number;
    appUrl: string;
    corsAllowedOrigins: string[];
  };
  jwt: {
    salt: number;
    secret: string;
    expiresIn: number;
  };
  databases: {
    postgres: {
      url?: string;
      host: string;
      port: number;
      username: string;
      password: string;
      database: string;
      schema: string;
      ssl: boolean;
    };
  };
}
