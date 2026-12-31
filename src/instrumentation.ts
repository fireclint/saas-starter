import type { Instrumentation } from "next";

/** Next.js calls this when a page or API route crashes on the server. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reportServerError } = await import("@/lib/tracking/server");
  // Drop everything after "?", which can hold login codes.
  await reportServerError(error, { path: request.path.split("?")[0], route: context.routePath });
};
