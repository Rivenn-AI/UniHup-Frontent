import type { Metadata } from 'next';
import { Structure } from '@/libs/components/admin/Structure';

export const metadata: Metadata = { title: 'Structure' };

export default function Page() {
	return <Structure />;
}
