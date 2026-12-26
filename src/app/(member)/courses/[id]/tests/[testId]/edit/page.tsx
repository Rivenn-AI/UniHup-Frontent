import type { Metadata } from 'next';
import { EditTest } from '@/libs/components/teaching/TestEditor';

export const metadata: Metadata = { title: 'Edit test' };

export default function Page() {
	return <EditTest />;
}
