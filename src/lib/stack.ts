/**
 * The one list of technologies. The bento cards and the terminal `skills`
 * command both read it, so they cannot drift apart.
 */
export const stack = {
  languages: ['TypeScript', 'C++', 'Python'],
  frontend: ['React', 'Next.js', 'Astro'],
  backend: ['Node.js', 'Express', 'REST'],
  data: ['PostgreSQL', 'MySQL', 'Redis'],
  devops: ['Docker', 'CI/CD'],
  cms: ['WordPress', 'Headless'],
} as const;
