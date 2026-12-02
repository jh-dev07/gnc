"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Auth = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const api_1 = require("./api");
function Auth({ done, staff = false }) {
    const [mode, set] = (0, react_1.useState)("login"), [message, msg] = (0, react_1.useState)("");
    async function submit(e) {
        const data = (0, api_1.form)(e);
        try {
            const out = await (0, api_1.api)("/" + (mode === "setup" ? "register" : mode), data);
            if (out.recovery) {
                msg("Save your offline recovery key: " + out.recovery);
                set("login");
            }
            else {
                msg("");
                await done();
            }
        }
        catch (err) {
            msg(err.message);
        }
    }
    return ((0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("h2", { children: {
                    login: "Sign in",
                    register: "Create an account",
                    recover: "Recover account",
                    setup: "Create first administrator",
                }[mode] }), (0, jsx_runtime_1.jsxs)("form", { onSubmit: submit, children: [(0, jsx_runtime_1.jsxs)("label", { children: ["Email", (0, jsx_runtime_1.jsx)("input", { name: "email", type: "email", required: true })] }), (0, jsx_runtime_1.jsxs)("label", { children: [mode === "recover" ? "New password" : "Password", (0, jsx_runtime_1.jsx)("input", { name: "password", type: "password", required: true })] }), mode === "recover" && ((0, jsx_runtime_1.jsxs)("label", { children: ["Recovery key", (0, jsx_runtime_1.jsx)("input", { name: "key", required: true })] })), mode === "setup" && ((0, jsx_runtime_1.jsxs)("label", { children: ["Local setup key", (0, jsx_runtime_1.jsx)("input", { name: "setup", required: true })] })), (0, jsx_runtime_1.jsx)("button", { children: "Continue" })] }), (0, jsx_runtime_1.jsx)("div", { className: "links", children: (staff
                    ? ["login", "setup", "recover"]
                    : ["login", "register", "recover"]).map((x) => ((0, jsx_runtime_1.jsx)("button", { onClick: () => {
                        set(x);
                        msg("");
                    }, children: {
                        login: "Sign in",
                        register: "Register",
                        setup: "First admin setup",
                        recover: "Recover password",
                    }[x] }, x))) }), (0, jsx_runtime_1.jsx)("p", { role: "status", children: message })] }));
}
exports.Auth = Auth;
