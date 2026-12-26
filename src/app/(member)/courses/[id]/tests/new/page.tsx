import type { Metadata } from 'next';
import { NewTest } from '@/libs/components/teaching/TestEditor';

export const metadata: Metadata = { title: 'Create test' };

export default function Page() {
	return <NewTest />;
}
