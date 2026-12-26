import type { Metadata } from 'next';
import { Materials } from '@/libs/components/learning/Materials';

export const metadata: Metadata = { title: 'Learning materials' };

export default function Page() {
	return <Materials />;
}
