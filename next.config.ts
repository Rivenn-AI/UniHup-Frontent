import type { NextConfig } from 'next';
import { join } from 'node:path';

const nextConfig: NextConfig = {
	turbopack: { root: import.meta.dirname },
	sassOptions: { loadPaths: [join(import.meta.dirname, 'src/scss')] },
};

export default nextConfig;
