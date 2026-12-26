import type { Metadata } from 'next';
import { History } from '@/libs/components/admin/History';

export const metadata: Metadata = { title: 'Change history' };

export default function Page() {
	return <History />;
}
