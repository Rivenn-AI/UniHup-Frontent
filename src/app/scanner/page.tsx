import type { Metadata } from 'next';
import { Scanner } from '@/libs/components/scanner/Scanner';

export const metadata: Metadata = { title: 'Classroom scanner', robots: { index: false } };

export default function Page() {
	return <Scanner />;
}
