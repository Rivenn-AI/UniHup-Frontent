import type { Metadata } from 'next';
import { Requests } from '@/libs/components/admin/Requests';

export const metadata: Metadata = { title: 'Requests' };

export default function Page() {
	return <Requests />;
}
