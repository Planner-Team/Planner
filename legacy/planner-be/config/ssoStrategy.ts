import passport from "passport";
import dotenv from "dotenv";
import { NextFunction, Request, Response } from "express";
import { Strategy, SamlConfig as SsoConfig, Profile } from "passport-saml";

dotenv.config();

interface UserProfile extends Profile {
  "http://sso.example.org/claims/windowsaccountname"?: string;
  "http://sso.example.org/claims/UniqueID"?: string;
}

/** Public certificate of the login provider (PEM or base64). Not a secret, but it must be exact. */
const ssoCertificate = process.env.SSO_CERT?.replace(/\\n/g, "\n").trim();

/** How far the clocks of the two servers may differ. A response outside its validity window is rejected. */
const CLOCK_SKEW_MS = 5000;

const buildSsoConfig = (cert: string): SsoConfig => ({
  cert,
  entryPoint: process.env.SSO_ENTRY_POINT,
  issuer: process.env.SERVER_URL,
  callbackUrl: `${process.env.CALLBACK_URL}`,
  authnContext: process.env.SSO_AUTHN_CONTEXT,
  signatureAlgorithm: "sha256",
  identifierFormat: "",
  validateInResponseTo: true,
  acceptedClockSkewMs: CLOCK_SKEW_MS,
  // passReqToCallback:true
});

/** Reads the username and the unique id from a verified login response. */
const readSsoProfile = (
  profile: UserProfile,
  done: (err: any, user: Partial<Express.User>) => void
) => {
  const user: Partial<Express.User> = {
    username: profile["http://sso.example.org/claims/windowsaccountname"],
    uniqueId: profile["http://sso.example.org/claims/UniqueID"] as string,
  };
  return done(null, user);
};

/** Null without a certificate: a login response that cannot be checked is never accepted. */
export const ssoStrategy = ssoCertificate
  ? new Strategy(buildSsoConfig(ssoCertificate), readSsoProfile as any)
  : null;

if (ssoStrategy) passport.use("sso", ssoStrategy);
else console.error("SSO login is off: SSO_CERT is not set");

/** Stops the SSO routes while no certificate is configured. */
export const requireSso = (_req: Request, res: Response, next: NextFunction) =>
  ssoStrategy
    ? next()
    : res.status(503).json({ message: "SSO login is not configured" });

passport.serializeUser(
  (user: Express.User, done: (err: any, user: Express.User) => void) => {
    done(null, user);
  }
);

passport.deserializeUser(
  (user: Express.User, done: (err: any, user: Express.User) => void) => {
    done(null, user);
  }
);

export default passport;
