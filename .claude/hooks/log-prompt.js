#!/usr/bin/env node
'use strict';

// UserPromptSubmit hook: append each submitted prompt to a raw, gitignored
// log (docs/project/CHAT_LOG.raw.md). Must never block the prompt: always
// exit 0 and never write to stdout.

const fs = require('fs');
const path = require('path');

function main() {
  let input = '';
  try {
    input = fs.readFileSync(0, 'utf8');
  } catch (e) {
    return;
  }

  let data;
  try {
    data = JSON.parse(input);
  } catch (e) {
    return;
  }

  const prompt = typeof data.prompt === 'string' ? data.prompt : '';
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const logDir = path.join(root, 'docs', 'project');
  const logPath = path.join(logDir, 'CHAT_LOG.raw.md');
  const timestamp = new Date().toISOString();
  const line = '- ' + timestamp + ': ' + prompt.replace(/\r?\n/g, ' ') + '\n';

  try {
    fs.mkdirSync(logDir, { recursive: true });
    fs.appendFileSync(logPath, line, 'utf8');
  } catch (e) {
    // Never block the prompt on a logging failure.
  }
}

try {
  main();
} catch (e) {
  // Swallow everything; this hook must never fail the prompt.
}

process.exit(0);
