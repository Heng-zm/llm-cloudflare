// Scopes each captured section's stylesheet to its page wrapper.
// - Keeps @font-face and @keyframes global (keyframe names get a folder prefix)
// - Wraps everything else in @scope (.<folder>-root)
// - Rewrites html / body / :root selectors to :scope
// - Adds wrapper isolation and restores list defaults
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';

const here = path.dirname(fileURLToPath(import.meta.url));
const sectionsDir = path.resolve(here, '../src/sections');

function walkCss(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkCss(full));
    else if (entry.name.endsWith('.css')) out.push(full);
  }
  return out;
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function rewriteSelector(selector) {
  return selectorParser((selectors) => {
    selectors.walk((node) => {
      if (node.type === 'tag' && /^(html|body)$/i.test(node.value)) {
        const replacement = selectorParser.pseudo({ value: ':scope' });
        node.replaceWith(replacement);
      } else if (node.type === 'pseudo' && node.value === ':root') {
        node.value = ':scope';
      }
    });
  }).processSync(selector);
}

let changed = 0;
for (const folder of fs.readdirSync(sectionsDir).sort()) {
  const folderDir = path.join(sectionsDir, folder);
  if (!fs.statSync(folderDir).isDirectory()) continue;
  const prefix = folder.replace(/[^a-zA-Z0-9_-]/g, '-');
  for (const file of walkCss(folderDir)) {
    const source = fs.readFileSync(file, 'utf8');
    if (source.includes(`@scope (.${prefix}-root)`)) continue; // already processed

    const root = postcss.parse(source);
    const globalNodes = [];
    const scopedNodes = [];
    const keyframeNames = new Map();

    for (const node of root.nodes) {
      if (
        node.type === 'atrule' &&
        (node.name === 'keyframes' || node.name === '-webkit-keyframes')
      ) {
        const oldName = node.params.trim();
        const newName = `${prefix}-${oldName}`;
        node.params = newName;
        keyframeNames.set(oldName, newName);
        globalNodes.push(node.clone());
      } else if (node.type === 'atrule' && node.name === 'font-face') {
        globalNodes.push(node.clone());
      } else {
        scopedNodes.push(node.clone());
      }
    }

    const scoped = postcss.root();
    for (const node of scopedNodes) scoped.append(node);

    scoped.walkRules((rule) => {
      rule.selector = rewriteSelector(rule.selector);
    });

    if (keyframeNames.size) {
      scoped.walkDecls((decl) => {
        if (!/^(-webkit-)?animation(-name)?$/i.test(decl.prop)) return;
        let value = decl.value;
        for (const [oldName, newName] of keyframeNames) {
          value = value.replace(
            new RegExp(`(?<![\\w-])${escapeRegExp(oldName)}(?![\\w-])`, 'g'),
            newName
          );
        }
        decl.value = value;
      });
    }

    const out = postcss.root();
    out.append(
      postcss.parse(
        `.${prefix}-root { isolation: isolate; }\n` +
          `:where(.${prefix}-root) :where(ol, ul) { list-style: revert; margin: revert; padding: revert; }\n`
      )
    );
    for (const node of globalNodes) out.append(node);

    const scope = postcss.atRule({ name: 'scope', params: `(.${prefix}-root)` });
    for (const node of scoped.nodes) scope.append(node.clone());
    out.append(scope);

    fs.writeFileSync(file, out.toString());
    changed += 1;
    console.log('scoped', path.relative(sectionsDir, file));
  }
}
console.log(`done, ${changed} files updated`);
