import passport from "passport";
import dotenv from "dotenv";
import { Strategy, SamlConfig as SsoConfig, Profile } from "passport-saml";

dotenv.config();

interface UserProfile extends Profile {
  "http://sso.example.org/claims/windowsaccountname"?: string;
  "http://sso.example.org/claims/UniqueID"?: string;
}

const ssoConfig: SsoConfig = {
  entryPoint: process.env.SSO_ENTRY_POINT,
  issuer: process.env.SERVER_URL,
  callbackUrl: `${process.env.CALLBACK_URL}`,
  authnContext: process.env.SSO_AUTHN_CONTEXT as unknown as string[],
  cert: process.env.SSO_CERT ?? "local-dev-placeholder",
  signatureAlgorithm: "sha256",
  identifierFormat: "",
  validateInResponseTo: true,
  acceptedClockSkewMs: -1,
  // passReqToCallback:true
};

export const ssoStrategy = new Strategy(
  ssoConfig,
  (
    profile: UserProfile,
    done: (err: any, user: Partial<Express.User>) => void
  ) => {
    const user: Partial<Express.User> = {
      username:
        profile[
          "http://sso.example.org/claims/windowsaccountname"
        ],
      uniqueId: profile["http://sso.example.org/claims/UniqueID"] as string,
    };
    return done(null, user);
  }
);

passport.use("sso", ssoStrategy as unknown as passport.Strategy);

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
