import { supabase } from "./supabase";

/**
 * Simple embedding function using text length and character features
 * In production, you'd use a real embedding model
 * For MVP, we'll use a placeholder that returns a valid 768-dimensional vector
 */
export function generateSimpleEmbedding(text: string): number[] {
  // Create a 768-dimensional vector (standard for many models)
  const embedding = new Array(768).fill(0);

  // Simple hash-based approach for demonstration
  // In production, use Google's text-embedding-004 or similar
  for (let i = 0; i < text.length && i < 768; i++) {
    const charCode = text.charCodeAt(i);
    embedding[i % 768] += charCode / 1000;
  }

  // Normalize the vector
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  if (magnitude > 0) {
    for (let i = 0; i < embedding.length; i++) {
      embedding[i] /= magnitude;
    }
  }

  return embedding;
}

/**
 * Find similar legal paragraphs using vector similarity search
 */
export async function findSimilarParagraphs(
  queryText: string,
  caseId?: string,
  limit: number = 3
): Promise<Array<{
  id: string;
  case_id: string | null;
  content: string;
  similarity: number;
}>> {
  const queryEmbedding = generateSimpleEmbedding(queryText);

  const { data, error } = await supabase.rpc("match_legal_memory", {
    query_embedding: queryEmbedding,
    match_threshold: 0.3, // Lower threshold for MVP
    match_count: limit,
  });

  if (error) {
    console.error("Vector search error:", error);
    return [];
  }

  return data || [];
}

/**
 * Add legal paragraph to vector store
 */
export async function addLegalMemory(
  content: string,
  caseId?: string
): Promise<{ success: boolean; id?: string }> {
  const embedding = generateSimpleEmbedding(content);

  const { data, error } = await supabase
    .from("legal_memory")
    .insert({
      content,
      case_id: caseId,
      embedding,
    })
    .select("id")
    .single();

  if (error) {
    console.error("Failed to add legal memory:", error);
    return { success: false };
  }

  return { success: true, id: data.id };
}
