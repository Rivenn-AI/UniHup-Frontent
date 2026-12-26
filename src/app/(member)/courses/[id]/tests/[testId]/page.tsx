import type { Metadata } from 'next';
import { TestView } from '@/libs/components/learning/TestView';

export const metadata: Metadata = { title: 'Test' };

export default function Page() {
	return <TestView />;
}
