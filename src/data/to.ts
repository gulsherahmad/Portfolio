// The site lives under a folder (/Portfolio/ on GitHub Pages), so internal links go through this.
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const to = (path: string) => base + path;
