import assert from "node:assert/strict";
import { test } from "node:test";
import { isInApp } from "../lib/inapp.mjs";

const ios = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const android = "Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko)";

test("앱 안 브라우저만 골라낸다", () => {
  for (const ua of [
    `${ios} Mobile/15E148 KAKAOTALK 11.0.0`,
    `${ios} Mobile/15E148 Instagram 300.0`,
    `${ios} Mobile/15E148`,
    `${android.replace("SM-S921N", "SM-S921N; wv")} Version/4.0 Chrome/130.0 Mobile Safari/537.36`,
  ]) assert.equal(isInApp(ua), true, ua);
  for (const ua of [
    `${ios} Version/18.0 Mobile/15E148 Safari/604.1`,
    `${ios} CriOS/130.0 Mobile/15E148 Safari/604.1`,
    `${android} Chrome/130.0 Mobile Safari/537.36`,
  ]) assert.equal(isInApp(ua), false, ua);
});
