/**
 * Extracts a human-readable message from an axios error, preferring the
 * backend's validation details over the generic "Request failed with status".
 */
export function errorMessage(err) {
  const data = err?.response?.data;
  if (Array.isArray(data?.error?.details) && data.error.details.length > 0) {
    return data.error.details.map((detail) => detail.message).join("; ");
  }
  if (data?.error?.message) return data.error.message;
  return err?.message || "Something went wrong";
}
