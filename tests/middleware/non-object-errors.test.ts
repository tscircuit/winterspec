import test from "ava"
import { createWithDefaultExceptionHandling } from "src/middleware/with-default-exception-handling.js"
import { withRequestLogging } from "src/middleware/with-request-logging.js"
import type { WinterSpecRequest } from "src/types/web-handler.js"

const createMockRequest = (url = "http://localhost/test") =>
  new Request(url, { method: "GET" }) as unknown as WinterSpecRequest

test("withDefaultExceptionHandling handles thrown non-object values", async (t) => {
  const errorLogs: unknown[][] = []
  const middleware = createWithDefaultExceptionHandling({ coloredLogs: false })

  for (const thrown of [null, undefined, "plain string error"]) {
    const response = await middleware(
      createMockRequest(),
      {
        logger: {
          debug: () => {},
          info: () => {},
          warn: () => {},
          error: (...args: unknown[]) => {
            errorLogs.push(args)
          },
        },
      } as any,
      async () => {
        throw thrown
      }
    )

    t.true(response instanceof Response)
    if (!(response instanceof Response)) return
    t.is(response.status, 500)
    const body = await response.json()
    t.is(body.message, "Internal server error")
  }

  t.is(errorLogs.length, 3)
  t.true(String(errorLogs[0][0]).includes("null"))
  t.true(String(errorLogs[1][0]).includes("undefined"))
  t.true(String(errorLogs[2][0]).includes("plain string error"))
})

test("withRequestLogging logs and rethrows null/undefined errors without crashing", async (t) => {
  const infoLogs: unknown[][] = []
  const logger = {
    debug: () => {},
    info: (...args: unknown[]) => {
      infoLogs.push(args)
    },
    warn: () => {},
    error: () => {},
  }

  let caughtNull: unknown = Symbol("not-thrown")
  try {
    await withRequestLogging(
      createMockRequest(),
      { logger } as any,
      async () => {
        throw null
      }
    )
  } catch (err) {
    caughtNull = err
  }

  t.is(caughtNull, null)
  t.true(infoLogs.some((args) => String(args[0]).includes("ERROR null")))
})
