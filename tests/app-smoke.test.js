import test from "node:test";
import assert from "node:assert/strict";

import { Storage } from "../js/storage.js";
import { createDemoState } from "../js/demo-data.js";

test("import-style migration keeps state shape stable", () => {
  const storage = new Storage("journey.test");
  const migrated = storage.migrate(createDemoState());

  assert.ok(Array.isArray(migrated.tasks));
  assert.ok(Array.isArray(migrated.categories));
  assert.equal(typeof migrated.dayLogs, "object");
  assert.equal(typeof migrated.settings, "object");
});
