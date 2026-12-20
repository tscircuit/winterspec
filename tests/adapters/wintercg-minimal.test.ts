import test from "ava"
import { addFetchListener } from "src/adapters/wintercg-minimal.js"

test("addFetchListener calls fetchEvent.respondWith synchronously with response promise", async (t) => {
  const originalAddEventListener = globalThis.addEventListener
  let registeredListener: ((event: any) => unknown) | undefined

  globalThis.addEventListener = ((type: string, listener: any) => {
    if (type === "fetch") {
      registeredListener = listener
    }
  }) as any

  try {
    addFetchListener({
      makeRequest: async () => new Response("ok", { status: 200 }),
    } as any)

    t.truthy(registeredListener)

    let respondWithCalledSynchronously = false
    let respondWithArg: unknown

    registeredListener!({
      request: new Request("http://localhost/health"),
      respondWith: (arg: unknown) => {
        respondWithCalledSynchronously = true
        respondWithArg = arg
      },
    })

    t.true(respondWithCalledSynchronously)
    const response = await (respondWithArg as Promise<Response>)
    t.is(response.status, 200)
    t.is(await response.text(), "ok")
  } finally {
    globalThis.addEventListener = originalAddEventListener
  }
})
