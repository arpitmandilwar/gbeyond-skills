// Turns a failed API call into a message a student can understand.
export function describeApiError(error) {
  const message = error.response?.data?.message;
  if (typeof message === "string" && message) return message;
  if (error.request) {
    return "We could not reach the server. Check that the backend is running and try again.";
  }
  return "Something went wrong. Please try again.";
}

// True when a request was cancelled on purpose (for example when the filters changed).
export const isCanceled = (error) => error?.code === "ERR_CANCELED";