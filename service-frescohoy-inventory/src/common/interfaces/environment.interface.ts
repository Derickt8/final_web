export interface IEnvironment {
  api: {
    port: number;
    timeout: number;
    appUrl: string;
    privateKey: string;
    certificateSsl: string;
    corsAllowedOrigins: string[];
  };
  jwt: {
    salt: number;
    secret: string;
    expiresIn: number;
  };
  databases: {
    postgres: {
      dialect: string;
      host: string;
      port: number;
      username: string;
      password: string;
      schema: string;
      database: string;
      activeSsl: string;
      caSsl: string;
    };
  };
  settings: {
    defaultCompanyId: string;
    defaultCustomerId: string;
  };
}
