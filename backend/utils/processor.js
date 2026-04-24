/**
 * Separates an array of mixed values into numbers and alphabets.
 * @param {Array} data - Array of strings (numbers and letters mixed)
 * @returns {Object} - Separated numbers and alphabets
 */
const processData = (data) => {
  const numbers = data.filter((item) => !isNaN(item) && item.trim() !== "");
  const alphabets = data.filter((item) => /^[a-zA-Z]$/.test(item));

  // Find the highest lowercase alphabet
  const lowercaseAlphabets = alphabets.filter((ch) => ch >= "a" && ch <= "z");
  lowercaseAlphabets.sort();
  const highestLowercaseAlphabet =
    lowercaseAlphabets.length > 0
      ? [lowercaseAlphabets[lowercaseAlphabets.length - 1]]
      : [];

  return {
    numbers,
    alphabets,
    highest_lowercase_alphabet: highestLowercaseAlphabet,
  };
};

/**
 * Validates an array of edge strings and separates them into valid edges and invalid entries.
 *
 * Valid format: "X->Y" where X and Y are single, distinct uppercase letters (A-Z).
 * Input strings are trimmed before validation.
 *
 * @param {Array<string>} dataArray - Array of strings to validate
 * @returns {{ validEdges: string[], invalidEntries: string[], duplicateEdges: string[] }}
 */
const processInput = (dataArray) => {
  const validEdges = [];
  const invalidEntries = [];
  const duplicateEdges = [];

  const seen = new Set();
  const duplicateSeen = new Set();
  const edgePattern = /^([A-Z])->([A-Z])$/;

  for (const raw of dataArray) {
    const trimmed = typeof raw === "string" ? raw.trim() : "";

    if (!trimmed) {
      invalidEntries.push(raw);
      continue;
    }

    const match = trimmed.match(edgePattern);

    if (match && match[1] !== match[2]) {
      if (seen.has(trimmed)) {
        // Record duplicate only once
        if (!duplicateSeen.has(trimmed)) {
          duplicateEdges.push(trimmed);
          duplicateSeen.add(trimmed);
        }
      } else {
        seen.add(trimmed);
        validEdges.push(trimmed);
      }
    } else {
      invalidEntries.push(raw);
    }
  }

  return { validEdges, invalidEntries, duplicateEdges };
};

/**
 * Builds a graph from valid edges.
 * Enforces single-parent constraint: only the first parent for a node is kept.
 *
 * @param {string[]} validEdges - Array of valid edge strings (e.g., "A->B")
 * @returns {{ graph: Object, parentMap: Object, nodes: string[] }}
 */
const buildGraph = (validEdges) => {
  const graph = {}; // Adjacency list: parent -> [children]
  const parentMap = {}; // Child -> parent mapping
  const nodesSet = new Set();

  for (const edge of validEdges) {
    const [parent, child] = edge.split("->");

    nodesSet.add(parent);
    nodesSet.add(child);

    // Single parent constraint: keep only the first parent
    if (!(child in parentMap)) {
      parentMap[child] = parent;

      if (!graph[parent]) {
        graph[parent] = [];
      }
      graph[parent].push(child);
    }
    // Else: ignore later edges silently
  }

  return {
    graph,
    parentMap,
    nodes: Array.from(nodesSet).sort(),
  };
};

/**
 * Identifies all starting points (roots) to cover all nodes in the graph.
 * First finds natural roots (in-degree 0).
 * Then, for any nodes not reachable from natural roots, identifies the
 * lexicographically smallest node in each remaining component.
 *
 * @param {string[]} nodes - Array of all unique nodes
 * @param {Object} graph - Adjacency list
 * @param {Object} parentMap - Mapping of child to its parent
 * @returns {string[]} - List of roots to cover the entire graph
 */
const findRoots = (nodes, graph, parentMap) => {
  const allRoots = [];
  const visited = new Set();

  // 1. Natural roots
  const naturalRoots = nodes.filter((node) => !parentMap[node]).sort();

  const traverse = (node) => {
    if (visited.has(node)) return;
    visited.add(node);
    const children = graph[node] || [];
    for (const child of children) {
      traverse(child);
    }
  };

  for (const root of naturalRoots) {
    allRoots.push(root);
    traverse(root);
  }

  // 2. Fallback for cyclic components
  const remainingNodes = nodes.filter((node) => !visited.has(node)).sort();
  while (remainingNodes.length > 0) {
    const nextRoot = remainingNodes.find((n) => !visited.has(n));
    if (!nextRoot) break;

    allRoots.push(nextRoot);
    traverse(nextRoot);
  }

  return allRoots.sort();
};

/**
 * Analyzes the forest of roots and classifies each component.
 * Calculates total trees, total cycles, and identifies the largest tree.
 *
 * @param {string[]} roots - Array of root nodes
 * @param {Object} graph - Adjacency list
 * @returns {Object} - Analysis results including summary
 */
const analyzeForest = (roots, graph) => {
  const components = [];
  let total_cycles = 0;
  let total_trees = 0;

  for (const root of roots) {
    let rootHasCycle = false;
    let rootMaxDepth = 0;

    const traverse = (node, currentDepth, path) => {
      if (path.has(node)) {
        rootHasCycle = true;
        return null;
      }
      path.add(node);
      if (currentDepth > rootMaxDepth) {
        rootMaxDepth = currentDepth;
      }

      const nodeData = {};
      const children = graph[node] || [];
      for (const child of children) {
        const childData = traverse(child, currentDepth + 1, path);
        if (rootHasCycle) return null;
        nodeData[child] = childData;
      }
      path.delete(node);
      return nodeData;
    };

    const treeData = traverse(root, 1, new Set());

    if (rootHasCycle) {
      total_cycles++;
    } else {
      total_trees++;
    }

    components.push({
      root,
      tree: rootHasCycle ? {} : { [root]: treeData },
      depth: rootHasCycle ? null : rootMaxDepth,
      hasCycle: rootHasCycle,
    });
  }

  // Find largest tree root based on depth, then lexicographical order
  let largest_tree_root = "";
  const treeComponents = components.filter(c => !c.hasCycle);
  if (treeComponents.length > 0) {
    const sorted = [...treeComponents].sort((a, b) => {
      if (b.depth !== a.depth) return b.depth - a.depth;
      return a.root.localeCompare(b.root);
    });
    largest_tree_root = sorted[0].root;
  }

  return {
    summary: {
      total_trees,
      total_cycles,
      largest_tree_root,
    },
    components,
    hasGlobalCycle: total_cycles > 0,
  };
};

module.exports = {
  processData,
  processInput,
  buildGraph,
  findRoots,
  analyzeForest,
};
