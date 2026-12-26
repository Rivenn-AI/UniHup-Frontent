import type { Metadata } from 'next';
import { NewSubmissions } from '@/libs/components/teaching/NewSubmissions';

export const metadata: Metadata = { title: 'Submitted work' };

export default function Page() {
	return <NewSubmissions />;
}
