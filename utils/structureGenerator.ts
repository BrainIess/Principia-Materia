import { ChemicalElement, ElementCategory, MaterialVisualization, VisualNode, VisualLink } from '../types';

const CANVAS_SIZE = 200;
const MARGIN = 20;

const getRandomPosition = () => {
  return MARGIN + Math.random() * (CANVAS_SIZE - MARGIN * 2);
};

export const generateStructureVisualization = (
  composition: { element: ChemicalElement; percentage: number }[],
  structureType: string
): MaterialVisualization => {
  const nodes: VisualNode[] = [];
  const links: VisualLink[] = [];

  // Determine total number of nodes based on "density" simulation (approx 10-20 nodes)
  const nodeCount = 12 + Math.floor(Math.random() * 8);

  // Helper to pick an element based on weighted probability
  const pickElement = () => {
    const rand = Math.random() * 100;
    let sum = 0;
    for (const comp of composition) {
      sum += comp.percentage;
      if (rand <= sum) return comp.element;
    }
    return composition[0].element;
  };

  // 1. Generate Nodes based on Structure Type
  switch (structureType) {
    case 'Crystalline Lattice':
      // Grid structure
      const rows = 4;
      const cols = 4;
      const stepX = (CANVAS_SIZE - MARGIN * 2) / (cols - 1);
      const stepY = (CANVAS_SIZE - MARGIN * 2) / (rows - 1);
      
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          // Add some jitter to make it look "organic" but structured
          const jitter = 5;
          nodes.push({
            x: MARGIN + c * stepX + (Math.random() * jitter - jitter/2),
            y: MARGIN + r * stepY + (Math.random() * jitter - jitter/2),
            elementSymbol: pickElement().symbol,
            category: pickElement().category,
            size: 6 + Math.random() * 4
          });
        }
      }
      break;

    case 'Polymer Chain':
      // Snaking chain
      let currX = MARGIN;
      let currY = CANVAS_SIZE / 2;
      const segLength = (CANVAS_SIZE - MARGIN * 2) / nodeCount;
      
      for (let i = 0; i < nodeCount; i++) {
        nodes.push({
          x: currX,
          y: currY + Math.sin(i) * 30, // Sine wave pattern
          elementSymbol: pickElement().symbol,
          category: pickElement().category,
          size: 6 + Math.random() * 3
        });
        currX += segLength;
      }
      break;

    case 'Nanotube Weave':
      // Cylinder-like projection (two parallel lines with cross links)
      const tubeLen = nodeCount / 2;
      const xStep = (CANVAS_SIZE - MARGIN * 2) / tubeLen;
      
      for(let i=0; i<tubeLen; i++) {
        // Top row
        nodes.push({
           x: MARGIN + i * xStep,
           y: CANVAS_SIZE / 2 - 30,
           elementSymbol: pickElement().symbol,
           category: pickElement().category,
           size: 5
        });
        // Bottom row
        nodes.push({
           x: MARGIN + i * xStep,
           y: CANVAS_SIZE / 2 + 30,
           elementSymbol: pickElement().symbol,
           category: pickElement().category,
           size: 5
        });
      }
      break;
      
    case 'Metallic Foam':
        // Clusters / Voronoi-ish centers
        const centers = [{x: 60, y: 60}, {x: 140, y: 140}, {x: 60, y: 140}, {x: 140, y: 60}];
        centers.forEach(center => {
            const clusterSize = Math.floor(nodeCount / 4);
            for(let i=0; i<clusterSize; i++) {
                const angle = Math.random() * Math.PI * 2;
                const radius = Math.random() * 25;
                nodes.push({
                    x: center.x + Math.cos(angle) * radius,
                    y: center.y + Math.sin(angle) * radius,
                    elementSymbol: pickElement().symbol,
                    category: pickElement().category,
                    size: 4 + Math.random() * 6
                })
            }
        });
        break;

    case 'Amorphous Glass':
    default:
      // Random scatter
      for (let i = 0; i < nodeCount; i++) {
        nodes.push({
          x: getRandomPosition(),
          y: getRandomPosition(),
          elementSymbol: pickElement().symbol,
          category: pickElement().category,
          size: 5 + Math.random() * 8
        });
      }
      break;
  }

  // 2. Generate Links based on Structure Type
  // Simple distance-based linking logic for most, specific for others
  
  nodes.forEach((node, i) => {
    nodes.forEach((otherNode, j) => {
      if (i >= j) return; // Avoid duplicates

      const dx = node.x - otherNode.x;
      const dy = node.y - otherNode.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      let shouldLink = false;

      if (structureType === 'Crystalline Lattice') {
        // Connect if close neighbors
        if (dist < 60) shouldLink = true;
      } else if (structureType === 'Polymer Chain') {
        // Connect sequential nodes heavily, others rarely
        if (Math.abs(i - j) === 1) shouldLink = true;
        else if (dist < 30 && Math.random() > 0.8) shouldLink = true; // Cross-link
      } else if (structureType === 'Nanotube Weave') {
          // Complex specific linking
          if (dist < 50) shouldLink = true;
      } else if (structureType === 'Metallic Foam') {
          if (dist < 40) shouldLink = true;
      } else {
        // Amorphous - random connections if close
        if (dist < 50 && Math.random() > 0.3) shouldLink = true;
      }

      if (shouldLink) {
        links.push({ source: i, target: j });
      }
    });
  });

  return { nodes, links };
};