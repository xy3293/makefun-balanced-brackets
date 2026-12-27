'use strict';

const fs = require('node:fs');
const path = require('node:path');

const LF = 10;
const LPAREN = 40;
const RPAREN = 41;
const LBRACKET = 91;
const RBRACKET = 93;
const LBRACE = 123;
const RBRACE = 125;

// 0 = ignore, 1 = '(', 2 = '[', 3 = '{', 4 = ')', 5 = ']', 6 = '}', 7 = LF
const ACTION = new Uint8Array(256);
ACTION[LPAREN] = 1;
ACTION[LBRACKET] = 2;
ACTION[LBRACE] = 3;
ACTION[RPAREN] = 4;
ACTION[RBRACKET] = 5;
ACTION[RBRACE] = 6;
ACTION[LF] = 7;

function main() {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

  const entries = fs.readdirSync(inputDir);
  const inFile = entries.find((name) => name.endsWith('.in'));
  if (!inFile) {
    throw new Error(`No .in file found in ${inputDir}`);
  }

  const id = inFile.slice(0, -3);
  const inPath = path.join(inputDir, inFile);
  const outPath = path.join(outputDir, `${id}.out`);

  const buf = fs.readFileSync(inPath);
  const len = buf.length;

  let stack = new Uint8Array(65536);
  let top = 0;
  let ok = true;

  let out = Buffer.allocUnsafe(len === 0 ? 0 : Math.max(65536, 1 << 20));
  let outPos = 0;

  function growStack() {
    const next = new Uint8Array(stack.length * 2);
    next.set(stack);
    stack = next;
  }

  function growOut() {
    const next = Buffer.allocUnsafe(Math.max(65536, out.length * 2));
    out.copy(next, 0, 0, outPos);
    out = next;
  }

  function emit(balanced) {
    if (outPos + 6 > out.length) {
      growOut();
    }
    if (balanced) {
      out[outPos++] = 116; // t
      out[outPos++] = 114; // r
      out[outPos++] = 117; // u
      out[outPos++] = 101; // e
      out[outPos++] = LF;
    } else {
      out[outPos++] = 102; // f
      out[outPos++] = 97;  // a
      out[outPos++] = 108; // l
      out[outPos++] = 115; // s
      out[outPos++] = 101; // e
      out[outPos++] = LF;
    }
  }

  // UTF-8 guarantees ASCII bytes (< 0x80) never appear inside multi-byte sequences.
  const action = ACTION;
  for (let i = 0; i < len; i++) {
    switch (action[buf[i]]) {
      case 0:
        break;
      case 1:
        if (ok) {
          if (top === stack.length) growStack();
          stack[top++] = RPAREN;
        }
        break;
      case 2:
        if (ok) {
          if (top === stack.length) growStack();
          stack[top++] = RBRACKET;
        }
        break;
      case 3:
        if (ok) {
          if (top === stack.length) growStack();
          stack[top++] = RBRACE;
        }
        break;
      case 4:
        if (ok && (top === 0 || stack[--top] !== RPAREN)) {
          ok = false;
        }
        break;
      case 5:
        if (ok && (top === 0 || stack[--top] !== RBRACKET)) {
          ok = false;
        }
        break;
      case 6:
        if (ok && (top === 0 || stack[--top] !== RBRACE)) {
          ok = false;
        }
        break;
      case 7:
        emit(ok && top === 0);
        top = 0;
        ok = true;
        break;
    }
  }

  if (len > 0 && buf[len - 1] !== LF) {
    emit(ok && top === 0);
  }

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  fs.writeFileSync(outPath, out.subarray(0, outPos));
}

main();
