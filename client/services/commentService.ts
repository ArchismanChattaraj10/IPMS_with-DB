// Helper to add comment via backend API
export async function addCommentAPI(data: any) {
  const response = await fetch("/api/comments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error("Failed to add comment");
  }
  return response.json();
}
