import type { Metadata } from 'next';
import { Tests } from '@/libs/components/learning/Tests';

export const metadata: Metadata = { title: 'Tests' };

export default function Page() {
	return <Tests />;
}
