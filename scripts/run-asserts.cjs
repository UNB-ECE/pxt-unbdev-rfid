// Run the control.assert checks in the test files.
//
// `pxt test` compiles test.ts but never executes it, so a wrong assertion
// would still pass CI. This script transpiles the extension's TypeScript
// files and test files (as listed in pxt.json) with the TypeScript compiler
// that ships in pxt-core, then runs them in Node with small stand-ins for the
// micro:bit APIs that the pure helpers touch. Hardware calls in test.ts sit
// inside `if (false)` and never run.
//
// Run after `npx pxt target microbit`:
//     node scripts/run-asserts.cjs
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const tsPath = path.join(root, "node_modules", "pxt-core", "built", "web", "typescript.js");
if (!fs.existsSync(tsPath)) {
    console.error("TypeScript from pxt-core not found. Run `npx pxt target microbit` first.");
    process.exit(2);
}
const ts = require(tsPath);

const manifest = JSON.parse(fs.readFileSync(path.join(root, "pxt.json"), "utf8"));
const files = [...manifest.files, ...(manifest.testFiles || [])].filter(f => f.endsWith(".ts"));
const source = files.map(f => fs.readFileSync(path.join(root, f), "utf8")).join("\n");
const js = ts.transpile(source, { target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.None });

let passed = 0;
const failed = [];
const sandbox = {
    AnalogPin: { P0: 100, P1: 101, P2: 102 },
    DigitalPin: { P0: 100, P1: 101, P2: 102, P8: 108 },
    control: {
        assert(ok, message) {
            if (ok) passed++;
            else failed.push(message);
        },
        inBackground() {},
    },
    basic: { pause() {} },
    pins: { analogReadPin() { return 0; } },
};
sandbox.Math = Object.create(Math);
sandbox.Math.constrain = (value, low, high) => Math.min(Math.max(value, low), high);
sandbox.Math.idiv = (a, b) => Math.trunc(a / b);
vm.createContext(sandbox);
vm.runInContext(js, sandbox, { filename: files.join("+") });

if (passed === 0 && failed.length === 0) {
    console.error("No assertions ran.");
    process.exit(1);
}
if (failed.length) {
    console.error(`${failed.length} assertion(s) failed, ${passed} passed:`);
    failed.forEach(message => console.error(`  - ${message}`));
    process.exit(1);
}
console.log(`All ${passed} assertions pass (${files.join(", ")}).`);
