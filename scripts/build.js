const { execFileSync } = require("child_process");
const webpack = require("webpack"),
  path = require("path");
execFileSync(process.execPath, [require.resolve("typescript/bin/tsc")], {
  stdio: "inherit",
});
webpack(
  {
    mode: "production",
    entry: {
      shop: "./build/web/shop/App.js",
      staff: "./build/web/staff/App.js",
    },
    output: { path: path.resolve("public"), filename: "[name].js" },
    optimization: { minimize: false },
  },
  (err, stats) => {
    if (err || stats.hasErrors()) {
      console.error(err || stats.toString());
      process.exitCode = 1;
    }
  },
);
