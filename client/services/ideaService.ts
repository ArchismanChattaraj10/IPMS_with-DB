// Helper to update an idea by interactionId
export async function updateIdeaAPI(interactionId: string, updates: any) {
  const response = await fetch(`/api/ideas/${interactionId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  if (!response.ok) {
    throw new Error('Failed to update idea');
  }
  return response.json();
}
// Helper to fetch all ideas from backend API
export async function fetchIdeasAPI(userId?: string) {
  let url = "/api/ideas";
  if (userId) {
    url += `?created_by=${encodeURIComponent(userId)}`;
  }
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch ideas");
  }
  return response.json();
}
// Helper to call backend API for idea creation
export async function createIdeaAPI(idea: any) {
  const response = await fetch("/api/ideas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(idea),
  });
  if (!response.ok) {
    throw new Error("Failed to save idea");
  }
  return response.json();
}
import { Idea, IdeaStatus, StageDate } from "../../shared/types.ts";

export interface CreateIdeaRequest {
  title: string;
  category: string;
  partnerName: string;
  roi: string;
  roiOfIdea: string;
  specialNotes?: string;
  expectedDateOfDelivery: string;
  createdBy: string;
  documents?: File[];
}

// ...existing code...
