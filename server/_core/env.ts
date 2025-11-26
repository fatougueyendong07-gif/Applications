import * as dotenv from "dotenv";

// Charge .env.local en premier (si présent), puis .env en fallback.
// Ceci garantit que les modules qui importent ENV récupèrent des valeurs non vides.
dotenv.config({ path: ".env.local" });
dotenv.config();

export const ENV = {
  // Use default appId for local auth (OAuth/Manus disabled)
  appId: process.env.VITE_APP_ID ?? process.env.APP_ID ?? "local-app-id",
  cookieSecret: process.env.JWT_SECRET ?? "local-jwt-secret-change-in-production",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
};
