// Helper to add approval history via backend API
export async function addApprovalHistoryAPI(data: any) {
  const response = await fetch("/api/approval-history", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error("Failed to add approval history");
  }
  return response.json();
}
