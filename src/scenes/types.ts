// Line numbers refer to books/crime_and_punishment_zh.md. Cast IDs match crime-cast.ts.
export type ScenePart = {
  scenes: [line: number, place: string, english: string, cast: number[]][]
  // Each value lists space-separated line numbers or inclusive ranges.
  // Prefix a character ID with t for thoughts, l for letters, or use x for bystanders.
  voices: Record<string, string>
}
