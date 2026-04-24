const {
  processInput,
  buildGraph,
  findRoots,
  analyzeForest,
} = require("../utils/processor");

/**
 * POST /bfhl
 * Processes an array of edge strings to build and analyze a graph/forest.
 */
const handlePost = (req, res) => {
  try {
    const { data } = req.body;

    if (!data || !Array.isArray(data)) {
      return res.status(400).json({
        is_success: false,
        message: "Invalid input: 'data' must be an array",
      });
    }

    // 1. Process Input (Validation, Trimming, Duplicates)
    const { validEdges, invalidEntries, duplicateEdges } = processInput(data);

    // 2. Build Graph (Single parent constraint)
    const { graph, nodes, parentMap } = buildGraph(validEdges);

    // 3. Find Roots (Natural + fallback for cycles)
    const roots = findRoots(nodes, graph, parentMap);

    // 4. Analyze Forest (Trees vs Cycles, Depth, Summarize)
    const analysis = analyzeForest(roots, graph);

    // 5. Construct Response
    return res.status(200).json({
      user_id: "TanmayDevra_09082005",
      email_id: "td4153@srmist.edu.in",
      college_roll_number: "RA2311003010880",
      hierarchies: analysis.components.map((c) => ({
        root: c.root,
        tree: c.tree,
        depth: c.depth,
        has_cycle: c.hasCycle,
      })),
      invalid_entries: invalidEntries,
      duplicate_edges: duplicateEdges,
      summary: analysis.summary,
    });
  } catch (error) {
    console.error("Error in handlePost:", error.stack);
    return res.status(500).json({
      is_success: false,
      message: "Internal server error",
    });
  }
};

module.exports = { handlePost };
