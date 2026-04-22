import { Box, Package, Blocks, Cloud, Terminal } from "lucide-react";

export interface DeploymentMethod {
  id: string;
  label: string;
  icon: React.ElementType;
  command: string;
}

export interface FeatureData {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  deploymentMethods: DeploymentMethod[];
}

export const dataDeploymentOptions: FeatureData[] = [
  {
    id: "self-hosted",
    title: "Self Hosted",
    description:
      "One-click deployment on your favorite cloud with full support for GPU and CPU options.",
    icon: Box,
    deploymentMethods: [
      {
        id: "docker",
        label: "Docker",
        icon: Box,
        command: "docker run -d -p 8080:8080 nixtla/enterprise:latest",
      },
      {
        id: "pip",
        label: "Pip Install",
        icon: Package,
        command: "pip install nixtla-enterprise && nixtla-server start",
      },
      {
        id: "terraform",
        label: "Terraform",
        icon: Blocks,
        command: "terraform init && terraform apply -auto-approve",
      },
    ],
  },
  {
    id: "nixtla-cloud",
    title: "Nixtla Cloud",
    description: "Turn-key solution fully managed by Nixtla.",
    icon: Cloud,
    deploymentMethods: [
      {
        id: "pip",
        label: "Pip Install",
        icon: Package,
        command: "pip install nixtla-cloud",
      },
      {
        id: "curl",
        label: "REST API",
        icon: Terminal,
        command:
          'curl -X POST https://api.nixtla.io/v1/forecast -H "Authorization: Bearer $API_KEY" -d @data.json',
      },
    ],
  },
];
