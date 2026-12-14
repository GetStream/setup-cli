import assert from "node:assert/strict";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import {
  decodeBinary,
  parseVersion,
  platformKey,
  renderConfig,
} from "./cli.ts";

test("platformKey maps the runner onto the manifest's keys", () => {
  assert.equal(platformKey("linux", "x64"), "linux_amd64");
  assert.equal(platformKey("linux", "arm64"), "linux_arm64");
  assert.equal(platformKey("darwin", "x64"), "darwin_amd64");
  assert.equal(platformKey("darwin", "arm64"), "darwin_arm64");
  assert.throws(
    () => platformKey("win32", "x64"),
    /No Stream CLI build for win32 x64; there are builds for linux_amd64, linux_arm64, darwin_amd64, darwin_arm64/,
  );
});

test("parseVersion reads either version line", () => {
  assert.equal(parseVersion("Stream CLI 1.9.1\n"), "1.9.1");
  assert.equal(parseVersion("getstream version 0.1.93"), "0.1.93");
  assert.throws(
    () => parseVersion("something else\n"),
    /Unexpected version output: something else$/,
  );
});

test("renderConfig writes the input as given, with telemetry off unless set", () => {
  assert.equal(renderConfig(""), "telemetry: off\n");
  assert.equal(
    renderConfig("dashboard_url: https://x\n"),
    "dashboard_url: https://x\ntelemetry: off\n",
  );
  assert.equal(
    renderConfig("dashboard_url: https://x"),
    "dashboard_url: https://x\ntelemetry: off\n",
  );
  assert.equal(renderConfig("telemetry: on\n"), "telemetry: on\n");
});

test("decodeBinary unpacks a gzip-encoded download and keeps any other", () => {
  const binary = Buffer.from("\x7fELF binary");
  assert.deepEqual(decodeBinary(gzipSync(binary), "/b"), binary);
  assert.equal(decodeBinary(binary, "/b"), binary);
  assert.throws(
    () => decodeBinary(Buffer.from([0x1f, 0x8b, 0x00]), "/b"),
    /The download of \/b is not a valid gzip file/,
  );
  assert.throws(
    () => decodeBinary(gzipSync(Buffer.alloc(101 * 1024 * 1024)), "/b"),
    /The download of \/b unpacks to more than 104857600 bytes/,
  );
});
