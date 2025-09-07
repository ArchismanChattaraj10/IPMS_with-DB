// Helper to add stage history via backend API
export async function addStageHistoryAPI(data: any) {
  const response = await fetch("/api/stage-history", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error("Failed to add stage history");
  }
  return response.json();
}
