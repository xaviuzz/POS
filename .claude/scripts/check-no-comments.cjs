#!/usr/bin/env node
const ts = require('typescript')
const path = require('path')

const CODE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'])

const ALLOWED_PRAGMA_PATTERNS = [
  /@vitest-environment\b/,
  /eslint-disable/,
  /eslint-enable/,
  /@ts-expect-error\b/,
  /@ts-ignore\b/,
  /@ts-nocheck\b/,
  /@ts-check\b/,
  /prettier-ignore\b/,
  /istanbul ignore\b/,
  /c8 ignore\b/,
  /v8 ignore\b/,
  /^\/\/\/\s*<reference\b/
]

function isAllowedPragma(commentText) {
  return ALLOWED_PRAGMA_PATTERNS.some((pattern) => pattern.test(commentText))
}

function findDisallowedComments(filePath, content) {
  const isJsx = filePath.endsWith('.tsx') || filePath.endsWith('.jsx')
  const languageVariant = isJsx ? ts.LanguageVariant.JSX : ts.LanguageVariant.Standard
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, languageVariant, content)

  const commentTokenKinds = new Set([
    ts.SyntaxKind.SingleLineCommentTrivia,
    ts.SyntaxKind.MultiLineCommentTrivia
  ])

  const found = []
  let token = scanner.scan()
  while (token !== ts.SyntaxKind.EndOfFileToken) {
    if (commentTokenKinds.has(token)) {
      const text = scanner.getTokenText()
      if (!isAllowedPragma(text)) {
        found.push(text.trim())
      }
    }
    token = scanner.scan()
  }
  return [...new Set(found)]
}

function extractWrittenContent(toolName, toolInput) {
  if (toolName === 'Write') return toolInput.content ?? ''
  if (toolName === 'Edit') return toolInput.new_string ?? ''
  return ''
}

function readStdin() {
  return new Promise((resolve, reject) => {
    let data = ''
    process.stdin.on('data', (chunk) => (data += chunk))
    process.stdin.on('end', () => resolve(data))
    process.stdin.on('error', reject)
  })
}

function buildDenyOutput(relPath, comments) {
  const shown = comments.slice(0, 5).map((comment) => `  ${comment}`).join('\n')
  const reason =
    `This repo's CLAUDE.md forbids comments in code. Found in ${relPath}:\n${shown}\n\n` +
    `Move this information into code semantics (naming/structure) or the relevant ` +
    `.scratch/<feature>/spec.md or docs/adr/*.md file, then retry without the comment.`
  return {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: reason
    }
  }
}

async function main() {
  const raw = await readStdin()
  const input = JSON.parse(raw || '{}')
  const toolName = input.tool_name
  const toolInput = input.tool_input || {}
  const filePath = toolInput.file_path

  if (!filePath || (toolName !== 'Write' && toolName !== 'Edit')) {
    return
  }
  if (!CODE_EXTENSIONS.has(path.extname(filePath))) {
    return
  }

  const content = extractWrittenContent(toolName, toolInput)
  if (!content) {
    return
  }

  let comments
  try {
    comments = findDisallowedComments(filePath, content)
  } catch {
    return
  }
  if (comments.length === 0) {
    return
  }

  const relPath = path.relative(process.cwd(), filePath)
  console.log(JSON.stringify(buildDenyOutput(relPath, comments)))
}

main()
