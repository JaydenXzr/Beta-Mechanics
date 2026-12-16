import { spawnSync } from "node:child_process";
import { cp, mkdir, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "dist");
const files = [
    "index.html", "gallery.html", "cars.html", "guide.html", "contact.html", "test-drive.html", "test1.htm",
    "styles.css", "catalog.css", "redesign.css", "drive3d.css",
    "site.js", "cars-data.js", "racing-master-cars.js", "garage.js", "catalog.js", "car-viewer.js", "drive-models.js", "drive3d.js"
];
const directories = ["assets"];
const errors = [];

async function exists(file) {
    try {
        await stat(file);
        return true;
    } catch {
        return false;
    }
}

function localReference(value) {
    const ref = value.trim().replaceAll("&amp;", "&");
    return ref && !/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(ref) ? ref.split(/[?#]/, 1)[0] : "";
}

async function checkReference(owner, reference, base = root) {
    const ref = localReference(reference);
    if (!ref) return;
    const target = path.resolve(base, decodeURIComponent(ref));
    if (!target.startsWith(root + path.sep) && target !== root) {
        errors.push(`${path.relative(root, owner)} points outside the project: ${reference}`);
        return;
    }
    if (!(await exists(target))) errors.push(`${path.relative(root, owner)} references missing file: ${reference}`);
}

for (const file of files) {
    if (!(await exists(path.join(root, file)))) errors.push(`Required build input is missing: ${file}`);
}
for (const directory of directories) {
    if (!(await exists(path.join(root, directory)))) errors.push(`Required build folder is missing: ${directory}`);
}

for (const htmlFile of files.filter((file) => file.endsWith(".html") || file.endsWith(".htm"))) {
    const source = await readFile(path.join(root, htmlFile), "utf8");
    for (const [, ref] of source.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
        await checkReference(path.join(root, htmlFile), ref);
    }
}

for (const cssFile of files.filter((file) => file.endsWith(".css"))) {
    const source = await readFile(path.join(root, cssFile), "utf8");
    for (const [, ref] of source.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
        await checkReference(path.join(root, cssFile), ref, path.dirname(path.join(root, cssFile)));
    }
}

for (const jsFile of files.filter((file) => file.endsWith(".js"))) {
    const result = spawnSync(process.execPath, ["--check", path.join(root, jsFile)], { encoding: "utf8" });
    if (result.status !== 0) errors.push(`JavaScript syntax error in ${jsFile}: ${(result.stderr || result.stdout).trim()}`);
}

if (errors.length) {
    console.error("Build stopped. Fix these issues first:");
    for (const error of errors) console.error(`- ${error}`);
    process.exitCode = 1;
} else {
    await rm(output, { recursive: true, force: true });
    await mkdir(output, { recursive: true });
    for (const file of files) await cp(path.join(root, file), path.join(output, file));
    for (const directory of directories) await cp(path.join(root, directory), path.join(output, directory), { recursive: true });
    console.log(`Build complete: ${path.relative(root, output)}/`);
    console.log(`Copied ${files.length} site files and ${directories.length} asset directory; local references and JavaScript syntax passed.`);
}
