export interface RolePreset {
  id: string;
  title: string;
  category: string;
  badge: string;
  iconName: string;
  description: string;
}

export const ROLE_PRESETS: RolePreset[] = [
  {
    id: 'frontend',
    title: 'Frontend Engineer',
    category: 'Engineering',
    badge: 'Popular',
    iconName: 'code',
    description: 'React, React Native, TypeScript, State Management & Web Performance',
  },
  {
    id: 'python_ml',
    title: 'Python / ML Engineer',
    category: 'AI & Data',
    badge: 'Trending',
    iconName: 'cpu',
    description: 'PyTorch, Transformers, LLMs, Model Serving & Data Pipelines',
  },
  {
    id: 'fullstack',
    title: 'Full-Stack Developer',
    category: 'Engineering',
    badge: 'High Demand',
    iconName: 'layers',
    description: 'Next.js, Node.js, PostgreSQL, REST/GraphQL APIs & Cloud Architecture',
  },
  {
    id: 'mobile',
    title: 'Mobile App Developer',
    category: 'Engineering',
    badge: 'Specialized',
    iconName: 'smartphone',
    description: 'React Native, Expo, Swift, Kotlin, Offline-First Architecture',
  },
  {
    id: 'devops',
    title: 'DevOps & Cloud Architect',
    category: 'Infrastructure',
    badge: 'Enterprise',
    iconName: 'cloud',
    description: 'Kubernetes, Docker, AWS, Terraform, CI/CD pipelines & Observability',
  },
  {
    id: 'product',
    title: 'Product Manager',
    category: 'Product',
    badge: 'Strategy',
    iconName: 'compass',
    description: 'Product Roadmaps, User Metrics, Prioritization & Cross-functional Leadership',
  },
  {
    id: 'marketing',
    title: 'Digital Marketing & Growth',
    category: 'Growth',
    badge: 'Business',
    iconName: 'trending-up',
    description: 'Performance Marketing, Funnel Optimization, CAC/LTV & Campaign Analytics',
  },
];
