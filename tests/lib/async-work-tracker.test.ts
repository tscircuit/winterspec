import test from "ava"
import { AsyncWorkTracker } from "src/lib/async-work-tracker.js"

const withTimeout = async <T>(promise: Promise<T>, ms = 200): Promise<T> => {
  let timeoutId: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error("Timed out waiting for result")),
          ms
        )
      }),
    ])
  } finally {
    if (timeoutId) clearTimeout(timeoutId)
  }
}

test("waitForResult resolves immediately for falsy resolved results", async (t) => {
  const falsyValues = [0, false, "", null, undefined] as const

  for (const value of falsyValues) {
    const tracker = new AsyncWorkTracker<typeof value>()
    tracker.beginAsyncWork()
    tracker.finishAsyncWork(value)

    const result = await withTimeout(tracker.waitForResult())
    t.is(result, value)
  }
})

test("finishAsyncWork updates lastResult before notifying listeners", async (t) => {
  const tracker = new AsyncWorkTracker<string>()
  tracker.beginAsyncWork()

  let resultSeenByListener: Promise<string> | undefined
  tracker.once("result", () => {
    resultSeenByListener = tracker.waitForResult()
  })

  tracker.finishAsyncWork("fresh")

  t.truthy(resultSeenByListener)
  t.is(await withTimeout(resultSeenByListener!), "fresh")
})
