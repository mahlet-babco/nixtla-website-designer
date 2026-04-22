"use client";

import {
  ReactFlow,
  useNodesState,
  useEdgesState,
  type ReactFlowInstance,
} from "@xyflow/react";
import { useCallback, useEffect, useRef, useState } from "react";
import "@xyflow/react/dist/style.css";
import { NixtlaNode, OrganizationNode } from "./nodes";
import { useEcosystemLayout } from "@/shared/hooks/use-ecosystem-layout";

const nodeTypes = {
  nixtla: NixtlaNode,
  organization: OrganizationNode,
};

export function EcosystemFlow() {
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [rfInstance, setRfInstance] = useState<ReactFlowInstance | null>(null);
  const fitViewTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const containerRef = useRef(null);

  // Track isMobile for layout changes
  useEffect(() => {
    setMounted(true);
    const update = () => setIsMobile(window.innerWidth < 768);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const { nodes: initialNodes, edges: initialEdges } = useEcosystemLayout({
    isMobile,
  });
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Sync nodes/edges when isMobile changes and refit
  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
    if (rfInstance) {
      clearTimeout(fitViewTimer.current);
      fitViewTimer.current = setTimeout(
        () => rfInstance.fitView({ padding: 0.15 }),
        150
      );
    }
    // initialNodes/initialEdges are derived synchronously from isMobile via useMemo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile, rfInstance, setNodes, setEdges]);

  // ResizeObserver on the container — triggers fitView on any width or height change
  useEffect(() => {
    if (!containerRef.current || !rfInstance) return;
    const observer = new ResizeObserver(() => {
      clearTimeout(fitViewTimer.current);
      fitViewTimer.current = setTimeout(
        () => rfInstance.fitView({ padding: 0.15 }),
        150
      );
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [rfInstance]);

  const onNodeMouseEnter = useCallback(
    (_event: React.MouseEvent, node: { id: string; type?: string }) => {
      if (node.type === "organization") {
        const orgId = node.id;

        setEdges((eds) =>
          eds.map((edge) => {
            if (edge.target === orgId) {
              return {
                ...edge,
                style: {
                  ...edge.style,
                  stroke: "var(--color-accent)",
                  strokeWidth: 3,
                  opacity: 1,
                },
              };
            }
            return edge;
          })
        );

        setNodes((nds) =>
          nds.map((n) => {
            if (n.id === orgId) {
              return { ...n, data: { ...n.data, isHighlighted: true } };
            }
            return n;
          })
        );
      }
    },
    [setEdges, setNodes]
  );

  const onNodeMouseLeave = useCallback(() => {
    setEdges((eds) =>
      eds.map((edge) => ({
        ...edge,
        style: {
          stroke: "var(--color-accent)",
          strokeWidth: 2,
          opacity: 0.4,
        },
      }))
    );

    setNodes((nds) =>
      nds.map((n) => ({
        ...n,
        data: { ...n.data, isHighlighted: false },
      }))
    );
  }, [setEdges, setNodes]);

  if (!mounted) {
    return (
      <div className="w-full h-[420px] md:h-[600px] lg:h-[750px] overflow-hidden bg-canvas rounded-sm" />
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[400px] md:h-[540px] lg:h-[720px] xl:h-[980px] overflow-hidden flex items-center justify-center mx-auto"
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeMouseEnter={onNodeMouseEnter}
        onNodeMouseLeave={onNodeMouseLeave}
        nodeTypes={nodeTypes}
        onInit={(instance) =>
          setRfInstance(instance as unknown as ReactFlowInstance)
        }
        fitView
        fitViewOptions={{ padding: 0.15 }}
        proOptions={{ hideAttribution: true }}
        panOnScroll={false}
        panOnDrag={false}
        zoomOnScroll={false}
        zoomOnPinch={false}
        zoomOnDoubleClick={false}
        preventScrolling={false}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        selectNodesOnDrag={false}
        className="relative z-10"
      />
    </div>
  );
}
