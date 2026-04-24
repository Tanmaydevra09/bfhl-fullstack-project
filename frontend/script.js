document.addEventListener('DOMContentLoaded', () => {
    const jsonInput = document.getElementById('jsonInput');
    const submitBtn = document.getElementById('submitBtn');
    const errorHint = document.getElementById('errorHint');
    const resultsSection = document.getElementById('resultsSection');
    const loader = document.getElementById('loader');
    const btnText = document.getElementById('btnText');

    submitBtn.addEventListener('click', async () => {
        const rawValue = jsonInput.value.trim();
        errorHint.classList.add('hidden');
        
        let data;
        try {
            data = JSON.parse(rawValue);
            if (!Array.isArray(data)) throw new Error("Input must be a JSON array");
        } catch (err) {
            errorHint.textContent = err.message;
            errorHint.classList.remove('hidden');
            return;
        }

        // Loading State
        submitBtn.disabled = true;
        loader.classList.remove('hidden');
        btnText.classList.add('hidden');

        try {
            const response = await fetch('http://localhost:3000/bfhl', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ data })
            });

            if (!response.ok) throw new Error("API call failed");

            const result = await response.json();
            renderUI(result);

        } catch (err) {
            errorHint.textContent = "Error: " + err.message;
            errorHint.classList.remove('hidden');
        } finally {
            submitBtn.disabled = false;
            loader.classList.add('hidden');
            btnText.classList.remove('hidden');
        }
    });

    function renderUI(res) {
        resultsSection.classList.remove('hidden');

        // Summary
        document.getElementById('totalTrees').textContent = res.summary.total_trees;
        document.getElementById('totalCycles').textContent = res.summary.total_cycles;
        document.getElementById('largestRoot').textContent = res.summary.largest_tree_root || 'None';

        // Hierarchies
        const hContainer = document.getElementById('hierarchyContainer');
        hContainer.innerHTML = '';
        
        if (res.hierarchies.length === 0) {
            hContainer.innerHTML = '<p class="empty-state">No hierarchies found.</p>';
        } else {
            res.hierarchies.forEach(item => {
                hContainer.appendChild(createHierarchyItem(item));
            });
        }

        // Invalid Entries
        renderList('invalidEntries', res.invalid_entries, "No invalid inputs");
        
        // Duplicate Edges
        renderList('duplicateEdges', res.duplicate_edges, "No duplicates");

        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    function createHierarchyItem(item) {
        const wrapper = document.createElement('div');
        wrapper.className = 'hierarchy-item';

        const header = document.createElement('div');
        header.className = 'root-header';
        
        const rootSpan = document.createElement('span');
        rootSpan.className = 'root-label';
        rootSpan.textContent = `Root: ${item.root}`;
        header.appendChild(rootSpan);

        if (item.has_cycle) {
            const cycleMsg = document.createElement('span');
            cycleMsg.className = 'cycle-badge';
            cycleMsg.textContent = 'Cycle detected';
            header.appendChild(cycleMsg);
        } else {
            const depthMsg = document.createElement('span');
            depthMsg.className = 'depth-badge';
            depthMsg.textContent = `Depth: ${item.depth}`;
            header.appendChild(depthMsg);
        }

        wrapper.appendChild(header);

        // Render Tree if no cycle
        if (!item.has_cycle) {
            const treeView = document.createElement('div');
            treeView.className = 'tree-view';
            renderTree(item.root, item.tree[item.root], treeView);
            wrapper.appendChild(treeView);
        }

        return wrapper;
    }

    function renderTree(nodeName, nodeData, container) {
        const nodeEl = document.createElement('div');
        nodeEl.className = 'tree-node';
        nodeEl.textContent = nodeName;
        container.appendChild(nodeEl);

        const childrenKeys = Object.keys(nodeData).filter(k => k !== 'depth');
        if (childrenKeys.length > 0) {
            const childrenContainer = document.createElement('div');
            childrenContainer.className = 'tree-children';
            
            childrenKeys.forEach(child => {
                const childLine = document.createElement('div');
                childLine.className = 'tree-line';
                renderTree(child, nodeData[child], childLine);
                childrenContainer.appendChild(childLine);
            });
            container.appendChild(childrenContainer);
        }
    }

    function renderList(id, list, emptyMsg) {
        const container = document.getElementById(id);
        container.innerHTML = '';
        if (!list || list.length === 0) {
            container.innerHTML = `<p class="empty-state">${emptyMsg}</p>`;
        } else {
            list.forEach(item => {
                const badge = document.createElement('span');
                badge.className = 'badge';
                badge.textContent = item;
                container.appendChild(badge);
            });
        }
    }
});
