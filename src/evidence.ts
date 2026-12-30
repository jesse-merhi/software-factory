import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { lstatSync, readFileSync } from "node:fs"
import { join } from "node:path"

function linksToGuide(markdown: string) {
  const links = new Map<string, string>()
  Bun.markdown.render(markdown, {
    link(label, { href }) {
      if (label.trim() && href.startsWith("FLOWS.md#")) links.set(href, label)
    },
  })
  return links
}

function followLink(guide: string, href: string, label: string) {
  const fragment = href.slice("FLOWS.md#".length)
  const headings = new Map<string, string>()
  Bun.markdown.render(guide, {
    heading(text, { id }) {
      if (id) headings.set(id, text)
    },
  }, { headings: { ids: true } })
  const heading = headings.get(fragment)
  if (heading !== "Respond to a rejected change") {
    throw new Error(`Unexpected destination for ${href}: ${heading ?? "no matching heading"}`)
  }
  return `Local Markdown render: README.md → "${label}" → ${href} → heading "${heading}". The original README had no link to this fragment.`
}

export function inspectChange(root: string, base: string, proof: "document" | "link") {
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })
  const files = [
    ...git("diff", "--name-only", "--no-renames", "-z", base, "--").split("\0"),
    ...git("ls-files", "--others", "--exclude-standard", "-z").split("\0"),
  ].filter(Boolean)
  const head = git("rev-parse", "HEAD").trim()
  const diff = git("diff", "--no-ext-diff", "--no-textconv", base, "--", "README.md")
  git("diff", "--check", base, "--", "README.md")
  const read = (file: string) => {
    const path = join(root, file)
    if (!lstatSync(path).isFile()) throw new Error(`Expected a regular file: ${file}`)
    return readFileSync(path, "utf8")
  }
  const readme = read("README.md")
  const guide = read("FLOWS.md")
  const before = linksToGuide(git("show", `${base}:README.md`))
  const added = [...linksToGuide(readme)].filter(([href]) => !before.has(href))
  const link = added[0]
  if (!link || added.length !== 1) throw new Error("Expected one new README link to a FLOWS.md section")
  if (!guide.trim()) throw new Error("FLOWS.md is empty")

  // A README-only policy makes these the only admissible working tree inputs.
  const revision = createHash("sha256").update(JSON.stringify({ base, head, readme, guide, diff, files })).digest("hex")
  return {
    revision, files, diff,
    checks: ["README whitespace passed", "One new section link in README", "FLOWS.md is readable"],
    evidence: proof === "link" ? followLink(guide, ...link) : "Opened FLOWS.md and read a nonempty document.",
  }
}
