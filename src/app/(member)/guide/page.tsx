import type { Metadata } from 'next';
import { Guide } from '@/libs/components/admin/Guide';

export const metadata: Metadata = { title: 'How it works' };

export default function Page() {
	return <Guide />;
}
