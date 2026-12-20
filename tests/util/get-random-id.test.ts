import test from "ava"
import { getRandomId } from "src/util/get-random-id.js"

test("getRandomId returns empty string for non-positive or non-finite lengths and floors fractional lengths", (t) => {
  t.is(getRandomId(0), "")
  t.is(getRandomId(-1), "")
  t.is(getRandomId(Number.NaN), "")
  t.is(getRandomId(Number.POSITIVE_INFINITY), "")
  t.is(getRandomId(Number.NEGATIVE_INFINITY), "")

  const fractional = getRandomId(5.8)
  t.is(fractional.length, 5)
  t.regex(fractional, /^[a-z]{5}$/)

  const exact = getRandomId(16)
  t.is(exact.length, 16)
  t.regex(exact, /^[a-z]{16}$/)
})
