import express from "express";
import crypto from "crypto";
import session from "express-session";
const app = express();

app.use(
  session({
    secret: "uma-chave-secreta-para-desenvolvimento",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // HTTP em ambiente local
      httpOnly: true,
      maxAge: 1000 * 60 * 10, // 10 minutos
    },
  }),
);

app.get("/login", (req, res) => {
  const nonce = crypto.randomBytes(16).toString("base64");
  const state = crypto.randomBytes(16).toString("base64");

  req.session.nonce = nonce;
  req.session.state = state;
  req.session.save();

  const loginParams = new URLSearchParams({
    client_id: "fullcycle-client",
    redirect_uri: "http://localhost:3000/callback",
    response_type: "code",
    scope: "openid",
    nonce,
    state,
  });

  const url =
    `http://localhost:8080/realms/Full-realm/protocol/openid-connect/auth` +
    `?${loginParams.toString()}`;

  console.log(url);
  res.redirect(url);
});

app.get("/callback", async (req, res) => {
  console.log(req.query);

  if (req.query.state !== req.session.state) {
    return res.status(401).json({ error: "Unauthenticated" });
  }

  const bodyParams = new URLSearchParams({
    client_id: "fullcycle-client",
    grant_type: "authorization_code",
    code: req.query.code as string,
    redirect_uri: "http://localhost:3000/callback",
  });

  const url = new URL(
    "http://host.docker.internal:8080/realms/Full-realm/protocol/openid-connect/token",
  );

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: bodyParams.toString(),
  });

  const result = await response.json();

  console.log(result);
  res.json(result);
});

app.listen(3000, () => {
  console.log("Server is running on port 3000");
});
