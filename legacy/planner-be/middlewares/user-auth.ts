import domainAuthMiddleware from "express-ntlm";

export function domainAuth(req: any, res: any, next: any) {
  domainAuthMiddleware({
    domain: "example.local",
    domaincontroller: [
      "ldap://dc01.example.local",
      "ldap://dc02.example.local",
      "ldap://dc03.example.local",
      "ldap://dc04.example.local",
    ],

    badrequest: (req: any, res: any) => {
      res.status(400);
      next();
    },
    internalservererror: (req: any, res: any) => {
      res.status(500);
      next();
    },
    forbidden: (req: any, res: any) => {
      res.status(403);
      next();
    },
    prefix: "domain-auth",
    debug: function (...args: any[]) {
      console.debug(...args);
    },
  })(req, res, () => {
    if (req.ntlm != null) {
      req.domainUser = {
        username: req.ntlm.UserName,
        domain: req.ntlm.DomainName,
        workstation: req.ntlm.Workstation,
        authenticated: req.ntlm.Authenticated,
      };
      delete req.ntlm;
    }

    next();
  });
}
