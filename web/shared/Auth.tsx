import React, { useState } from "react";
import { api, form } from "./api";
export function Auth({ done, staff = false }: any) {
  const [mode, set] = useState("login"),
    [message, msg] = useState("");
  async function submit(e: any) {
    const data = form(e);
    try {
      const out = await api("/" + (mode === "setup" ? "register" : mode), data);
      if (out.recovery) {
        msg("Save your offline recovery key: " + out.recovery);
        set("login");
      } else {
        msg("");
        await done();
      }
    } catch (err) {
      msg(err.message);
    }
  }
  return (
    <section>
      <h2>
        {
          {
            login: "Sign in",
            register: "Create an account",
            recover: "Recover account",
            setup: "Create first administrator",
          }[mode]
        }
      </h2>
      <form onSubmit={submit}>
        <label>
          Email
          <input name="email" type="email" required />
        </label>
        <label>
          {mode === "recover" ? "New password" : "Password"}
          <input name="password" type="password" required />
        </label>
        {mode === "recover" && (
          <label>
            Recovery key
            <input name="key" required />
          </label>
        )}
        {mode === "setup" && (
          <label>
            Local setup key
            <input name="setup" required />
          </label>
        )}
        <button>Continue</button>
      </form>
      <div className="links">
        {(staff
          ? ["login", "setup", "recover"]
          : ["login", "register", "recover"]
        ).map((x) => (
          <button
            key={x}
            onClick={() => {
              set(x);
              msg("");
            }}
          >
            {
              {
                login: "Sign in",
                register: "Register",
                setup: "First admin setup",
                recover: "Recover password",
              }[x]
            }
          </button>
        ))}
      </div>
      <p role="status">{message}</p>
    </section>
  );
}
