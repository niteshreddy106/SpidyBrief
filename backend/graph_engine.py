from __future__ import annotations

from collections import deque
from typing import Dict, List

import networkx as nx

from models import (
    DependencyGraph,
    GraphEdge,
    GraphNode,
    RequirementItem,
    RippleResult,
)


def _short_label(req: RequirementItem) -> str:
    title = req.title.replace("Missing: ", "").replace("Vague terms: ", "Vague: ")
    return title if len(title) <= 22 else title[:20].rstrip() + "…"


def build_dependency_graph(requirements: List[RequirementItem]) -> DependencyGraph:
    """
    Build an in-memory NetworkX DiGraph representing how requirements depend on
    and impact one another, computing clean layered (x, y) coordinates for UI.
    """
    g = nx.DiGraph()
    req_map: Dict[str, RequirementItem] = {r.id: r for r in requirements}

    for r in requirements:
        g.add_node(r.id)

    edges: List[GraphEdge] = []
    for r in requirements:
        for dep_id in r.dependencies:
            if dep_id in req_map and dep_id != r.id:
                g.add_edge(r.id, dep_id)
                edges.append(GraphEdge(source=r.id, target=dep_id, relation="impacts"))

    # Compute topological/BFS layers safely (handle cycles if user edits graph)
    layers: Dict[str, int] = {}
    if nx.is_directed_acyclic_graph(g):
        for node_id in nx.topological_sort(g):
            preds = list(g.predecessors(node_id))
            layers[node_id] = (max(layers[p] for p in preds) + 1) if preds else 0
    else:
        for node_id in g.nodes:
            layers[node_id] = 0
        for idx, node_id in enumerate(g.nodes):
            layers[node_id] = idx % 3

    grouped: Dict[int, List[str]] = {}
    for nid, layer in layers.items():
        grouped.setdefault(layer, []).append(nid)

    # Art-directed layered spread layout (prevents vertical crowding in layer 0)
    # Place connected root/hub nodes cleanly across the left-center-right diagonal
    nodes_list = list(g.nodes)
    # Curated positions for clean dramatic visual spread up to 10 nodes
    presets = [
        (135.0, 125.0),  # 0: top-left base
        (315.0, 235.0),  # 1: hero hub (impact origin area)
        (535.0, 145.0),  # 2: upper-right wave 1
        (535.0, 315.0),  # 3: lower-right wave 1
        (335.0, 395.0),  # 4: lower-center branch
        (745.0, 180.0),  # 5: far upper-right wave 2
        (745.0, 345.0),  # 6: far lower-right wave 2
        (150.0, 290.0),  # 7: mid-left
        (430.0, 85.0),   # 8: top-center
        (170.0, 415.0),  # 9: bottom-left
    ]

    # Put highest out-degree nodes into the best hero positions first
    sorted_by_degree = sorted(
        nodes_list,
        key=lambda nid: (g.out_degree(nid), g.in_degree(nid)),
        reverse=True,
    )

    pos_map: Dict[str, tuple] = {}
    if len(sorted_by_degree) <= len(presets):
        # Assign top-left verified root if available, biggest hub at index 1
        ordered = list(sorted_by_degree)
        first_confirmed = next(
            (nid for nid in ordered if req_map[nid].status == "CONFIRMED" and nid != ordered[0]),
            None,
        )
        if first_confirmed:
            ordered.remove(first_confirmed)
            ordered.insert(0, first_confirmed)
        for i, nid in enumerate(ordered):
            pos_map[nid] = presets[i]
    else:
        for i, nid in enumerate(sorted_by_degree):
            col = i % 4
            row = i // 4
            pos_map[nid] = (140.0 + col * 200.0, 110.0 + row * 125.0)

    nodes: List[GraphNode] = []
    for nid in nodes_list:
        r = req_map[nid]
        x, y = pos_map[nid]
        nodes.append(
            GraphNode(
                id=r.id,
                label=r.title,
                short_label=_short_label(r),
                status=r.status,
                category=r.category,
                version=r.version,
                x=round(x, 1),
                y=round(y, 1),
                layer=layers.get(nid, 0),
            )
        )

    return DependencyGraph(nodes=nodes, edges=edges)


def calculate_ripple_bfs(
    requirements: List[RequirementItem], source_id: str
) -> RippleResult:
    """
    NetworkX DiGraph BFS traversal returning all downstream impacted requirements
    with hop depth (wave level) and human-readable impact alert.
    """
    req_map: Dict[str, RequirementItem] = {r.id: r for r in requirements}
    g = nx.DiGraph()
    for r in requirements:
        g.add_node(r.id)
    for r in requirements:
        for dep_id in r.dependencies:
            if dep_id in req_map and dep_id != r.id:
                g.add_edge(r.id, dep_id)

    if source_id not in req_map:
        return RippleResult(
            source_id=source_id,
            source_label=source_id,
            impacted_ids=[],
            impacted_labels=[],
            depth_map={},
            edges_traversed=[],
            alert_message=f"Requirement {source_id} not found.",
        )

    visited = {source_id: 0}
    queue = deque([source_id])
    traversed: List[GraphEdge] = []

    while queue:
        curr = queue.popleft()
        curr_depth = visited[curr]
        for nxt in g.successors(curr):
            traversed.append(GraphEdge(source=curr, target=nxt, relation="impacts"))
            if nxt not in visited:
                visited[nxt] = curr_depth + 1
                queue.append(nxt)

    impacted_ids = [nid for nid in visited if nid != source_id]
    impacted_labels = [_short_label(req_map[nid]) for nid in impacted_ids]
    source_label = _short_label(req_map[source_id])

    if impacted_labels:
        preview = " & ".join(impacted_labels[:3])
        extra = f" (+{len(impacted_labels) - 3} more)" if len(impacted_labels) > 3 else ""
        alert_message = f"Modifying {source_label} impacts {preview}{extra}"
    else:
        alert_message = f"{source_label} is a leaf requirement with 0 downstream impacts."

    return RippleResult(
        source_id=source_id,
        source_label=source_label,
        impacted_ids=impacted_ids,
        impacted_labels=impacted_labels,
        depth_map={k: v for k, v in visited.items() if k != source_id},
        edges_traversed=traversed,
        alert_message=alert_message,
    )
