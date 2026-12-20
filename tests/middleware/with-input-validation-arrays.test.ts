import test from "ava"
import { GlobalSpec } from "src/types/global-spec.js"
import { WinterSpecResponse } from "src/types/web-handler.js"
import { getTestRoute } from "tests/fixtures/get-test-route.js"
import { z } from "zod"

const makeGlobalSpec = (
  supportedArrayFormats: GlobalSpec["supportedArrayFormats"]
): GlobalSpec => ({
  authMiddleware: {},
  supportedArrayFormats,
  beforeAuthMiddleware: [
    async (req, ctx, next) => {
      try {
        return await next(req, ctx)
      } catch (e: any) {
        return Response.json(
          { error_type: e?.constructor?.name ?? "UnknownError" },
          { status: 400 }
        )
      }
    },
  ],
})

test("parses repeated query array params when repeat format is enabled", async (t) => {
  const { axios } = await getTestRoute(t, {
    globalSpec: makeGlobalSpec(["repeat"]),
    routeSpec: {
      auth: "none",
      methods: ["GET"],
      queryParams: z.object({
        tags: z.array(z.string()),
      }),
      jsonResponse: z.object({
        tags: z.array(z.string()),
      }),
    },
    routeFn: (req) => WinterSpecResponse.json({ tags: req.query.tags }),
    routePath: "/items",
  })

  const repeated = await axios.get("/items?tags=alpha&tags=beta", {
    validateStatus: () => true,
  })
  t.is(repeated.status, 200)
  t.deepEqual(repeated.data.tags, ["alpha", "beta"])

  const single = await axios.get("/items?tags=only", {
    validateStatus: () => true,
  })
  t.is(single.status, 200)
  t.deepEqual(single.data.tags, ["only"])
})

test("parses repeated bracket query array params without dropping earlier values", async (t) => {
  const { axios } = await getTestRoute(t, {
    globalSpec: makeGlobalSpec(["brackets"]),
    routeSpec: {
      auth: "none",
      methods: ["GET"],
      queryParams: z.object({
        tags: z.array(z.string()),
      }),
      jsonResponse: z.object({
        tags: z.array(z.string()),
      }),
    },
    routeFn: (req) => WinterSpecResponse.json({ tags: req.query.tags }),
    routePath: "/items",
  })

  const response = await axios.get("/items?tags[]=alpha&tags[]=beta", {
    validateStatus: () => true,
  })
  t.is(response.status, 200)
  t.deepEqual(response.data.tags, ["alpha", "beta"])
})

test("validates and parses repeated query array params for commonParams", async (t) => {
  const { axios } = await getTestRoute(t, {
    globalSpec: makeGlobalSpec(["repeat"]),
    routeSpec: {
      auth: "none",
      methods: ["GET"],
      commonParams: z.object({
        tags: z.array(z.string()),
      }),
      jsonResponse: z.object({
        tags: z.array(z.string()),
      }),
    },
    routeFn: (req) => WinterSpecResponse.json({ tags: req.commonParams.tags }),
    routePath: "/common",
  })

  const repeated = await axios.get("/common?tags=first&tags=second", {
    validateStatus: () => true,
  })
  t.is(repeated.status, 200)
  t.deepEqual(repeated.data.tags, ["first", "second"])

  const disallowedBrackets = await axios.get("/common?tags[]=first", {
    validateStatus: () => true,
  })
  t.is(disallowedBrackets.status, 400)
  t.is(disallowedBrackets.data.error_type, "InvalidQueryParamsError")
})
