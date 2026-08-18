import asyncHandler from "express-async-handler";
import { understandLibrarySearch } from "../services/geminiSearchService.js";

export const intelligentSearch = asyncHandler(async (req, res) => {
  const query = String(req.body?.query || "").trim();

  if (!query) {
    return res.status(400).json({
      success: false,
      message: "Missing search query",
    });
  }

  const result = await understandLibrarySearch(query);

  return res.status(200).json({
    success: true,
    aiUsed: result.success,
    originalQuery: query,
    searchQuery: result.searchQuery || query,
    intent: result.intent || "",
    fallback: !result.success,
  });
});
